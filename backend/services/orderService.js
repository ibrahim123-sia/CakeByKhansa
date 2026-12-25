const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");
const HttpError = require("../utils/httpError");
const { getSettings } = require("./settingsService");
const pricing = require("./pricingService");
const cartService = require("./cartService");
const { normalizePhone, normalizeEmail, isValidEmail, clean } = require("../utils/text");
const { pkDate } = require("../utils/dates");

const ONLINE_METHODS = ["jazzcash", "easypaisa", "bank"];
const CUSTOMER_CANCELLABLE = ["Received", "Confirmed"];

// ---------- Checkout validation ----------

function validateCheckout(input = {}, settings, user) {
  const customer = {
    name: clean(input.customer?.name || user?.name, 80),
    phone: normalizePhone(input.customer?.phone || user?.phone),
    email: normalizeEmail(input.customer?.email || user?.email) || undefined,
  };
  const missing = [];
  if (!customer.name) missing.push("your name");
  if (!customer.phone) missing.push("a valid mobile number");
  if (customer.email && !isValidEmail(customer.email)) throw new HttpError(400, "Please enter a valid email address");

  const f = input.fulfilment || {};
  const method = f.method === "pickup" ? "pickup" : "delivery";
  if (method === "pickup" && !settings.delivery.pickup?.enabled) throw new HttpError(400, "Pickup isn't available right now");

  const slot = settings.delivery.slots.find((s) => s.id === f.slotId && s.active !== false);
  if (!slot) missing.push("a time slot");

  const fulfilment = {
    method,
    date: f.date,
    slot: slot ? { id: slot.id, label: slot.label } : undefined,
    recipientName: clean(f.recipientName, 80) || undefined,
    recipientPhone: f.recipientPhone ? normalizePhone(f.recipientPhone) || undefined : undefined,
    giftNote: clean(f.giftNote, 300) || undefined,
  };

  if (method === "delivery") {
    const zone = settings.delivery.zones.find((z) => z.name === f.zone && z.active !== false);
    if (!zone) missing.push("your delivery area");
    fulfilment.zone = zone?.name;
    fulfilment.address = clean(f.address, 300);
    fulfilment.landmark = clean(f.landmark, 150) || undefined;
    if (!fulfilment.address) missing.push("the delivery address");
  }

  if (missing.length) throw new HttpError(400, `Please add ${missing.join(", ")}`);

  const paymentMethod = String(input.paymentMethod || "");
  const enabled = settings.payment.methods.filter((m) => m.active !== false).map((m) => m.id);
  if (!enabled.includes(paymentMethod)) throw new HttpError(400, "Please choose a payment method");

  return { customer, fulfilment, paymentMethod, couponCode: clean(input.couponCode, 30) || undefined, note: clean(input.note, 500) || undefined };
}

// Prices the current cart for checkout. Used for the live summary on the
// checkout page and again when the order is placed.
async function checkoutQuote(owner, input = {}, user) {
  const settings = await getSettings();
  const cart = await cartService.view(owner);
  const totals = await pricing.quote(settings, cart.lines, {
    method: input.fulfilment?.method === "pickup" ? "pickup" : "delivery",
    zone: input.fulfilment?.zone,
    slotId: input.fulfilment?.slotId,
    couponCode: input.couponCode,
    paymentMethod: input.paymentMethod,
    phone: normalizePhone(input.customer?.phone || user?.phone) || undefined,
    email: normalizeEmail(input.customer?.email || user?.email) || undefined,
  });
  return { cart, totals, settings };
}

// ---------- Placing orders ----------

