const mongoose = require("mongoose");

// A cart line stores the customer's choices only. Prices are recomputed from
// the current menu and settings every time the cart is read.
const lineSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["product", "custom"], required: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    variantLabel: String,
    flavourId: String,
    eggless: { type: Boolean, default: false },
    message: String,
    photoUrl: String,
    notes: String,
    custom: { type: mongoose.Schema.Types.Mixed },
    addons: [{ id: String, qty: { type: Number, default: 1 }, _id: false }],
    quantity: { type: Number, default: 1, min: 1, max: 20 },
  },
  { _id: true, timestamps: true }
);

const cartSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    guestId: { type: String, index: true },
    lines: [lineSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Cart", cartSchema);
