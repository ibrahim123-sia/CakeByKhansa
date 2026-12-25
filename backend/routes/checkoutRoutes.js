const express = require("express");
const { rateLimit } = require("express-rate-limit");
const cartService = require("../services/cartService");
const orderService = require("../services/orderService");
const { optionalAuth } = require("../middleware/authMiddleware");
const { sendOrderConfirmation, sendNewOrderAlert } = require("../utils/mailer");

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const orderLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: "draft-8", legacyHeaders: false, message: { message: "Too many order attempts. Please wait a few minutes." } });

router.use(optionalAuth);

// @route POST /api/checkout/quote — live totals while the customer fills checkout
router.post(
  "/quote",
  wrap(async (req, res) => {
    const owner = cartService.resolveOwner(req.user, req.body.guestId);
    const { cart, totals } = await orderService.checkoutQuote(owner, req.body, req.user);
    res.json({ cart, totals });
  })
);

// @route POST /api/checkout — place the order
router.post(
  "/",
  orderLimiter,
  wrap(async (req, res) => {
    const owner = cartService.resolveOwner(req.user, req.body.guestId);
    const order = await orderService.placeOrder({ owner, user: req.user, input: req.body, source: "web" });
    sendOrderConfirmation(order).catch((e) => console.error("Order email failed:", e.message));
    sendNewOrderAlert(order).catch((e) => console.error("Alert email failed:", e.message));
    res.status(201).json(orderService.publicOrder(order));
  })
);

module.exports = router;