async function placeOrder({ owner, user, input, source = "web" }) {
  const { cart, totals, settings } = await checkoutQuote(owner, input, user);
  if (cart.lines.length === 0) throw new HttpError(400, "Your box is empty");
  if (cart.problems.length) throw new HttpError(409, `Please update your box: ${cart.problems.map((p) => p.message).join("; ")}`);

  const checkout = validateCheckout(input, settings, user);
  if (checkout.couponCode && totals.couponError) throw new HttpError(400, totals.couponError);
  if (checkout.paymentMethod === "cod" && !totals.codAllowed) {
    throw new HttpError(400, `Custom cakes and orders above Rs. ${settings.ordering.codLimit.toLocaleString("en-US")} need a ${settings.ordering.advancePercent}% advance. Please choose JazzCash, Easypaisa or bank transfer.`);
  }
  await pricing.assertDateAvailable(settings, checkout.fulfilment.date, totals.leadHours);

  const order = await Order.create({
    user: user?._id,
    guestId: user ? undefined : owner.guestId,
    customer: checkout.customer,
    items: cart.lines.map(({ lineId, breakdown, category, requiresAdvance, flavourId, ...item }) => item),
    fulfilment: checkout.fulfilment,
    pricing: {
      itemsTotal: totals.itemsTotal,
      deliveryFee: checkout.fulfilment.method === "delivery" ? totals.deliveryFee : 0,
      slotFee: totals.slotFee,
      discount: totals.discount,
      couponCode: totals.couponCode || undefined,
      total: totals.total,
      advanceDue: totals.advanceDue,
    },
    payment: { method: checkout.paymentMethod, status: "unpaid" },
    requiresAdvance: totals.requiresAdvance,
    customerNote: checkout.note,
    source,
  });

  await cartService.clearCart(owner);
  const productIds = cart.lines.filter((l) => l.productId).map((l) => l.productId);
  if (productIds.length) await Product.updateMany({ _id: { $in: productIds } }, { $inc: { soldCount: 1 } });

  if (user) {
    const updates = {};
    if (!user.phone) updates.phone = checkout.customer.phone;
    const f = checkout.fulfilment;
    if (f.method === "delivery" && !(user.addresses || []).some((a) => a.address === f.address)) {
      updates.$push = { addresses: { $each: [{ label: "Home", zone: f.zone, address: f.address, landmark: f.landmark }], $slice: -5 } };
    }
    if (Object.keys(updates).length) await User.updateOne({ _id: user._id }, updates);
  }
  return order;
}

// ---------- Finding orders ----------

const canView = (order, user) => user && (user.role === "admin" || (order.user && String(order.user) === String(user._id)));

async function getOrderForUser(orderId, user) {
  if (!mongoose.Types.ObjectId.isValid(orderId)) throw new HttpError(404, "Order not found");
  const order = await Order.findById(orderId);
  if (!order || !canView(order, user)) throw new HttpError(404, "Order not found");
  return order;
}

// An order belonging to this owner, by id or order number.
async function findOwnedOrder(owner, ref) {
  const value = String(ref || "").trim();
  const byOwner = owner.user ? { user: owner.user } : { guestId: owner.guestId };
  const query = mongoose.Types.ObjectId.isValid(value) ? { ...byOwner, _id: value } : { ...byOwner, orderNumber: value.toUpperCase() };
  const order = await Order.findOne(query);
  if (!order) throw new HttpError(404, "I couldn't find that order on this device or account");
  return order;
}

// Public tracking: needs the order number and the phone number used.
async function trackOrder(orderNumber, phone) {
  const number = String(orderNumber || "").trim().toUpperCase();
  const contact = normalizePhone(phone);
  if (!number || !contact) throw new HttpError(400, "Enter your order number and phone number");
  const order = await Order.findOne({ orderNumber: number });
  if (!order || order.customer.phone !== contact) throw new HttpError(404, "No order matches that order number and phone number");
  return order;
}

const listForOwner = (owner, limit = 20) =>
  Order.find(owner.user ? { user: owner.user } : { guestId: owner.guestId }).sort({ createdAt: -1 }).limit(limit);

// ---------- Changes ----------

function canCustomerCancel(order) {
  return CUSTOMER_CANCELLABLE.includes(order.status) && order.fulfilment.date > pkDate();
}

async function cancelOrder(order, { reason = "Cancelled by customer", byAdmin = false } = {}) {
  if (order.status === "Cancelled") throw new HttpError(409, "This order is already cancelled");
  if (!byAdmin && !canCustomerCancel(order)) {
    throw new HttpError(409, "We've already started on this order, so it can't be cancelled online. Please message us on WhatsApp.");
  }
  order.status = "Cancelled";
  order.cancelReason = clean(reason, 200);
  order.statusHistory.push({ status: "Cancelled", note: order.cancelReason });
  await order.save();
  return order;
}

