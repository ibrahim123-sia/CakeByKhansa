const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { imageUpload, saveImage } = require("../utils/uploads");
const { protect, admin } = require("../middleware/authMiddleware");

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const publicLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 25, standardHeaders: "draft-8", legacyHeaders: false, message: { message: "Too many uploads. Please try again later." } });

// @route POST /api/uploads?folder=reference|payment — customers' reference photos and payment screenshots
router.post(
  "/",
  publicLimiter,
  imageUpload.single("image"),
  wrap(async (req, res) => {
    const folder = req.query.folder === "payment" ? "payment" : "reference";
    res.status(201).json({ url: await saveImage(req.file, folder) });
  })
);

// @route POST /api/uploads/admin — menu photos, finished-cake photos
router.post(
  "/admin",
  protect,
  admin,
  imageUpload.single("image"),
  wrap(async (req, res) => {
    const folder = req.query.folder === "finished" ? "finished" : "products";
    res.status(201).json({ url: await saveImage(req.file, folder) });
  })
);

module.exports = router;
