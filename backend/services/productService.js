const mongoose = require("mongoose");
const Product = require("../models/Product");
const HttpError = require("../utils/httpError");
const { escapeRegex } = require("../utils/text");

const SORTS = {
  featured: { featured: -1, sortOrder: 1, soldCount: -1 },
  popular: { soldCount: -1, rating: -1 },
  priceAsc: { fromPrice: 1 },
  priceDesc: { fromPrice: -1 },
  newest: { createdAt: -1 },
  rating: { rating: -1, numReviews: -1 },
};

// Menu search used by the shop page and by Cherry.
async function search({ category, occasion, q, sort = "featured", minPrice, maxPrice, eggless, limit = 24, page = 1, includeInactive = false } = {}) {
  const match = includeInactive ? {} : { isActive: true };
  if (category && category !== "all") match.category = { $in: String(category).split(",") };
  if (occasion) match.occasions = { $in: String(occasion).split(",") };
  if (eggless === true || eggless === "true") match["options.eggless"] = { $ne: false };
  if (q) {
    const words = String(q).trim().split(/\s+/).slice(0, 6).map(escapeRegex);
    match.$and = words.map((w) => ({
      $or: [{ name: { $regex: w, $options: "i" } }, { tagline: { $regex: w, $options: "i" } }, { description: { $regex: w, $options: "i" } }, { occasions: { $regex: w, $options: "i" } }, { category: { $regex: w, $options: "i" } }, { fixedFlavour: { $regex: w, $options: "i" } }],
    }));
  }
  const priceMatch = {};
  if (Number(minPrice)) priceMatch.$gte = Number(minPrice);
  if (Number(maxPrice)) priceMatch.$lte = Number(maxPrice);

  const take = Math.min(Math.max(parseInt(limit, 10) || 24, 1), 60);
  const skip = (Math.max(parseInt(page, 10) || 1, 1) - 1) * take;

  const pipeline = [
    { $match: match },
    { $addFields: { fromPrice: { $min: "$variants.price" } } },
    ...(Object.keys(priceMatch).length ? [{ $match: { fromPrice: priceMatch } }] : []),
    {
      $facet: {
        items: [{ $sort: { ...(SORTS[sort] || SORTS.featured), _id: 1 } }, { $skip: skip }, { $limit: take }],
        total: [{ $count: "n" }],
      },
    },
  ];
  const [result] = await Product.aggregate(pipeline);
  return { products: result.items, total: result.total[0]?.n || 0, page: Math.floor(skip / take) + 1, pages: Math.ceil((result.total[0]?.n || 0) / take) };
}

async function getProduct(ref, { includeInactive = false } = {}) {
  const value = String(ref || "").trim();
  const query = mongoose.Types.ObjectId.isValid(value) ? { _id: value } : { slug: value.toLowerCase() };
  const product = await Product.findOne(query);
  if (!product || (!includeInactive && !product.isActive)) throw new HttpError(404, "We couldn't find that item on the menu");
  return product;
}

async function related(product, limit = 4) {
  return Product.find({
    _id: { $ne: product._id },
    isActive: true,
    $or: [{ category: product.category }, { occasions: { $in: product.occasions || [] } }],
  })
    .sort({ featured: -1, soldCount: -1 })
    .limit(limit);
}

// Recomputes a product's star rating from its approved reviews.
async function refreshRating(productId) {
  if (!productId) return;
  const { Review } = require("../models/misc");
  const [agg] = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(String(productId)), approved: true } },
    { $group: { _id: null, avg: { $avg: "$rating" }, n: { $sum: 1 } } },
  ]);
  await Product.updateOne({ _id: productId }, { rating: agg ? Math.round(agg.avg * 10) / 10 : 0, numReviews: agg?.n || 0 });
}

module.exports = { search, getProduct, related, refreshRating, SORTS };
