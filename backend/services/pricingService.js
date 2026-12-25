// Every price is computed here on the server from the current menu and
// settings. The storefront, the cake builder and Cherry show the same
// numbers because they all ask this module.

const mongoose = require("mongoose");
const Product = require("../models/Product");
const Order = require("../models/Order");
const HttpError = require("../utils/httpError");
const { clean, rs } = require("../utils/text");
const { earliestDate, isDateString, pkDate, addDays, prettyDate } = require("../utils/dates");

const roundTo50 = (n) => Math.round(n / 50) * 50;
const MAX_ADDON_QTY = 5;
const HEX = /^#[0-9a-f]{6}$/i;
const SAFE_URL = /^(\/uploads\/|https:\/\/res\.cloudinary\.com\/|\/images\/)/;

// Matches by id, then by name ("Lotus", "lotus biscoff"), so a customer's or
// the assistant's wording still finds the right flavour or style.
const norm = (v) => String(v || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
function findByIdOrName(list, ref) {
  const key = norm(ref);
  if (!key) return undefined;
  return (
    list.find((x) => x.id === ref) ||
    list.find((x) => norm(x.id) === key || norm(x.name) === key) ||
    list.find((x) => norm(x.name).includes(key) || key.includes(norm(x.id)))
  );
}
const findFlavour = (settings, ref) => findByIdOrName(settings.flavours, ref);

function resolveAddons(settings, addons = []) {
  const merged = new Map();
  for (const a of Array.isArray(addons) ? addons : []) {
    const addon = settings.addons.find((x) => x.id === a?.id && x.active !== false);
    if (!addon) continue;
    const qty = Math.min(Math.max(parseInt(a.qty, 10) || 1, 1), MAX_ADDON_QTY);
    merged.set(addon.id, { id: addon.id, name: addon.name, price: addon.price, qty });
  }
  return [...merged.values()];
}

const addonsTotal = (addons) => addons.reduce((sum, a) => sum + a.price * a.qty, 0);

// ---------- Ready-menu items ----------

function priceProductLine(line, product, settings) {
  if (!product || !product.isActive) throw new HttpError(404, "That item is no longer on the menu");
  const variant = product.variants.find((v) => v.label === line.variantLabel) || (product.variants.length === 1 ? product.variants[0] : null);
  if (!variant) {
    throw new HttpError(400, `Please choose a size for ${product.name}: ${product.variants.map((v) => v.label).join(", ")}`);
  }

  const details = [variant.label + (variant.serves ? ` (serves ${variant.serves})` : "")];
  let unit = variant.price;
  let flavourName;
  let flavourId;

  if (product.flavourMode === "choice") {
    const allowed = settings.flavours.filter((f) => f.available !== false && (!product.flavours?.length || product.flavours.includes(f.id)));
    const flavour = findByIdOrName(allowed, line.flavourId);
    if (!flavour) {
      throw new HttpError(400, `Please choose a flavour for ${product.name}: ${allowed.map((f) => f.name).join(", ")}`);
    }
    flavourId = flavour.id;
    flavourName = flavour.name;
    const surcharge = flavour.surchargePerLb * (variant.weightLb || 0);
    unit += surcharge;
    details.push(`${flavour.name}${surcharge ? ` (+${rs(surcharge)})` : ""}`);
  } else if (product.flavourMode === "fixed" && product.fixedFlavour) {
    flavourName = product.fixedFlavour;
    details.push(product.fixedFlavour);
  }

  const eggless = Boolean(line.eggless && product.options?.eggless !== false);
  if (eggless) {
    const extra = variant.weightLb ? settings.ordering.egglessPerLb * variant.weightLb : 200;
    unit += extra;
    details.push(`Eggless (+${rs(extra)})`);
  }

  const message = product.options?.message !== false ? clean(line.message, product.options?.messageMax || 30) : "";
  if (message) details.push(`Message: "${message}"`);

  const photoUrl = product.options?.photo && SAFE_URL.test(line.photoUrl || "") ? line.photoUrl : undefined;
  if (photoUrl) details.push("Photo for print attached");

  const notes = clean(line.notes, 300);
  if (notes) details.push(`Notes: ${notes}`);

  const addons = resolveAddons(settings, line.addons);
  const quantity = Math.min(Math.max(parseInt(line.quantity, 10) || 1, 1), 20);

  return {
    kind: "product",
    productId: product._id,
    slug: product.slug,
    name: product.name,
    image: product.images?.[0]?.url,
    category: product.category,
    variantLabel: variant.label,
    weightLb: variant.weightLb || 0,
    flavourId,
    flavour: flavourName,
    eggless,
    message: message || undefined,
    photoUrl,
    notes: notes || undefined,
    addons,
    details,
    leadHours: product.leadHours ?? 24,
    requiresAdvance: Boolean(product.requiresAdvance),
    unitPrice: unit,
    quantity,
    lineTotal: unit * quantity + addonsTotal(addons),
  };
}

// ---------- Custom cakes from the builder (or Cherry) ----------

// Normalises a custom cake request and prices it. Throws a readable error
// when something required is missing, so Cherry can ask for it.
function priceCustomCake(spec = {}, settings) {
  const style = findByIdOrName(settings.styles, spec.styleId);
  if (!style) throw new HttpError(400, `Choose a cake style: ${settings.styles.map((s) => s.name).join(", ")}`);

  const weightLb = Math.round((Number(spec.weightLb) || 0) * 2) / 2;
  if (weightLb < style.minLb) throw new HttpError(400, `${style.name} cakes start at ${style.minLb} lb`);
  if (weightLb > 30) throw new HttpError(400, "For cakes over 30 lb, please message us on WhatsApp");

  const flavour = findFlavour(settings, spec.flavourId);
  if (!flavour || flavour.available === false) {
    throw new HttpError(400, `Choose a flavour: ${settings.flavours.filter((f) => f.available !== false).map((f) => f.name).join(", ")}`);
  }

  const shape = ["round", "square", "heart"].includes(spec.shape) ? spec.shape : "round";
  const occasion = settings.occasions.find((o) => o.id === spec.occasion);
  const tiers = style.id === "tiered" ? (weightLb >= 9 ? 3 : 2) : 1;
  const figurines = style.id === "fondant" || style.id === "tiered" ? Math.min(Math.max(parseInt(spec.figurines, 10) || 0, 0), 10) : 0;
  const eggless = Boolean(spec.eggless);
  const colours = (Array.isArray(spec.colours) ? spec.colours : []).filter((c) => HEX.test(c)).slice(0, 4);
  const referenceImages = (Array.isArray(spec.referenceImages) ? spec.referenceImages : []).filter((u) => SAFE_URL.test(u)).slice(0, 3);
  const finish = ["smooth", "drip", "ruffles", "rosettes", "naked"].includes(spec.finish) ? spec.finish : "smooth";
  const topper = ["none", "flowers", "butterflies", "fruit", "chocolates", "acrylic", "candles"].includes(spec.topper) ? spec.topper : "none";

  const custom = {
    occasion: occasion?.id,
    occasionName: occasion?.name,
    styleId: style.id,
    styleName: style.name,
    weightLb,
    tiers,
    shape,
    flavourId: flavour.id,
    flavourName: flavour.name,
    eggless,
    finish,
    topper,
    colours,
    theme: clean(spec.theme, 400),
    messageOnCake: clean(spec.messageOnCake, 40),
    messageOnBoard: clean(spec.messageOnBoard, 60),
    figurines,
    referenceImages,
    notes: clean(spec.notes, 500),
  };

  const breakdown = [
    { label: `${style.name} · ${weightLb} lb @ ${rs(style.pricePerLb)}/lb`, amount: style.pricePerLb * weightLb },
  ];
  if (flavour.surchargePerLb) breakdown.push({ label: `${flavour.name} (+${rs(flavour.surchargePerLb)}/lb)`, amount: flavour.surchargePerLb * weightLb });
  if (eggless) breakdown.push({ label: "Eggless sponge", amount: settings.ordering.egglessPerLb * weightLb });
  const shapeExtra = settings.ordering.shapeSurcharge?.[shape] || 0;
  if (shapeExtra) breakdown.push({ label: `${shape[0].toUpperCase()}${shape.slice(1)} shape`, amount: shapeExtra });
  if (style.extra) breakdown.push({ label: style.id === "photo" ? "Edible photo print" : "Style extra", amount: style.extra });
  if (figurines) breakdown.push({ label: `${figurines} hand-modelled figure${figurines > 1 ? "s" : ""}`, amount: figurines * settings.ordering.figurinePrice });

  const unitPrice = roundTo50(breakdown.reduce((s, b) => s + b.amount, 0));

  const details = [
    `${style.name}, ${weightLb} lb${tiers > 1 ? `, ${tiers} tiers` : ""}, ${shape}`,
    `${flavour.name}${eggless ? ", eggless" : ""}`,
    custom.occasionName && `Occasion: ${custom.occasionName}`,
    custom.theme && `Theme: ${custom.theme}`,
    finish !== "smooth" && `Finish: ${finish}`,
    topper !== "none" && `Topper: ${topper}`,
    colours.length && `Colours: ${colours.join(", ")}`,
    custom.messageOnCake && `On cake: "${custom.messageOnCake}"`,
    custom.messageOnBoard && `On board: "${custom.messageOnBoard}"`,
    figurines && `${figurines} figure(s)`,
    referenceImages.length && `${referenceImages.length} reference photo(s)`,
    custom.notes && `Notes: ${custom.notes}`,
  ].filter(Boolean);

  return { custom, style, unitPrice, breakdown, details, leadHours: style.leadHours, serves: servesFor(weightLb) };
}

function servesFor(weightLb) {
  const low = Math.round(weightLb * 6);
  const high = Math.round(weightLb * 8);
  return `${low}–${high}`;
}

function priceCustomLine(line, settings) {
  const { custom, style, unitPrice, details, leadHours, breakdown } = priceCustomCake(line.custom, settings);
  const addons = resolveAddons(settings, line.addons);
  const quantity = 1;
  return {
    kind: "custom",
    name: `Custom ${style.name} Cake`,
    image: custom.referenceImages[0] || STYLE_IMAGES[style.id] || STYLE_IMAGES.cream,
    custom,
    weightLb: custom.weightLb,
    flavourId: custom.flavourId,
    flavour: custom.flavourName,
    eggless: custom.eggless,
    message: custom.messageOnCake || undefined,
    addons,
    details,
    breakdown,
    leadHours,
    requiresAdvance: true,
    unitPrice,
    quantity,
    lineTotal: unitPrice * quantity + addonsTotal(addons),
  };
}

const STYLE_IMAGES = {
  cream: "/images/cakes/qubool-hai-nikkah.webp",
  buttercream: "/images/cakes/vintage-bow.webp",
  fondant: "/images/cakes/little-racer-theme.webp",
  photo: "/images/cakes/photo-print-cake.webp",
  tiered: "/images/cakes/bride-to-be-gold.webp",
};

// Prices every cart line. Lines that can no longer be made (item removed,
// flavour retired) come back in `problems` instead of failing the whole cart.
async function priceLines(lines, settings) {
  const ids = lines.filter((l) => l.kind === "product" && l.productId).map((l) => String(l.productId));
  const products = ids.length ? await Product.find({ _id: { $in: ids.filter((x) => mongoose.Types.ObjectId.isValid(x)) } }) : [];
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const priced = [];
  const problems = [];
  for (const line of lines) {
    try {
      const result = line.kind === "custom" ? priceCustomLine(line, settings) : priceProductLine(line, byId.get(String(line.productId)), settings);
      priced.push({ lineId: line._id ? String(line._id) : undefined, ...result });
    } catch (error) {
      if (!(error instanceof HttpError)) throw error;
      problems.push({ lineId: line._id ? String(line._id) : undefined, message: error.message });
    }
  }
  return { priced, problems };
}

// ---------- Delivery dates ----------

async function bookingsByDate(from, to) {
  const rows = await Order.aggregate([
    { $match: { "fulfilment.date": { $gte: from, $lte: to }, status: { $ne: "Cancelled" } } },
    { $group: { _id: "$fulfilment.date", count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [r._id, r.count]));
}

// Calendar of delivery dates for the next `days` days, given the longest lead
// time in the order.
async function availability(settings, { leadHours = 24, days } = {}) {
  const window = Math.min(days || settings.ordering.bookingWindowDays || 60, 120);
  const today = pkDate();
  const earliest = earliestDate(leadHours);
  const last = addDays(today, window);
  const counts = await bookingsByDate(today, last);
  const capacity = settings.ordering.dailyCapacity;
  const blocked = new Set(settings.ordering.blockedDates || []);

  const dates = [];
  for (let i = 1; i <= window; i++) {
    const date = addDays(today, i);
    const booked = counts.get(date) || 0;
    let status = "available";
    if (date < earliest) status = "too_soon";
    else if (blocked.has(date)) status = "blocked";
    else if (booked >= capacity) status = "full";
    else if (capacity - booked <= 2) status = "limited";
    dates.push({ date, status, remaining: Math.max(capacity - booked, 0) });
  }
  return { earliest, dates };
}

async function assertDateAvailable(settings, date, leadHours) {
  if (!isDateString(date)) throw new HttpError(400, "Please choose a delivery date");
  const earliest = earliestDate(leadHours);
  if (date < earliest) {
    throw new HttpError(400, `The earliest date for this order is ${prettyDate(earliest)} (it needs ${Math.ceil(leadHours / 24)} day${leadHours > 24 ? "s" : ""} to make)`);
  }
  if (date > addDays(pkDate(), settings.ordering.bookingWindowDays || 60)) {
    throw new HttpError(400, "That date is too far ahead to book online. Message us on WhatsApp for it.");
  }
  if ((settings.ordering.blockedDates || []).includes(date)) throw new HttpError(409, `We're not taking orders for ${prettyDate(date)}. Please pick another date.`);
  const counts = await bookingsByDate(date, date);
  if ((counts.get(date) || 0) >= settings.ordering.dailyCapacity) {
    throw new HttpError(409, `${prettyDate(date)} is fully booked. Please pick another date.`);
  }
}

// ---------- Order totals ----------

async function resolveCoupon(settings, code, { subtotal, phone, email }) {
  if (!code) return { discount: 0 };
  const key = String(code).trim().toUpperCase();
  const coupon = settings.coupons.find((c) => c.code === key && c.active);
  if (!coupon) return { discount: 0, couponError: "That promo code isn't valid" };
  if (subtotal < coupon.minSubtotal) return { discount: 0, couponError: `${key} needs a subtotal of ${rs(coupon.minSubtotal)} or more` };
  if (coupon.firstOrderOnly && (phone || email)) {
    const used = await Order.exists({
      status: { $ne: "Cancelled" },
      $or: [phone ? { "customer.phone": phone } : null, email ? { "customer.email": email } : null].filter(Boolean),
    });
    if (used) return { discount: 0, couponError: `${key} is for first orders only` };
  }
  const discount = coupon.type === "percent" ? Math.round((subtotal * coupon.value) / 100) : Math.min(coupon.value, subtotal);
  return { discount, couponCode: key };
}

// Totals, payment rules and the earliest date for a set of priced lines.
async function quote(settings, priced, { method = "delivery", zone, slotId, couponCode, paymentMethod, phone, email } = {}) {
  const itemsTotal = priced.reduce((s, l) => s + l.lineTotal, 0);
  const leadHours = Math.max(24, ...priced.map((l) => l.leadHours || 0));

  let deliveryFee = 0;
  let zoneError;
  if (method === "delivery" && zone) {
    const found = settings.delivery.zones.find((z) => z.name === zone && z.active !== false);
    if (found) deliveryFee = found.fee;
    else zoneError = "We don't have that delivery area listed";
  }
  if (settings.delivery.freeAbove && itemsTotal >= settings.delivery.freeAbove) deliveryFee = 0;

  const slot = settings.delivery.slots.find((s) => s.id === slotId && s.active !== false);
  const slotFee = method === "delivery" && slot ? slot.fee : 0;

  const coupon = await resolveCoupon(settings, couponCode, { subtotal: itemsTotal, phone, email });
  const total = Math.max(itemsTotal + deliveryFee + slotFee - coupon.discount, 0);

  const needsAdvance = priced.some((l) => l.requiresAdvance) || total > settings.ordering.codLimit;
  const advanceAmount = Math.round((total * settings.ordering.advancePercent) / 100);
  let advanceDue = 0;
  if (paymentMethod && paymentMethod !== "cod") advanceDue = needsAdvance ? advanceAmount : total;

  return {
    itemsTotal,
    deliveryFee,
    slotFee,
    discount: coupon.discount,
    couponCode: coupon.couponCode || null,
    couponError: coupon.couponError || null,
    zoneError,
    total,
    requiresAdvance: needsAdvance,
    advancePercent: settings.ordering.advancePercent,
    advanceAmount,
    advanceDue,
    codAllowed: !needsAdvance,
    leadHours,
    earliestDate: earliestDate(leadHours),
    freeDeliveryRemaining: settings.delivery.freeAbove ? Math.max(settings.delivery.freeAbove - itemsTotal, 0) : null,
  };
}

module.exports = {
  priceCustomCake,
  priceLines,
  priceProductLine,
  resolveAddons,
  availability,
  assertDateAvailable,
  quote,
  servesFor,
  STYLE_IMAGES,
};
