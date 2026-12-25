const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { getSettings, publicSettings } = require("../services/settingsService");
const pricing = require("../services/pricingService");
const { Review, Enquiry, Subscriber } = require("../models/misc");
const { isValidEmail, normalizeEmail, clean } = require("../utils/text");
const HttpError = require("../utils/httpError");

const router = express.Router();

const formLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: "draft-8", legacyHeaders: false, message: { message: "Too many requests. Please try again in a few minutes." } });

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// @route GET /api/store/config — menu settings the storefront needs
router.get(
  "/config",
  wrap(async (req, res) => {
    res.set("Cache-Control", "public, max-age=30");
    res.json(publicSettings(await getSettings()));
  })
);

// @route GET /api/store/availability?lead=72 — delivery calendar
router.get(
  "/availability",
  wrap(async (req, res) => {
    const leadHours = Math.min(Math.max(parseInt(req.query.lead, 10) || 24, 0), 24 * 30);
    res.json(await pricing.availability(await getSettings(), { leadHours, days: parseInt(req.query.days, 10) || undefined }));
  })
);

// @route POST /api/store/custom-quote — live price for the cake builder
router.post(
  "/custom-quote",
  wrap(async (req, res) => {
    const settings = await getSettings();
    const result = pricing.priceCustomCake(req.body || {}, settings);
    res.json({
      price: result.unitPrice,
      breakdown: result.breakdown,
      details: result.details,
      leadHours: result.leadHours,
      serves: result.serves,
      advance: Math.round((result.unitPrice * settings.ordering.advancePercent) / 100),
      custom: result.custom,
    });
  })
);

// @route GET /api/store/testimonials — featured reviews for the home page
router.get(
  "/testimonials",
  wrap(async (req, res) => {
    const reviews = await Review.find({ approved: true, featured: true }).sort({ createdAt: -1 }).limit(12).select("name occasion rating comment createdAt verified").lean();
    const agg = await Review.aggregate([{ $match: { approved: true } }, { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } }]);
    res.json({ reviews, average: agg[0] ? Math.round(agg[0].avg * 10) / 10 : 5, count: agg[0]?.count || 0 });
  })
);

// @route POST /api/store/subscribe
router.post(
  "/subscribe",
  formLimiter,
  wrap(async (req, res) => {
    const email = normalizeEmail(req.body.email);
    if (!isValidEmail(email)) throw new HttpError(400, "Please enter a valid email");
    await Subscriber.updateOne({ email }, { $setOnInsert: { email } }, { upsert: true });
    res.json({ message: "You're on the list! Look out for seasonal menus and Eid pre-orders." });
  })
);

// @route POST /api/store/enquiries — contact, baking classes, corporate orders
router.post(
  "/enquiries",
  formLimiter,
  wrap(async (req, res) => {
    const type = ["contact", "class", "corporate"].includes(req.body.type) ? req.body.type : "contact";
    const enquiry = {
      type,
      name: clean(req.body.name, 80),
      phone: clean(req.body.phone, 30),
      email: normalizeEmail(req.body.email) || undefined,
      subject: clean(req.body.subject, 120),
      message: clean(req.body.message, 2000),
      eventDate: clean(req.body.eventDate, 10) || undefined,
    };
    if (!enquiry.name) throw new HttpError(400, "Please tell us your name");
    if (!enquiry.phone && !enquiry.email) throw new HttpError(400, "Please add a phone number or email so we can reply");
    if (enquiry.email && !isValidEmail(enquiry.email)) throw new HttpError(400, "Please enter a valid email");
    await Enquiry.create(enquiry);
    res.status(201).json({ message: "Thank you! Khansa will get back to you within a day, usually on WhatsApp." });
  })
);

module.exports = router;
