const express = require("express");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const cors = require("cors");
const helmet = require("helmet");

if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === "production") throw new Error("JWT_SECRET is not set");
  process.env.JWT_SECRET = "dev-only-secret-change-me";
}

const connectDB = require("./config/db");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");
const { UPLOAD_DIR } = require("./utils/uploads");

const app = express();
app.set("trust proxy", 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(express.json({ limit: "1mb" }));

// CLIENT_URL can list several origins separated by commas. When unset
// (local development) every origin is allowed.
const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)),
  })
);

app.use("/uploads", express.static(UPLOAD_DIR, { maxAge: "30d", fallthrough: false }));

app.use("/api", async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error("[db]", error.message);
    res.status(503).json({ message: "Database connection failed" });
  }
});

app.get("/", (req, res) => res.send("Cake By Khansa API is live"));
app.get("/api/health", (req, res) => res.json({ ok: true }));

app.use("/api/store", require("./routes/storeRoutes"));
app.use("/api/products", require("./routes/productRoutes"));
app.use("/api/cart", require("./routes/cartRoutes"));
app.use("/api/checkout", require("./routes/checkoutRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/uploads", require("./routes/uploadRoutes"));
app.use("/api/agent", require("./routes/agentRoutes"));
app.use("/api/ai", require("./routes/aiRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 9000;
if (require.main === module) {
  connectDB()
    .then(() => app.listen(PORT, () => console.log(`Cake By Khansa API on http://localhost:${PORT}`)))
    .catch((error) => {
      console.error("Could not start:", error.message);
      process.exit(1);
    });
}

module.exports = app;
