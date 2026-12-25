// /robots.txt with an absolute sitemap URL (relative ones are ignored by crawlers).
const { siteUrl } = require("./_lib/site");

module.exports = (req, res) => {
  const site = siteUrl(req);
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=86400");
  res.status(200).send(
    [
      "User-agent: *",
      "Allow: /",
      "Disallow: /admin",
      "Disallow: /checkout",
      "Disallow: /account",
      "Disallow: /orders/",
      "Disallow: /login",
      "Disallow: /register",
      "Disallow: /api/",
      "",
      `Sitemap: ${site}/sitemap.xml`,
      "",
    ].join("\n")
  );
};
