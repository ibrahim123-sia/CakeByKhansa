// /cakes/:slug served with the cake's own title, description, photo, price and
// structured data in the HTML. WhatsApp, Facebook and X read only this first
// HTML, so shared links show the right cake; the React app then takes over.
const { siteUrl, absolute, shareImage, escapeHtml, jsonLd, pageTemplate } = require("./_lib/site");

const CATEGORY = {
  signature: "Signature Cakes",
  bento: "Bento Cakes",
  theme: "Theme Cakes",
  celebration: "Celebrations",
  cupcakes: "Cupcakes",
  brownies: "Brownies",
  desserts: "Dessert Tubs",
  gifts: "Gift Boxes",
};

function withMeta(html, { title, description, url, image, extraHead }) {
  const tag = (attr, key, value) => `<meta ${attr}="${key}" content="${escapeHtml(value)}" />`;
  const head = [
    `<title>${escapeHtml(title)}</title>`,
    tag("name", "description", description),
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    tag("property", "og:type", "product"),
    tag("property", "og:site_name", "Cake By Khansa"),
    tag("property", "og:title", title),
    tag("property", "og:description", description),
    tag("property", "og:url", url),
    tag("property", "og:image", image),
    tag("property", "og:image:width", "1200"),
    tag("property", "og:image:height", "630"),
    tag("property", "og:image:alt", title),
    tag("name", "twitter:card", "summary_large_image"),
    tag("name", "twitter:title", title),
    tag("name", "twitter:description", description),
    tag("name", "twitter:image", image),
    extraHead,
  ].join("\n    ");
  return html
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(/\s*<meta (name|property)="(description|og:[^"]+|twitter:[^"]+)"[^>]*>/g, "")
    .replace(/\s*<link rel="canonical"[^>]*>/g, "")
    .replace("</head>", `    ${head}\n  </head>`);
}

module.exports = async (req, res) => {
  const site = siteUrl(req);
  const slug = String(req.query.slug || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  let html;
  try {
    html = await pageTemplate(site);
  } catch (error) {
    console.error("[cake] template unavailable:", error.message);
    res.status(302).setHeader("Location", "/").end();
    return;
  }

  try {
    const connectDB = require("../backend/config/db");
    const Product = require("../backend/models/Product");
    await connectDB();
    const p = await Product.findOne({ slug, isActive: true }).lean();
    if (p) {
      const url = `${site}/cakes/${p.slug}`;
      const prices = p.variants.map((v) => v.price);
      const low = Math.min(...prices);
      const image = shareImage(site, p.images?.[0]?.url);
      const title = `${p.name} · Cake By Khansa`;
      const description = `${p.tagline || p.name} From Rs. ${low.toLocaleString("en-US")}. Baked to order in Karachi, delivery or pickup.`.slice(0, 300);
      const product = {
        "@context": "https://schema.org",
        "@type": "Product",
        name: p.name,
        description: (p.description || p.tagline || "").slice(0, 500),
        image: (p.images || []).slice(0, 4).map((i) => absolute(site, i.url)),
        sku: p.slug,
        category: CATEGORY[p.category],
        brand: { "@type": "Brand", name: "Cake By Khansa" },
        offers: {
          "@type": "AggregateOffer",
          priceCurrency: "PKR",
          lowPrice: low,
          highPrice: Math.max(...prices),
          offerCount: prices.length,
          availability: "https://schema.org/InStock",
          url,
          seller: { "@type": "Bakery", name: "Cake By Khansa" },
        },
        ...(p.numReviews > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.numReviews, bestRating: 5 } } : {}),
      };
      const breadcrumbs = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${site}/` },
          { "@type": "ListItem", position: 2, name: "Menu", item: `${site}/menu` },
          { "@type": "ListItem", position: 3, name: CATEGORY[p.category], item: `${site}/menu?category=${p.category}` },
          { "@type": "ListItem", position: 4, name: p.name, item: url },
        ],
      };
      html = withMeta(html, {
        title,
        description,
        url,
        image,
        extraHead: [
          `<meta property="product:price:amount" content="${low}" />`,
          `<meta property="product:price:currency" content="PKR" />`,
          `<script type="application/ld+json" id="ld-product">${jsonLd(product)}</script>`,
          `<script type="application/ld+json" id="ld-breadcrumbs">${jsonLd(breadcrumbs)}</script>`,
        ].join("\n    "),
      });
    } else {
      res.status(404);
    }
  } catch (error) {
    console.error("[cake] product lookup failed:", error.message);
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=600, stale-while-revalidate=86400");
  res.send(html);
};
