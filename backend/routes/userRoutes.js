const express = require("express");
const { rateLimit } = require("express-rate-limit");
const mongoose = require("mongoose");
const User = require("../models/User");
const Product = require("../models/Product");
const cartService = require("../services/cartService");
const { protect, signToken } = require("../middleware/authMiddleware");
const { normalizeEmail, isValidEmail, normalizePhone, clean } = require("../utils/text");
const HttpError = require("../utils/httpError");

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: "draft-8", legacyHeaders: false, message: { message: "Too many attempts. Please try again in a few minutes." } });

const respond = (res, user, status = 200) => res.status(status).json({ user: user.toPublic(), token: signToken(user) });

// @route POST /api/users/register
router.post(
  "/register",
  authLimiter,
  wrap(async (req, res) => {
    const name = clean(req.body.name, 80);
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || "");
    const phone = req.body.phone ? normalizePhone(req.body.phone) : undefined;
    if (!name) throw new HttpError(400, "Please enter your name");
    if (!isValidEmail(email)) throw new HttpError(400, "Please enter a valid email");
    if (password.length < 6) throw new HttpError(400, "Password must be at least 6 characters");
    if (req.body.phone && !phone) throw new HttpError(400, "Please enter a valid mobile number");
    if (await User.exists({ email })) throw new HttpError(409, "An account with this email already exists. Try signing in.");
    const user = await User.create({ name, email, password, phone });
    await cartService.mergeGuestCart(user, req.body.guestId);
    respond(res, user, 201);
  })
);

// @route POST /api/users/login
router.post(
  "/login",
  authLimiter,
  wrap(async (req, res) => {
    const email = normalizeEmail(req.body.email);
    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await user.matchPassword(String(req.body.password || "")))) throw new HttpError(401, "Email or password is incorrect");
    await cartService.mergeGuestCart(user, req.body.guestId);
    respond(res, user);
  })
);

// @route GET /api/users/me
router.get("/me", protect, (req, res) => res.json(req.user.toPublic()));

// @route PUT /api/users/me — name, phone, birthday, addresses, password
router.put(
  "/me",
  protect,
  wrap(async (req, res) => {
    const user = await User.findById(req.user._id).select("+password");
    if (req.body.name !== undefined) user.name = clean(req.body.name, 80) || user.name;
    if (req.body.phone !== undefined) {
      const phone = normalizePhone(req.body.phone);
      if (req.body.phone && !phone) throw new HttpError(400, "Please enter a valid mobile number");
      user.phone = phone || undefined;
    }
    if (req.body.birthday !== undefined) user.birthday = /^\d{2}-\d{2}$/.test(req.body.birthday) ? req.body.birthday : undefined;
    if (Array.isArray(req.body.addresses)) {
      user.addresses = req.body.addresses.slice(0, 5).map((a) => ({ label: clean(a.label, 40) || "Home", zone: clean(a.zone, 80), address: clean(a.address, 300), landmark: clean(a.landmark, 150) })).filter((a) => a.address);
    }
    if (req.body.newPassword) {
      if (!(await user.matchPassword(String(req.body.currentPassword || "")))) throw new HttpError(400, "Your current password is incorrect");
      if (String(req.body.newPassword).length < 6) throw new HttpError(400, "New password must be at least 6 characters");
      user.password = String(req.body.newPassword);
    }
    await user.save();
    res.json(user.toPublic());
  })
);

// @route GET /api/users/wishlist
router.get(
  "/wishlist",
  protect,
  wrap(async (req, res) => {
    res.json(await Product.find({ _id: { $in: req.user.wishlist }, isActive: true }));
  })
);

// @route POST /api/users/wishlist/:productId — toggle
router.post(
  "/wishlist/:productId",
  protect,
  wrap(async (req, res) => {
    const { productId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId) || !(await Product.exists({ _id: productId }))) throw new HttpError(404, "Item not found");
    const has = req.user.wishlist.some((id) => String(id) === productId);
    await User.updateOne({ _id: req.user._id }, has ? { $pull: { wishlist: productId } } : { $addToSet: { wishlist: productId } });
    const user = await User.findById(req.user._id);
    res.json({ wishlist: user.wishlist, saved: !has });
  })
);

module.exports = router;
