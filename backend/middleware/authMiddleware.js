const jwt = require("jsonwebtoken");
const User = require("../models/User");

const getToken = (req) => {
  const header = req.headers.authorization;
  return header && header.startsWith("Bearer ") ? header.slice(7) : null;
};

const loadUser = async (token) => {
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  return User.findById(decoded.userId);
};

// Requires a valid JWT and attaches the user to req.user.
const protect = async (req, res, next) => {
  const token = getToken(req);
  if (!token) return res.status(401).json({ message: "Please sign in to continue" });
  try {
    req.user = await loadUser(token);
    if (!req.user) return res.status(401).json({ message: "Account not found" });
    next();
  } catch (error) {
    res.status(401).json({
      message: error.name === "TokenExpiredError" ? "Your session has expired, please sign in again" : "Invalid session",
    });
  }
};

// Attaches req.user when a valid token is present; otherwise continues as a guest.
const optionalAuth = async (req, res, next) => {
  const token = getToken(req);
  if (!token) return next();
  try {
    req.user = (await loadUser(token)) || undefined;
  } catch {
    req.user = undefined;
  }
  next();
};

const admin = (req, res, next) => {
  if (req.user?.role === "admin") return next();
  res.status(403).json({ message: "Admins only" });
};

const signToken = (user) => jwt.sign({ userId: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "30d" });

module.exports = { protect, optionalAuth, admin, signToken };
