// /sitemap.xml: every public page and every cake on the menu, with its photos
// and (where Khansa has one) its video, built from the live database.
const { siteUrl, absolute, escapeHtml, activeProducts, videos } = require("./_lib/site");

const PAGES = [
  ["/", "daily", "1.0"],
  ["/menu", "daily", "0.9"],
  ["/custom-cake", "monthly", "0.9"],
  ["/gallery", "weekly", "0.7"],
  ["/classes", "monthly", "0.6"],
  ["/about", "monthly", "0.5"],
  ["/contact", "monthly", "0.5"],
  ["/faq", "monthly", "0.5"],
  ["/policies", "monthly", "0.4"],
];
const CATEGORIES = ["signature", "bento", "theme", "celebration", "cupcakes", "brownies", "desserts", "gifts"];

module.exports = async (req, res) => {
  const site = siteUrl(req);
  const today = new Date().toISOString().slice(0, 10);
  const clips = videos();
  let products = [];
  try {
    products = await activeProducts();
  } catch (error) {
    console.error("[sitemap] products unavailable:", error.message);
  }

  const url = (loc, { lastmod = today, changefreq, priority, extra = "" } = {}) =>
    `  <url>\n    <loc>${escapeHtml(loc)}</loc>\n    <lastmod>${lastmod}</lastmod>${changefreq ? `\n    <changefreq>${changefreq}</changefreq>` : ""}${priority ? `\n    <priority>${priority}</priority>` : ""}${extra}\n  </url>`;

  const entries = [
    ...PAGES.map(([p, changefreq, priority]) => url(`${site}${p}`, { changefreq, priority })),
    ...CATEGORIES.map((c) => url(`${site}/menu?category=${c}`, { changefreq: "weekly", priority: "0.7" })),
    ...products.map((p) => {
      const images = (p.images || [])
        .slice(0, 5)
        .map((img) => `\n    <image:image>\n      <image:loc>${escapeHtml(absolute(site, img.url))}</image:loc>\n      <image:title>${escapeHtml(p.name)}</image:title>\n    </image:image>`)
        .join("");
      const clip = clips.find((v) => v.slug === p.slug);
      const video = clip
        ? `\n    <video:video>\n      <video:thumbnail_loc>${site}/videos/${clip.name}.webp</video:thumbnail_loc>\n      <video:title>${escapeHtml(`${p.name} by Cake By Khansa`)}</video:title>\n      <video:description>${escapeHtml(p.tagline || p.name)}</video:description>\n      <video:content_loc>${site}/videos/${clip.name}.mp4</video:content_loc>\n      <video:duration>${clip.seconds}</video:duration>\n      <video:family_friendly>yes</video:family_friendly>\n    </video:video>`
        : "";
      return url(`${site}/cakes/${p.slug}`, { lastmod: new Date(p.updatedAt || Date.now()).toISOString().slice(0, 10), changefreq: "weekly", priority: "0.8", extra: images + video });
    }),
  ];

  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  res.status(200).send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">\n${entries.join("\n")}\n</urlset>\n`
  );
};
