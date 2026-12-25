export const rs = (n) => `Rs. ${Math.round(Number(n) || 0).toLocaleString("en-US")}`;

// "2026-12-28" -> "Mon, 28 Dec"
export const prettyDate = (s, opts = { weekday: "short", day: "numeric", month: "short" }) =>
  s ? new Date(`${s}T00:00:00Z`).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" }) : "";

export const longDate = (s) => prettyDate(s, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export const timeAgo = (date) => {
  const s = Math.round((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

export const formatPhone = (n) => {
  const d = String(n || "").replace(/\D/g, "");
  return /^923\d{9}$/.test(d) ? `0${d.slice(2, 5)} ${d.slice(5)}` : n;
};

export const CATEGORY_LABELS = {
  signature: "Signature Cakes",
  bento: "Bento Cakes",
  theme: "Theme Cakes",
  celebration: "Celebrations",
  cupcakes: "Cupcakes",
  brownies: "Brownies",
  desserts: "Dessert Tubs",
  gifts: "Gift Boxes",
};

export const PAYMENT_LABELS = { cod: "Cash on Delivery", jazzcash: "JazzCash", easypaisa: "Easypaisa", bank: "Bank transfer" };

export const PAYMENT_STATUS_LABELS = {
  unpaid: "Unpaid",
  proof_submitted: "Proof received",
  advance_paid: "Advance paid",
  paid: "Paid",
  refunded: "Refunded",
};

export const ORDER_STEPS = ["Received", "Confirmed", "Baking", "Ready", "Out for delivery", "Delivered"];

export const cls = (...parts) => parts.filter(Boolean).join(" ");
