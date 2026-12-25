const mongoose = require("mongoose");

const CATEGORIES = ["signature", "bento", "theme", "celebration", "cupcakes", "brownies", "desserts", "gifts"];

// A size the customer can pick: a weight for cakes ("2 lb") or a box for
// cupcakes and brownies ("Box of 6"). weightLb drives per-pound surcharges
// (premium flavours, eggless); boxes leave it at 0.
const variantSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    weightLb: { type: Number, default: 0, min: 0 },
    serves: { type: String, trim: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: { type: String, enum: CATEGORIES, required: true, index: true },
    occasions: [{ type: String, trim: true }],
    tagline: { type: String, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 3000 },
    images: [{ url: { type: String, required: true }, alt: String, _id: false }],
    variants: { type: [variantSchema], validate: [(v) => v.length > 0, "Add at least one size"] },
    // "choice": the customer picks a flavour (any available one, or one of `flavours` if set)
    // "fixed": the item comes in one flavour (fixedFlavour); "none": no flavour (gifts)
    flavourMode: { type: String, enum: ["choice", "fixed", "none"], default: "choice" },
    flavours: [{ type: String }],
    fixedFlavour: { type: String, trim: true },
    options: {
      message: { type: Boolean, default: true },
      messageMax: { type: Number, default: 30 },
      photo: { type: Boolean, default: false },
      eggless: { type: Boolean, default: true },
    },
    leadHours: { type: Number, default: 24, min: 0 },
    requiresAdvance: { type: Boolean, default: false },
    badges: [{ type: String, trim: true }],
    allergens: [{ type: String, trim: true }],
    featured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 100 },
    rating: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
    soldCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

productSchema.virtual("fromPrice").get(function fromPrice() {
  return this.variants?.length ? Math.min(...this.variants.map((v) => v.price)) : 0;
});
productSchema.set("toJSON", { virtuals: true });
productSchema.set("toObject", { virtuals: true });
productSchema.index({ name: "text", tagline: "text", description: "text", occasions: "text" });

productSchema.statics.CATEGORIES = CATEGORIES;

module.exports = mongoose.model("Product", productSchema);