async function updateStatus(order, status, note) {
  if (!Order.STATUSES.includes(status)) throw new HttpError(400, "Invalid order status");
  if (order.status === status) return order;
  if (order.status === "Cancelled") throw new HttpError(409, "Cancelled orders can't be changed");
  if (status === "Cancelled") return cancelOrder(order, { reason: note || "Cancelled by Cake By Khansa", byAdmin: true });

  order.status = status;
  if (status === "Delivered" && order.payment.method === "cod" && order.payment.status !== "paid") {
    order.payment.status = "paid";
    order.payment.amountPaid = order.pricing.total;
  }
  order.statusHistory.push({ status, note: clean(note, 200) || undefined });
  await order.save();
  return order;
}

async function submitPaymentProof(order, { proofUrl, reference }) {
  if (!ONLINE_METHODS.includes(order.payment.method)) throw new HttpError(400, "This order is cash on delivery");
  if (order.status === "Cancelled") throw new HttpError(409, "This order was cancelled");
  if (["advance_paid", "paid"].includes(order.payment.status)) throw new HttpError(409, "Payment for this order is already verified");
  const url = String(proofUrl || "");
  if (!/^(\/uploads\/|https:\/\/res\.cloudinary\.com\/)/.test(url) && !reference) {
    throw new HttpError(400, "Upload a screenshot or enter the transaction ID");
  }
  if (url) order.payment.proofUrl = url;
  if (reference) order.payment.reference = clean(reference, 60);
  order.payment.status = "proof_submitted";
  order.statusHistory.push({ status: order.status, note: "Payment proof submitted" });
  await order.save();
  return order;
}

async function recordPayment(order, { amount, status }) {
  if (!Order.PAYMENT_STATUSES.includes(status)) throw new HttpError(400, "Invalid payment status");
  const paid = Math.max(Math.round(Number(amount) || 0), 0);
  order.payment.status = status;
  order.payment.amountPaid = status === "paid" ? order.pricing.total : status === "unpaid" ? 0 : paid || order.pricing.advanceDue || 0;
  if (["advance_paid", "paid"].includes(status)) order.payment.verifiedAt = new Date();
  // Verifying the advance confirms a freshly received order.
  if (status !== "unpaid" && status !== "refunded" && order.status === "Received") {
    order.status = "Confirmed";
    order.statusHistory.push({ status: "Confirmed", note: "Payment verified" });
  }
  await order.save();
  return order;
}

async function adjustPrice(order, { amount, note }) {
  const value = Math.round(Number(amount) || 0);
  if (Math.abs(value) > 500000) throw new HttpError(400, "That adjustment looks too large");
  const p = order.pricing;
  p.adjustment = { amount: value, note: clean(note, 200) };
  p.total = Math.max(p.itemsTotal + (p.deliveryFee || 0) + (p.slotFee || 0) - (p.discount || 0) + value, 0);
  if (order.requiresAdvance || order.payment.method !== "cod") {
    const settings = await getSettings();
    p.advanceDue = order.requiresAdvance ? Math.round((p.total * settings.ordering.advancePercent) / 100) : p.total;
  }
  order.markModified("pricing");
  order.statusHistory.push({ status: order.status, note: `Price adjusted by Rs. ${value.toLocaleString("en-US")}${note ? `: ${clean(note, 120)}` : ""}` });
  await order.save();
  return order;
}

// What a customer (or Cherry) may see about an order.
function publicOrder(order) {
  const o = order.toJSON ? order.toJSON() : order;
  return {
    _id: o._id,
    orderNumber: o.orderNumber,
    status: o.status,
    statusHistory: o.statusHistory,
    customer: o.customer,
    items: o.items,
    fulfilment: o.fulfilment,
    pricing: o.pricing,
    payment: { method: o.payment.method, status: o.payment.status, amountPaid: o.payment.amountPaid, reference: o.payment.reference, hasProof: Boolean(o.payment.proofUrl) },
    balanceDue: Math.max((o.pricing?.total || 0) - (o.payment?.amountPaid || 0), 0),
    requiresAdvance: o.requiresAdvance,
    finishedPhotos: o.finishedPhotos,
    customerNote: o.customerNote,
    cancelReason: o.cancelReason,
    canCancel: canCustomerCancel(order),
    reviewed: o.reviewed,
    createdAt: o.createdAt,
  };
}

module.exports = {
  validateCheckout,
  checkoutQuote,
  placeOrder,
  getOrderForUser,
  findOwnedOrder,
  trackOrder,
  listForOwner,
  canCustomerCancel,
  cancelOrder,
  updateStatus,
  submitPaymentProof,
  recordPayment,
  adjustPrice,
  publicOrder,
  ONLINE_METHODS,
};
