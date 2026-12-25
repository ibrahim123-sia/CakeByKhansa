const express = require("express");
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");
const { Review, Enquiry, Subscriber } = require("../models/misc");
const orderService = require("../services/orderService");
const productService = require("../services/productService");
const { getSettings, updateSection, SECTIONS } = require("../services/settingsService");
const { protect, admin } = require("../middleware/authMiddleware");
const { sendStatusUpdate } = require("../utils/mailer");
const { escapeRegex, slugify, clean, normalizePhone } = require("../utils/text");
const { pkDate, addDays, isDateString } = require("../utils/dates");
const HttpError = require("../utils/httpError");

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

router.use(protect, admin);

const loadOrder = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) throw new HttpError(404, "Order not found");
  const order = await Order.findById(id);
  if (!order) throw new HttpError(404, "Order not found");
  return order;
};

// ---------- Dashboard ----------

// @route GET /api/admin/stats
router.get(
  "/stats",
  wrap(async (req, res) => {
    const today = pkDate();
    const monthStart = `${today.slice(0, 8)}01`;
    const since = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000);
    since.setHours(0, 0, 0, 0);
    const live = { status: { $ne: "Cancelled" } };

    const [totals, month, byStatus, daily, topItems, upcoming, pendingPayments, newEnquiries, pendingReviews, customers] = await Promise.all([
      Order.aggregate([{ $match: live }, { $group: { _id: null, revenue: { $sum: "$pricing.total" }, orders: { $sum: 1 } } }]),
      Order.aggregate([{ $match: { ...live, "fulfilment.date": { $gte: monthStart } } }, { $group: { _id: null, revenue: { $sum: "$pricing.total" }, orders: { $sum: 1 } } }]),
      Order.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
      Order.aggregate([
        { $match: { ...live, createdAt: { $gte: since } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Karachi" } }, revenue: { $sum: "$pricing.total" }, orders: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([{ $match: live }, { $unwind: "$items" }, { $group: { _id: "$items.name", qty: { $sum: "$items.quantity" }, revenue: { $sum: "$items.lineTotal" }, image: { $first: "$items.image" } } }, { $sort: { qty: -1 } }, { $limit: 6 }]),
      Order.aggregate([
        { $match: { ...live, "fulfilment.date": { $gte: today, $lte: addDays(today, 6) } } },
        { $group: { _id: "$fulfilment.date", n: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Order.countDocuments({ "payment.status": "proof_submitted", status: { $ne: "Cancelled" } }),
      Enquiry.countDocuments({ status: "new" }),
      Review.countDocuments({ approved: false }),
      User.countDocuments({ role: "customer" }),
    ]);

    const series = [];
    for (let i = 29; i >= 0; i--) {
      const d = addDays(today, -i);
      const row = daily.find((x) => x._id === d);
      series.push({ date: d, revenue: row?.revenue || 0, orders: row?.orders || 0 });
    }
    const settings = await getSettings();
    const week = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(today, i);
      week.push({ date: d, orders: upcoming.find((x) => x._id === d)?.n || 0, capacity: settings.ordering.dailyCapacity, blocked: (settings.ordering.blockedDates || []).includes(d) });
    }
    const todays = await Order.find({ "fulfilment.date": today, status: { $ne: "Cancelled" } }).sort({ "fulfilment.slot.id": 1 }).limit(20);

    res.json({
      revenue: totals[0]?.revenue || 0,
      orders: totals[0]?.orders || 0,
      averageOrder: totals[0]?.orders ? Math.round(totals[0].revenue / totals[0].orders) : 0,
      monthRevenue: month[0]?.revenue || 0,
      monthOrders: month[0]?.orders || 0,
      byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.n])),
      series,
      topItems: topItems.map((t) => ({ name: t._id, qty: t.qty, revenue: t.revenue, image: t.image })),
      week,
      today: todays.map((o) => ({ _id: o._id, orderNumber: o.orderNumber, customer: o.customer.name, slot: o.fulfilment.slot?.label, method: o.fulfilment.method, status: o.status, items: o.items.map((i) => `${i.quantity} × ${i.name}`) })),
      pendingPayments,
      newEnquiries,
      pendingReviews,
      customers,
    });
  })
);

// ---------- Orders ----------

// @route GET /api/admin/orders?status=&payment=&date=&from=&to=&q=&page=
router.get(
  "/orders",
  wrap(async (req, res) => {
    const filter = {};
    if (req.query.status && req.query.status !== "all") filter.status = req.query.status === "active" ? { $nin: ["Delivered", "Cancelled"] } : req.query.status;
    if (req.query.payment) filter["payment.status"] = req.query.payment;
    if (isDateString(req.query.date)) filter["fulfilment.date"] = req.query.date;
    else if (isDateString(req.query.from) || isDateString(req.query.to)) {
      filter["fulfilment.date"] = {};
      if (isDateString(req.query.from)) filter["fulfilment.date"].$gte = req.query.from;
      if (isDateString(req.query.to)) filter["fulfilment.date"].$lte = req.query.to;
    }
    if (req.query.q) {
      const q = escapeRegex(String(req.query.q).trim().slice(0, 60));
      const phone = normalizePhone(req.query.q);
      filter.$or = [{ orderNumber: { $regex: q, $options: "i" } }, { "customer.name": { $regex: q, $options: "i" } }, ...(phone ? [{ "customer.phone": phone }] : [])];
    }
    const limit = 25;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const sort = req.query.sort === "date" ? { "fulfilment.date": 1, "fulfilment.slot.id": 1 } : { createdAt: -1 };
    const [orders, total] = await Promise.all([Order.find(filter).sort(sort).skip((page - 1) * limit).limit(limit), Order.countDocuments(filter)]);
    res.json({ orders, total, page, pages: Math.ceil(total / limit) });
  })
);

// @route GET /api/admin/orders/:id
router.get("/orders/:id", wrap(async (req, res) => res.json(await loadOrder(req.params.id))));

// @route PATCH /api/admin/orders/:id/status — { status, note, notify }
router.patch(
  "/orders/:id/status",
  wrap(async (req, res) => {
    const order = await orderService.updateStatus(await loadOrder(req.params.id), req.body.status, req.body.note);
    if (req.body.notify !== false) sendStatusUpdate(order).catch((e) => console.error("Status email failed:", e.message));
    res.json(order);
  })
);

// @route PATCH /api/admin/orders/:id/payment — { status, amount }
router.patch("/orders/:id/payment", wrap(async (req, res) => res.json(await orderService.recordPayment(await loadOrder(req.params.id), req.body))));

// @route PATCH /api/admin/orders/:id/adjust — { amount, note }
router.patch("/orders/:id/adjust", wrap(async (req, res) => res.json(await orderService.adjustPrice(await loadOrder(req.params.id), req.body))));

// @route PATCH /api/admin/orders/:id — admin notes, delivery date / slot changes
router.patch(
  "/orders/:id",
  wrap(async (req, res) => {
    const order = await loadOrder(req.params.id);
    if (req.body.adminNotes !== undefined) order.adminNotes = clean(req.body.adminNotes, 2000);
    if (req.body.date !== undefined) {
      if (!isDateString(req.body.date)) throw new HttpError(400, "Invalid date");
      order.statusHistory.push({ status: order.status, note: `Date moved from ${order.fulfilment.date} to ${req.body.date}` });
      order.fulfilment.date = req.body.date;
    }
    if (req.body.slotId !== undefined) {
      const slot = (await getSettings()).delivery.slots.find((s) => s.id === req.body.slotId);
      if (!slot) throw new HttpError(400, "Invalid slot");
      order.fulfilment.slot = { id: slot.id, label: slot.label };
    }
    await order.save();
    res.json(order);
  })
);

// @route POST /api/admin/orders/:id/photos — { url } finished-cake photo shown to the customer
router.post(
  "/orders/:id/photos",
  wrap(async (req, res) => {
    const order = await loadOrder(req.params.id);
    const url = String(req.body.url || "");
    if (!/^(\/uploads\/|https:\/\/res\.cloudinary\.com\/)/.test(url)) throw new HttpError(400, "Upload the photo first");
    if (order.finishedPhotos.length >= 6) throw new HttpError(400, "Up to 6 photos per order");
    order.finishedPhotos.push(url);
    await order.save();
    res.json(order);
  })
);

router.delete(
  "/orders/:id/photos",
  wrap(async (req, res) => {
    const order = await loadOrder(req.params.id);
    order.finishedPhotos = order.finishedPhotos.filter((p) => p !== req.body.url);
    await order.save();
    res.json(order);
  })
);

// @route GET /api/admin/schedule?from=&to= — the kitchen calendar
router.get(
  "/schedule",
  wrap(async (req, res) => {
    const from = isDateString(req.query.from) ? req.query.from : pkDate();
    const to = isDateString(req.query.to) ? req.query.to : addDays(from, 41);
    const orders = await Order.find({ "fulfilment.date": { $gte: from, $lte: to }, status: { $ne: "Cancelled" } })
      .sort({ "fulfilment.date": 1, "fulfilment.slot.id": 1 })
      .select("orderNumber customer.name fulfilment status payment.status items.name items.quantity items.kind items.weightLb items.image pricing.total requiresAdvance");
    const settings = await getSettings();
    res.json({ from, to, capacity: settings.ordering.dailyCapacity, blockedDates: settings.ordering.blockedDates || [], orders });
  })
);

// ---------- Menu ----------

function productInput(body) {
  const variants = (Array.isArray(body.variants) ? body.variants : [])
    .map((v) => ({ label: clean(v.label, 40), price: Math.round(Number(v.price) || 0), weightLb: Number(v.weightLb) || 0, serves: clean(v.serves, 30) || undefined }))
    .filter((v) => v.label && v.price > 0);
  const out = {
    name: clean(body.name, 120),
    slug: slugify(body.slug || body.name),
    category: body.category,
    occasions: (body.occasions || []).map((o) => clean(o, 40)).filter(Boolean),
    tagline: clean(body.tagline, 160),
    description: clean(body.description, 3000),
    images: (body.images || []).map((i) => ({ url: clean(i.url || i, 400), alt: clean(i.alt, 120) || undefined })).filter((i) => i.url),
    variants,
    flavourMode: ["choice", "fixed", "none"].includes(body.flavourMode) ? body.flavourMode : "choice",
    flavours: (body.flavours || []).map((f) => clean(f, 60)).filter(Boolean),
    fixedFlavour: clean(body.fixedFlavour, 80) || undefined,
    options: {
      message: body.options?.message !== false,
      messageMax: Math.min(Math.max(parseInt(body.options?.messageMax, 10) || 30, 5), 80),
      photo: Boolean(body.options?.photo),
      eggless: body.options?.eggless !== false,
    },
    leadHours: Math.min(Math.max(parseInt(body.leadHours, 10) || 24, 0), 24 * 30),
    requiresAdvance: Boolean(body.requiresAdvance),
    badges: (body.badges || []).map((b) => clean(b, 30)).filter(Boolean),
    allergens: (body.allergens || []).map((b) => clean(b, 30)).filter(Boolean),
    featured: Boolean(body.featured),
    isActive: body.isActive !== false,
    sortOrder: parseInt(body.sortOrder, 10) || 100,
  };
  if (!out.name) throw new HttpError(400, "Please give the item a name");
  if (!Product.CATEGORIES.includes(out.category)) throw new HttpError(400, "Please choose a category");
  if (!variants.length) throw new HttpError(400, "Add at least one size with a price");
  if (!out.images.length) throw new HttpError(400, "Add at least one photo");
  return out;
}

router.get(
  "/products",
  wrap(async (req, res) => {
    res.json(await productService.search({ ...req.query, includeInactive: true, limit: 60, sort: req.query.sort || "featured" }));
  })
);

router.get("/products/:id", wrap(async (req, res) => res.json(await productService.getProduct(req.params.id, { includeInactive: true }))));

router.post(
  "/products",
  wrap(async (req, res) => {
    const input = productInput(req.body);
    let slug = input.slug;
    for (let n = 2; await Product.exists({ slug }); n++) slug = `${input.slug}-${n}`;
    res.status(201).json(await Product.create({ ...input, slug }));
  })
);

router.put(
  "/products/:id",
  wrap(async (req, res) => {
    const product = await productService.getProduct(req.params.id, { includeInactive: true });
    const input = productInput(req.body);
    if (input.slug !== product.slug && (await Product.exists({ slug: input.slug, _id: { $ne: product._id } }))) throw new HttpError(409, "Another item already uses that link");
    product.set(input);
    await product.save();
    res.json(product);
  })
);

router.patch(
  "/products/:id",
  wrap(async (req, res) => {
    const product = await productService.getProduct(req.params.id, { includeInactive: true });
    for (const key of ["isActive", "featured"]) if (typeof req.body[key] === "boolean") product[key] = req.body[key];
    if (req.body.sortOrder !== undefined) product.sortOrder = parseInt(req.body.sortOrder, 10) || 100;
    await product.save();
    res.json(product);
  })
);

router.delete(
  "/products/:id",
  wrap(async (req, res) => {
    const product = await productService.getProduct(req.params.id, { includeInactive: true });
    await product.deleteOne();
    res.json({ message: `${product.name} deleted` });
  })
);

// ---------- Settings ----------

router.get("/settings", wrap(async (req, res) => res.json(await getSettings({ fresh: true }))));

router.put(
  "/settings/:section",
  wrap(async (req, res) => {
    if (!SECTIONS.includes(req.params.section)) throw new HttpError(404, "Unknown settings section");
    res.json(await updateSection(req.params.section, req.body));
  })
);

// ---------- Customers ----------

router.get(
  "/users",
  wrap(async (req, res) => {
    const filter = {};
    if (req.query.q) {
      const q = escapeRegex(String(req.query.q).slice(0, 60));
      filter.$or = [{ name: { $regex: q, $options: "i" } }, { email: { $regex: q, $options: "i" } }, { phone: { $regex: q } }];
    }
    const users = await User.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    const stats = await Order.aggregate([{ $match: { user: { $in: users.map((u) => u._id) }, status: { $ne: "Cancelled" } } }, { $group: { _id: "$user", orders: { $sum: 1 }, spent: { $sum: "$pricing.total" }, last: { $max: "$createdAt" } } }]);
    const byUser = new Map(stats.map((s) => [String(s._id), s]));
    res.json(users.map(({ password, ...u }) => ({ ...u, orders: byUser.get(String(u._id))?.orders || 0, spent: byUser.get(String(u._id))?.spent || 0, lastOrder: byUser.get(String(u._id))?.last })));
  })
);

router.patch(
  "/users/:id",
  wrap(async (req, res) => {
    if (String(req.params.id) === String(req.user._id)) throw new HttpError(400, "You can't change your own role");
    if (!["customer", "admin"].includes(req.body.role)) throw new HttpError(400, "Invalid role");
    const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { new: true });
    if (!user) throw new HttpError(404, "User not found");
    res.json(user.toPublic());
  })
);

// ---------- Reviews, enquiries, subscribers ----------

router.get(
  "/reviews",
  wrap(async (req, res) => {
    const filter = req.query.status === "pending" ? { approved: false } : req.query.status === "approved" ? { approved: true } : {};
    res.json(await Review.find(filter).sort({ createdAt: -1 }).limit(200).populate("product", "name slug images"));
  })
);

router.patch(
  "/reviews/:id",
  wrap(async (req, res) => {
    const review = await Review.findById(req.params.id);
    if (!review) throw new HttpError(404, "Review not found");
    for (const key of ["approved", "featured"]) if (typeof req.body[key] === "boolean") review[key] = req.body[key];
    if (review.featured) review.approved = true;
    await review.save();
    await productService.refreshRating(review.product);
    res.json(review);
  })
);

router.delete(
  "/reviews/:id",
  wrap(async (req, res) => {
    const review = await Review.findByIdAndDelete(req.params.id);
    if (review) await productService.refreshRating(review.product);
    res.json({ message: "Review deleted" });
  })
);

router.get(
  "/enquiries",
  wrap(async (req, res) => {
    const filter = {};
    if (req.query.type) filter.type = req.query.type;
    if (req.query.status) filter.status = req.query.status;
    res.json(await Enquiry.find(filter).sort({ createdAt: -1 }).limit(300));
  })
);

router.patch(
  "/enquiries/:id",
  wrap(async (req, res) => {
    if (!["new", "replied", "closed"].includes(req.body.status)) throw new HttpError(400, "Invalid status");
    const enquiry = await Enquiry.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    if (!enquiry) throw new HttpError(404, "Enquiry not found");
    res.json(enquiry);
  })
);

router.delete(
  "/enquiries/:id",
  wrap(async (req, res) => {
    await Enquiry.findByIdAndDelete(req.params.id);
    res.json({ message: "Enquiry deleted" });
  })
);

router.get("/subscribers", wrap(async (req, res) => res.json(await Subscriber.find().sort({ createdAt: -1 }).limit(1000))));

module.exports = router;
