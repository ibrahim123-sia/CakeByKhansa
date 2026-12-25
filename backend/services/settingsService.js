const Settings = require("../models/Settings");
const defaults = require("../config/defaults");
const HttpError = require("../utils/httpError");

const SECTIONS = Object.keys(defaults);
const CACHE_MS = 5000;
let cache = null;
let cachedAt = 0;

// The settings document, created from the defaults on first use. Sections
// missing from an older document fall back to their defaults.
async function getSettings({ fresh = false } = {}) {
  if (!fresh && cache && Date.now() - cachedAt < CACHE_MS) return cache;
  let doc = await Settings.findOne({ key: "store" }).lean();
  if (!doc) {
    doc = (await Settings.create({ key: "store", ...defaults })).toObject();
  }
  const merged = {};
  for (const section of SECTIONS) {
    const value = doc[section];
    const empty = value == null || (Array.isArray(value) ? value.length === 0 && defaults[section].length > 0 : typeof value === "object" && Object.keys(value).length === 0);
    merged[section] = empty ? defaults[section] : value;
  }
  merged.updatedAt = doc.updatedAt;
  cache = merged;
  cachedAt = Date.now();
  return merged;
}

const invalidate = () => {
  cache = null;
};

// ---------- Validation for admin edits ----------

const num = (v, { min = 0, max = 1e7 } = {}) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) throw new HttpError(400, `Invalid number: ${v}`);
  return Math.round(n);
};
const str = (v, max = 400) => String(v ?? "").trim().slice(0, max);
const id = (v, fallback) => (str(v, 60) || str(fallback, 60)).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, "");
const requireId = (list, label) => {
  const ids = list.map((x) => x.id);
  if (ids.some((x) => !x)) throw new HttpError(400, `Every ${label} needs a name`);
  if (new Set(ids).size !== ids.length) throw new HttpError(400, `Two ${label}s have the same name`);
  return list;
};

