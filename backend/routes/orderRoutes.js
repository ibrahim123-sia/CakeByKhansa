const express = require("express");
const { rateLimit } = require("express-rate-limit");
const mongoose = require("mongoose");
const Order = require("../models/Order");
const { Review } = require("../models/misc");
const orderService = require("../services/orderService");
const { optionalAuth } = require("../middleware/authMiddleware");
const { normalizePhone, clean } = require("../utils/text");
const HttpError = require("../utils/httpError");

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const trackLimiter = rateLimit({ windowMs: 10 * 60 * 1000, limit: 30, standardHeaders: "draft-8", legacyHeaders: false, message: { message: "Too many lookups. Please wait a few minutes." } });

router.use(optionalAuth);

// Finds an order the requester may act on: their own (account or this
// device's guest id), an admin, or anyone with the order number + phone.
async function accessibleOrder(req, ref) {
  const value = String(ref || "").trim();
  const query = mongoose.Types.ObjectId.isValid(value) ? { _id: value } : { orderNumber: value.toUpperCase() };
  const order = await Order.findOne(query);
  if (!order) throw new HttpError(404, "Order not found");
  const guestId = req.query.guestId || req.body?.guestId;
  const phone = normalizePhone(req.query.phone || req.body?.phone);
  const allowed =
    req.user?.role === "admin" ||
    (req.user && order.user && String(order.user) === String(req.user._id)) ||
    (!order.user && guestId && order.guestId === guestId) ||
    (phone && order.customer.phone === phone);
  if (!allowed) throw new HttpError(404, "Order not found");
  return order;
}

// @route GET /api/orders/mine?guestId=
router.get(
  "/mine",
  wrap(async (req, res) => {
    const owner = req.user ? { user: req.user._id } : req.query.guestId ? { guestId: String(req.query.guestId) } : null;
    if (!owner) return res.json([]);
    const orders = await orderService.listForOwner(owner, 30);
    res.json(orders.map(orderService.publicOrder));
  })
);

// @route POST /api/orders/track — { orderNumber, phone }
router.post(
  "/track",
  trackLimiter,
  wrap(async (req, res) => {
    const order = await orderService.trackOrder(req.body.orderNumber, req.body.phone);
    res.json(orderService.publicOrder(order));
  })
);

// @route GET /api/orders/:ref
router.get(
  "/:ref",
  trackLimiter,
  wrap(async (req, res) => {
    res.json(orderService.publicOrder(await accessibleOrder(req, req.params.ref)));
  })
);

// @route POST /api/orders/:ref/payment — { proofUrl, reference }
router.post(
  "/:ref/payment",
  trackLimiter,
  wrap(async (req, res) => {
    const order = await accessibleOrder(req, req.params.ref);
    await orderService.submitPaymentProof(order, req.body);
    res.json(orderService.publicOrder(order));
  })
);

// @route PUT /api/orders/:ref/cancel
router.put(
  "/:ref/cancel",
  wrap(async (req, res) => {
    const order = await accessibleOrder(req, req.params.ref);
    await orderService.cancelOrder(order, { reason: clean(req.body.reason, 200) || "Cancelled by customer" });
    res.json(orderService.publicOrder(order));
  })
);

// @route POST /api/orders/:ref/review — rate a delivered order
router.post(
  "/:ref/review",
  wrap(async (req, res) => {
    const order = await accessibleOrder(req, req.params.ref);
    if (order.status !== "Delivered") throw new HttpError(409, "You can review your order once it's delivered");
    if (order.reviewed) throw new HttpError(409, "You've already reviewed this order. Thank you!");
    const rating = parseInt(req.body.rating, 10);
    const comment = clean(req.body.comment, 1200);
    if (!(rating >= 1 && rating <= 5) || comment.length < 5) throw new HttpError(400, "Please add a star rating and a few words");
    const productItem = order.items.find((i) => i.productId);
    await Review.create({
      product: productItem?.productId,
      order: order._id,
      user: order.user,
      name: order.customer.name.split(" ")[0],
      occasion: clean(req.body.occasion, 60) || order.items.find((i) => i.custom?.occasionName)?.custom.occasionName,
      rating,
      comment,
      verified: true,
    });
    order.reviewed = true;
    await order.save();
    res.status(201).json({ message: "Thank you so much! Your review means the world to us." });
  })
);

module.exports = router;
