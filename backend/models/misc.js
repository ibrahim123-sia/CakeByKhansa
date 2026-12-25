// Smaller models: reviews, enquiries, newsletter subscribers and assistant sessions.
const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    occasion: { type: String, trim: true, maxlength: 60 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, maxlength: 1200 },
    approved: { type: Boolean, default: false },
    featured: { type: Boolean, default: false },
    verified: { type: Boolean, default: false },
    sample: { type: Boolean, default: false }, // demo data from the seeder
  },
  { timestamps: true }
);

// Contact messages, baking-class registrations and corporate / bulk requests.
const enquirySchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["contact", "class", "corporate"], default: "contact", index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, trim: true, maxlength: 30 },
    email: { type: String, trim: true, lowercase: true, maxlength: 120 },
    subject: { type: String, trim: true, maxlength: 120 },
    message: { type: String, trim: true, maxlength: 2000 },
    eventDate: String,
    status: { type: String, enum: ["new", "replied", "closed"], default: "new", index: true },
  },
  { timestamps: true }
);

const subscriberSchema = new mongoose.Schema(
  { email: { type: String, required: true, unique: true, trim: true, lowercase: true } },
  { timestamps: true }
);

// One conversation with Cherry. `messages` is the raw chat-completions history
// (user, assistant, tool) so the model sees its earlier tool calls; `transcript`
// is the simplified version the chat window re-renders.
const agentSessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    guestId: { type: String, index: true },
    messages: { type: [mongoose.Schema.Types.Mixed], default: [] },
    transcript: { type: [mongoose.Schema.Types.Mixed], default: [] },
    // Customer messages so far. Orders must be confirmed in a later turn than the one that prepared them.
    turn: { type: Number, default: 0 },
    pendingAction: { type: mongoose.Schema.Types.Mixed, default: null },
    lastActiveAt: { type: Date, default: Date.now },
  },
  { timestamps: true, minimize: false }
);
agentSessionSchema.index({ lastActiveAt: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 });

module.exports = {
  Review: mongoose.model("Review", reviewSchema),
  Enquiry: mongoose.model("Enquiry", enquirySchema),
  Subscriber: mongoose.model("Subscriber", subscriberSchema),
  AgentSession: mongoose.model("AgentSession", agentSessionSchema),
};
