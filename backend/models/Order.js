const mongoose = require("mongoose");

const STATUSES = ["Received", "Confirmed", "Baking", "Ready", "Out for delivery", "Delivered", "Cancelled"];
const PAYMENT_STATUSES = ["unpaid", "proof_submitted", "advance_paid", "paid", "refunded"];

const itemSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["product", "custom"], required: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
    slug: String,
    name: { type: String, required: true },
    image: String,
    variantLabel: String,
    weightLb: Number,
    flavour: String,
    eggless: Boolean,
    message: String,
    photoUrl: String,
    notes: String,
    custom: mongoose.Schema.Types.Mixed,
    addons: [{ id: String, name: String, price: Number, qty: Number, _id: false }],
    details: [String], // readable breakdown shown to Khansa and the customer
    leadHours: Number,
    unitPrice: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    guestId: { type: String, index: true },
    customer: {
      name: { type: String, required: true },
      phone: { type: String, required: true, index: true },
      email: String,
    },
    items: [itemSchema],
    fulfilment: {
      method: { type: String, enum: ["delivery", "pickup"], required: true },
      date: { type: String, required: true, index: true }, // YYYY-MM-DD, Pakistan time
      slot: { id: String, label: String },
      zone: String,
      address: String,
      landmark: String,
      recipientName: String,
      recipientPhone: String,
      giftNote: String,
    },
    pricing: {
      itemsTotal: Number,
      deliveryFee: Number,
      slotFee: Number,
      discount: Number,
      couponCode: String,
      adjustment: { amount: { type: Number, default: 0 }, note: String },
      total: Number,
      advanceDue: Number,
    },
    payment: {
      method: { type: String, enum: ["cod", "jazzcash", "easypaisa", "bank"], required: true },
      status: { type: String, enum: PAYMENT_STATUSES, default: "unpaid" },
      amountPaid: { type: Number, default: 0 },
      proofUrl: String,
      reference: String,
      verifiedAt: Date,
    },
    requiresAdvance: { type: Boolean, default: false },
    status: { type: String, enum: STATUSES, default: "Received", index: true },
    statusHistory: [{ status: String, note: String, at: { type: Date, default: Date.now }, _id: false }],
    finishedPhotos: [String],
    customerNote: String,
    adminNotes: String,
    cancelReason: String,
    source: { type: String, enum: ["web", "assistant", "whatsapp", "admin"], default: "web" },
    reviewed: { type: Boolean, default: false },
    sample: { type: Boolean, default: false }, // demo data from the seeder
  },
  { timestamps: true }
);

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const randomCode = (n) => Array.from({ length: n }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");

orderSchema.pre("validate", function assignNumber(next) {
  if (!this.orderNumber) this.orderNumber = `CBK-${randomCode(6)}`;
  if (this.isNew && this.statusHistory.length === 0) this.statusHistory.push({ status: this.status, note: "Order placed" });
  next();
});

orderSchema.virtual("balanceDue").get(function balanceDue() {
  return Math.max((this.pricing?.total || 0) - (this.payment?.amountPaid || 0), 0);
});
orderSchema.set("toJSON", { virtuals: true });

orderSchema.statics.STATUSES = STATUSES;
orderSchema.statics.PAYMENT_STATUSES = PAYMENT_STATUSES;

module.exports = mongoose.model("Order", orderSchema);
