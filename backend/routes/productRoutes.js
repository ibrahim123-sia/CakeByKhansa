const express = require("express");
const { rateLimit } = require("express-rate-limit");
const productService = require("../services/productService");
const Product = require("../models/Product");
const Order = require("../models/Order");
const { Review } = require("../models/misc");
const { optionalAuth } = require("../middleware/authMiddleware");
const { clean } = require("../utils/text");
const HttpError = require("../utils/httpError");

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const reviewLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: "draft-8", legacyHeaders: false, message: { message: "Too many reviews. Please try again later." } });

// @route GET /api/products?category=&occasion=&q=&sort=&minPrice=&maxPrice=&page=
router.get(
  "/",
  wrap(async (req, res) => {
    res.json(await productService.search(req.query));
  })
);

// @route GET /api/products/counts — items per category for the shop tabs
router.get(
  "/counts",
  wrap(async (req, res) => {
    const rows = await Product.aggregate([{ $match: { isActive: true } }, { $group: { _id: "$category", n: { $sum: 1 } } }]);
    res.json(Object.fromEntries(rows.map((r) => [r._id, r.n])));
  })
);

// @route GET /api/products/:slug
router.get(
  "/:slug",
  wrap(async (req, res) => {
    const product = await productService.getProduct(req.params.slug);
    res.json(product);
  })
);

// @route GET /api/products/:slug/related
router.get(
  "/:slug/related",
  wrap(async (req, res) => {
    const product = await productService.getProduct(req.params.slug);
    res.json(await productService.related(product, 4));
  })
);

// @route GET /api/products/:slug/reviews
router.get(
  "/:slug/reviews",
  wrap(async (req, res) => {
    const product = await productService.getProduct(req.params.slug);
    const reviews = await Review.find({ product: product._id, approved: true }).sort({ createdAt: -1 }).limit(30).select("name occasion rating comment verified createdAt");
    res.json({ reviews, average: product.rating, count: product.numReviews });
  })
);

// @route POST /api/products/:slug/reviews — published after Khansa approves it
router.post(
  "/:slug/reviews",
  reviewLimiter,
  optionalAuth,
  wrap(async (req, res) => {
    const product = await productService.getProduct(req.params.slug);
    const rating = parseInt(req.body.rating, 10);
    if (!(rating >= 1 && rating <= 5)) throw new HttpError(400, "Please choose a rating from 1 to 5 stars");
    const comment = clean(req.body.comment, 1200);
    if (comment.length < 5) throw new HttpError(400, "Please write a few words about your cake");
    const name = clean(req.body.name || req.user?.name, 60);
    if (!name) throw new HttpError(400, "Please add your name");

    const verified = req.user ? Boolean(await Order.exists({ user: req.user._id, "items.productId": product._id, status: "Delivered" })) : false;
    await Review.create({ product: product._id, user: req.user?._id, name, rating, comment, occasion: clean(req.body.occasion, 60), verified });
    res.status(201).json({ message: "Thank you! Your review will appear once Khansa has seen it." });
  })
);

module.exports = router;
