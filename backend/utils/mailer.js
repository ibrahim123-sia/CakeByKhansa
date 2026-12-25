// Optional email notifications. With EMAIL_USER / EMAIL_PASS set (a Gmail
// address and app password) customers get an order confirmation and Khansa
// gets a new-order alert; without them, emails are skipped quietly.
const nodemailer = require("nodemailer");
const { rs } = require("./text");
const { prettyDate } = require("./dates");

let transporter;
function getTransporter() {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return null;
  transporter ||= nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || "gmail",
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });
  return transporter;
}

const escape = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function orderHtml(order, intro) {
  const rows = order.items
    .map((i) => `<tr><td style="padding:8px 0;border-bottom:1px solid #f1e4dc"><strong>${escape(i.quantity)} × ${escape(i.name)}</strong><br><span style="color:#8a7469;font-size:13px">${i.details.map(escape).join(" · ")}</span></td><td style="padding:8px 0;border-bottom:1px solid #f1e4dc;text-align:right;white-space:nowrap">${rs(i.lineTotal)}</td></tr>`)
    .join("");
  const f = order.fulfilment;
  const site = process.env.SITE_URL || "http://localhost:5173";
  return `<div style="font-family:Georgia,serif;max-width:560px;margin:auto;color:#3b2a25;background:#fbf6f0;padding:32px;border-radius:16px">
  <p style="font-size:13px;letter-spacing:4px;color:#b4506a;margin:0">CAKE BY KHANSA</p>
  <h1 style="font-weight:normal;font-size:26px;margin:8px 0 16px">${escape(intro)}</h1>
  <p>Order <strong>${escape(order.orderNumber)}</strong> · ${f.method === "pickup" ? "Pickup" : "Delivery"} on <strong>${prettyDate(f.date)}</strong>, ${escape(f.slot?.label)}</p>
  <table style="width:100%;border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">${rows}
  <tr><td style="padding-top:12px">Total</td><td style="padding-top:12px;text-align:right"><strong>${rs(order.pricing.total)}</strong></td></tr></table>
  ${order.pricing.advanceDue ? `<p style="background:#f6e3e3;padding:12px;border-radius:10px;font-family:Arial,sans-serif;font-size:14px">Please send <strong>${rs(order.pricing.advanceDue)}</strong> to confirm your date, then upload the screenshot on your order page.</p>` : ""}
  <p style="font-family:Arial,sans-serif;font-size:14px"><a style="color:#b4506a" href="${site}/track?order=${encodeURIComponent(order.orderNumber)}">Track your order</a></p></div>`;
}

async function send(to, subject, html) {
  const t = getTransporter();
  if (!t || !to) return false;
  await t.sendMail({ from: `"Cake By Khansa" <${process.env.EMAIL_USER}>`, to, subject, html });
  return true;
}

const sendOrderConfirmation = (order) => send(order.customer.email, `Your Cake By Khansa order ${order.orderNumber}`, orderHtml(order, `Thank you, ${order.customer.name.split(" ")[0]}! We've received your order.`));

const sendNewOrderAlert = (order) => send(process.env.ADMIN_ALERT_EMAIL || process.env.EMAIL_USER, `New order ${order.orderNumber} for ${prettyDate(order.fulfilment.date)}`, orderHtml(order, `New order from ${order.customer.name}`));

const sendStatusUpdate = (order) => send(order.customer.email, `Your order ${order.orderNumber} is ${order.status.toLowerCase()}`, orderHtml(order, `Your order is ${order.status.toLowerCase()}`));

module.exports = { sendOrderConfirmation, sendNewOrderAlert, sendStatusUpdate };
