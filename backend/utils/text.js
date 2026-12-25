const normalizeEmail = (email) => String(email || "").trim().toLowerCase();
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ""));

// Pakistani mobile numbers in any common format: 03xx-xxxxxxx, +92 3xx..., 923xx...
function normalizePhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (/^03\d{9}$/.test(digits)) return `92${digits.slice(1)}`;
  if (/^923\d{9}$/.test(digits)) return digits;
  if (/^3\d{9}$/.test(digits)) return `92${digits}`;
  return digits.length >= 10 && digits.length <= 15 ? digits : "";
}

const formatPhone = (phone) => {
  const n = normalizePhone(phone);
  return /^923\d{9}$/.test(n) ? `0${n.slice(2, 5)} ${n.slice(5)}` : phone;
};

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const slugify = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

const rs = (n) => `Rs. ${Math.round(Number(n) || 0).toLocaleString("en-US")}`;

const clean = (value, max = 500) => String(value ?? "").trim().slice(0, max);

module.exports = { normalizeEmail, isValidEmail, normalizePhone, formatPhone, escapeRegex, slugify, rs, clean };
