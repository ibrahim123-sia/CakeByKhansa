// Shared helpers for the SEO functions (sitemap, robots, cake page previews).
// Files under api/_lib are not routes.
const fs = require("fs");
const path = require("path");

const FALLBACK_SITE = "https://cake-by-khansa.vercel.app";

// The public origin: SITE_URL when set (custom domain), else the request host.
function siteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  const host = req?.headers?.["x-forwarded-host"] || req?.headers?.host;
  return host ? `https://${host}` : FALLBACK_SITE;
}

const absolute = (site, url) => (!url ? `${site}/og-image.jpg` : /^https?:\/\//.test(url) ? url : `${site}${url.startsWith("/") ? "" : "/"}${url}`);

// Link previews want a 1200x630 JPEG: menu photos have one prepared under
// /images/og, Cloudinary uploads are converted on the fly.
function shareImage(site, url) {
  const local = /^\/images\/cakes\/([a-z0-9-]+)\.webp$/.exec(url || "");
  if (local) return `${site}/images/og/${local[1]}.jpg`;
  if (/res\.cloudinary\.com\/.+\/upload\//.test(url || "")) return url.replace("/upload/", "/upload/c_fill,w_1200,h_630,f_jpg,q_auto/");
  return absolute(site, url);
}

const escapeHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// JSON inside <script> must not be able to close the tag.
const jsonLd = (data) => JSON.stringify(data).replace(/</g, "\\u003c");

async function activeProducts(select = "slug name tagline description images variants rating numReviews updatedAt category isActive") {
  const connectDB = require("../../backend/config/db");
  const Product = require("../../backend/models/Product");
  await connectDB();
  return Product.find({ isActive: true }).select(select).lean();
}

function videos() {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), "frontend", "src", "data", "videos.json"), "utf8"));
  } catch {
    return [];
  }
}

// The built storefront page, so a preview response is the real app with richer tags.
let template = null;
async function pageTemplate(site) {
  if (template) return template;
  try {
    template = fs.readFileSync(path.join(process.cwd(), "frontend", "dist", "index.html"), "utf8");
  } catch {
    const res = await fetch(`${site}/index.html`);
    template = await res.text();
  }
  return template;
}

module.exports = { siteUrl, absolute, shareImage, escapeHtml, jsonLd, activeProducts, videos, pageTemplate };
