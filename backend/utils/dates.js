// Delivery dates are plain "YYYY-MM-DD" strings in Pakistan time, so a date
// never shifts with the server's timezone.
const TZ = "Asia/Karachi";

const pkDate = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

const isDateString = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

const addDays = (dateString, days) => {
  const d = new Date(`${dateString}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

// The earliest delivery date for a lead time in hours. Orders are baked the
// day before delivery, so 24 hours means "tomorrow" and 72 means "in 3 days".
const earliestDate = (leadHours, now = new Date()) => addDays(pkDate(now), Math.max(1, Math.ceil(leadHours / 24)));

const prettyDate = (dateString) =>
  new Date(`${dateString}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

module.exports = { pkDate, isDateString, addDays, earliestDate, prettyDate, TZ };