const sanitizers = {
  brand: (v) => ({
    name: str(v.name, 80) || defaults.brand.name,
    tagline: str(v.tagline, 200),
    city: str(v.city, 60),
    area: str(v.area, 80),
    phone: str(v.phone, 30),
    whatsapp: str(v.whatsapp, 20).replace(/\D/g, ""),
    email: str(v.email, 120),
    instagram: str(v.instagram, 60).replace(/^@/, ""),
    tiktok: str(v.tiktok, 60).replace(/^@/, ""),
    hours: str(v.hours, 120),
  }),
  announcement: (v) => ({ enabled: Boolean(v.enabled), text: str(v.text, 240) }),
  ordering: (v) => ({
    dailyCapacity: num(v.dailyCapacity, { min: 1, max: 200 }),
    blockedDates: (Array.isArray(v.blockedDates) ? v.blockedDates : []).map((d) => str(d, 10)).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)),
    bookingWindowDays: num(v.bookingWindowDays, { min: 7, max: 365 }),
    advancePercent: num(v.advancePercent, { min: 0, max: 100 }),
    codLimit: num(v.codLimit),
    egglessPerLb: num(v.egglessPerLb),
    figurinePrice: num(v.figurinePrice),
    shapeSurcharge: {
      round: num(v.shapeSurcharge?.round ?? 0),
      square: num(v.shapeSurcharge?.square ?? 0),
      heart: num(v.shapeSurcharge?.heart ?? 0),
    },
  }),
  delivery: (v) => ({
    pickup: { enabled: Boolean(v.pickup?.enabled), label: str(v.pickup?.label, 120), note: str(v.pickup?.note, 300) },
    freeAbove: num(v.freeAbove ?? 0),
    otherAreasNote: str(v.otherAreasNote, 300),
    zones: (v.zones || []).map((z) => ({ name: str(z.name, 80), fee: num(z.fee), active: z.active !== false })).filter((z) => z.name),
    slots: requireId(
      (v.slots || []).map((s) => ({ id: id(s.id, s.label), label: str(s.label, 80), fee: num(s.fee ?? 0), active: s.active !== false })),
      "slot"
    ),
  }),
  payment: (v) => ({
    methods: ["cod", "jazzcash", "easypaisa", "bank"].map((m) => {
      const found = (v.methods || []).find((x) => x.id === m) || defaults.payment.methods.find((x) => x.id === m);
      return { id: m, label: str(found.label, 60), active: found.active !== false };
    }),
    accounts: {
      jazzcash: { title: str(v.accounts?.jazzcash?.title, 80), number: str(v.accounts?.jazzcash?.number, 30) },
      easypaisa: { title: str(v.accounts?.easypaisa?.title, 80), number: str(v.accounts?.easypaisa?.number, 30) },
      bank: {
        bankName: str(v.accounts?.bank?.bankName, 80),
        title: str(v.accounts?.bank?.title, 80),
        account: str(v.accounts?.bank?.account, 40),
        iban: str(v.accounts?.bank?.iban, 40),
      },
    },
  }),
  flavours: (v) =>
    requireId(
      (v || []).map((f) => ({
        id: id(f.id, f.name),
        name: str(f.name, 60),
        tier: ["classic", "special", "premium"].includes(f.tier) ? f.tier : "classic",
        surchargePerLb: num(f.surchargePerLb ?? 0),
        notes: str(f.notes, 200),
        available: f.available !== false,
        seasonal: Boolean(f.seasonal),
      })),
      "flavour"
    ),
  styles: (v) =>
    requireId(
      (v || []).map((s) => ({
        id: id(s.id, s.name),
        name: str(s.name, 60),
        pricePerLb: num(s.pricePerLb),
        minLb: num(s.minLb, { min: 1, max: 50 }),
        leadHours: num(s.leadHours, { min: 0, max: 24 * 30 }),
        extra: num(s.extra ?? 0),
        description: str(s.description, 300),
      })),
      "style"
    ),
  occasions: (v) => requireId((v || []).map((o) => ({ id: id(o.id, o.name), name: str(o.name, 60) })), "occasion"),
  addons: (v) =>
    requireId(
      (v || []).map((a) => ({
        id: id(a.id, a.name),
        name: str(a.name, 80),
        price: num(a.price),
        category: ["candles", "toppers", "gifts", "extras"].includes(a.category) ? a.category : "extras",
        image: str(a.image, 300) || undefined,
        active: a.active !== false,
      })),
      "add-on"
    ),
  coupons: (v) =>
    (v || [])
      .map((c) => ({
        code: str(c.code, 30).toUpperCase().replace(/\s+/g, ""),
        type: c.type === "percent" ? "percent" : "flat",
        value: num(c.value, { min: 0, max: c.type === "percent" ? 90 : 1e6 }),
        minSubtotal: num(c.minSubtotal ?? 0),
        firstOrderOnly: Boolean(c.firstOrderOnly),
        active: c.active !== false,
        description: str(c.description, 160),
      }))
      .filter((c) => c.code),
  classes: (v) => ({
    enabled: Boolean(v.enabled),
    intro: str(v.intro, 400),
    list: (v.list || []).map((c) => ({
      title: str(c.title, 80),
      level: str(c.level, 60),
      duration: str(c.duration, 60),
      price: num(c.price ?? 0),
      description: str(c.description, 400),
    })).filter((c) => c.title),
  }),
  policies: (v) => Object.fromEntries(Object.keys(defaults.policies).map((k) => [k, str(v[k], 2000) || defaults.policies[k]])),
  servingGuide: (v) => (v || []).map((r) => ({ weight: str(r.weight, 20), serves: str(r.serves, 20), size: str(r.size, 60) })).filter((r) => r.weight),
};

async function updateSection(section, value) {
  if (!sanitizers[section]) throw new HttpError(400, `Unknown settings section: ${section}`);
  if (value == null || typeof value !== "object") throw new HttpError(400, "Invalid settings value");
  const clean = sanitizers[section](value);
  await getSettings({ fresh: true }); // make sure the document exists
  await Settings.updateOne({ key: "store" }, { $set: { [section]: clean } });
  invalidate();
  return getSettings({ fresh: true });
}

// What the storefront may see: everything except coupon details.
function publicSettings(s) {
  const { coupons, ...rest } = s;
  return {
    ...rest,
    flavours: s.flavours,
    addons: s.addons.filter((a) => a.active !== false),
    delivery: { ...s.delivery, zones: s.delivery.zones.filter((z) => z.active !== false), slots: s.delivery.slots.filter((x) => x.active !== false) },
    payment: { ...s.payment, methods: s.payment.methods.filter((m) => m.active !== false) },
    promotions: coupons.filter((c) => c.active).map((c) => ({ code: c.code, description: c.description })),
  };
}

module.exports = { getSettings, updateSection, publicSettings, invalidate, SECTIONS };
