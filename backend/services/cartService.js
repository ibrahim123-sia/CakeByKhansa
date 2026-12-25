const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const HttpError = require("../utils/httpError");
const { getSettings } = require("./settingsService");
const pricing = require("./pricingService");

const MAX_LINES = 15;

// Who owns a cart: a signed-in user, or a guest identified by a random id the
// browser keeps. Never taken from the request body for signed-in users.
function resolveOwner(user, guestId) {
  if (user) return { user: user._id };
  const id = String(guestId || "").trim();
  if (!/^guest_[a-zA-Z0-9_-]{6,64}$/.test(id)) throw new HttpError(400, "Missing guest id");
  return { guestId: id };
}

const ownerQuery = (owner) => (owner.user ? { user: owner.user } : { guestId: owner.guestId });

const getCart = (owner) => Cart.findOne(ownerQuery(owner));

async function getOrCreate(owner) {
  return (await getCart(owner)) || new Cart({ ...ownerQuery(owner), lines: [] });
}

// The cart with live prices, ready for the storefront or the assistant.
async function view(owner) {
  const [cart, settings] = await Promise.all([getCart(owner), getSettings()]);
  const lines = cart?.lines || [];
  const { priced, problems } = await pricing.priceLines(lines, settings);
  const itemsTotal = priced.reduce((s, l) => s + l.lineTotal, 0);
  return {
    lines: priced,
    problems,
    itemCount: priced.reduce((n, l) => n + l.quantity, 0),
    itemsTotal,
    leadHours: Math.max(24, ...priced.map((l) => l.leadHours || 0)),
    requiresAdvance: priced.some((l) => l.requiresAdvance),
  };
}

// Builds the stored line from a request, validating it by pricing it once.
async function buildLine(input, settings) {
  const kind = input.kind === "custom" ? "custom" : "product";
  if (kind === "custom") {
    const { custom } = pricing.priceCustomCake(input.custom, settings);
    pricing.resolveAddons(settings, input.addons);
    return { kind, custom, addons: normalizeAddons(input.addons), quantity: 1 };
  }

  const ref = String(input.productId || input.slug || "");
  const product = mongoose.Types.ObjectId.isValid(ref) ? await Product.findById(ref) : await Product.findOne({ slug: ref });
  if (!product) throw new HttpError(404, "That item is no longer on the menu");
  const line = {
    kind,
    productId: product._id,
    variantLabel: input.variantLabel,
    flavourId: input.flavourId,
    eggless: Boolean(input.eggless),
    message: input.message,
    photoUrl: input.photoUrl,
    notes: input.notes,
    addons: normalizeAddons(input.addons),
    quantity: input.quantity,
  };
  const priced = pricing.priceProductLine(line, product, settings);
  return {
    ...line,
    variantLabel: priced.variantLabel,
    flavourId: priced.flavourId,
    eggless: priced.eggless,
    message: priced.message,
    photoUrl: priced.photoUrl,
    notes: priced.notes,
    quantity: priced.quantity,
    product,
  };
}

const normalizeAddons = (addons) =>
  (Array.isArray(addons) ? addons : []).map((a) => ({ id: String(a?.id || ""), qty: parseInt(a?.qty, 10) || 1 })).filter((a) => a.id);

const sameChoice = (a, b) =>
  a.kind === "product" &&
  String(a.productId) === String(b.productId) &&
  a.variantLabel === b.variantLabel &&
  (a.flavourId || "") === (b.flavourId || "") &&
  Boolean(a.eggless) === Boolean(b.eggless) &&
  (a.message || "") === (b.message || "") &&
  (a.photoUrl || "") === (b.photoUrl || "") &&
  (a.notes || "") === (b.notes || "") &&
  JSON.stringify(a.addons || []) === JSON.stringify(b.addons || []);

async function addLine(owner, input) {
  const settings = await getSettings();
  const { product, ...line } = await buildLine(input, settings);
  const cart = await getOrCreate(owner);

  const existing = cart.lines.find((l) => sameChoice(l, line));
  let lineId;
  if (existing) {
    existing.quantity = Math.min(existing.quantity + (line.quantity || 1), 20);
    lineId = existing._id;
  } else {
    if (cart.lines.length >= MAX_LINES) throw new HttpError(400, "Your box is full. Check out or remove something first.");
    cart.lines.push(line);
    lineId = cart.lines[cart.lines.length - 1]._id;
  }
  await cart.save();
  return { cart, lineId: String(lineId), name: product?.name || `Custom ${line.custom.styleName} Cake` };
}

async function updateLine(owner, lineId, changes = {}) {
  const cart = await getCart(owner);
  const line = cart?.lines.id(lineId);
  if (!line) throw new HttpError(404, "That item isn't in your box any more");
  if (changes.quantity !== undefined) {
    const qty = parseInt(changes.quantity, 10);
    if (!Number.isFinite(qty) || qty < 0 || qty > 20) throw new HttpError(400, "Quantity must be between 0 and 20");
    if (qty === 0) line.deleteOne();
    else if (line.kind === "custom" && qty > 1) throw new HttpError(400, "Custom cakes are made one at a time. Add another design for a second cake.");
    else line.quantity = qty;
  }
  if (changes.addons !== undefined && line.$isDeleted?.() !== true) {
    line.addons = normalizeAddons(changes.addons);
  }
  await cart.save();
  return cart;
}

async function removeLine(owner, lineId) {
  return updateLine(owner, lineId, { quantity: 0 });
}

async function clearCart(owner) {
  await Cart.updateOne(ownerQuery(owner), { $set: { lines: [] } });
}

// Moves a guest's box into their account when they sign in.
async function mergeGuestCart(user, guestId) {
  if (!guestId) return;
  const guest = await Cart.findOne({ guestId });
  if (!guest || guest.lines.length === 0) return;
  const cart = await getOrCreate({ user: user._id });
  for (const line of guest.lines) {
    const plain = line.toObject();
    delete plain._id;
    const existing = cart.lines.find((l) => sameChoice(l, plain));
    if (existing) existing.quantity = Math.min(existing.quantity + plain.quantity, 20);
    else if (cart.lines.length < MAX_LINES) cart.lines.push(plain);
  }
  await cart.save();
  await guest.deleteOne();
}

module.exports = { resolveOwner, getCart, view, addLine, updateLine, removeLine, clearCart, mergeGuestCart };
