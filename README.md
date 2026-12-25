<div align="center">

# Cake By Khansa

**A custom-cake studio storefront for a Karachi home bakery: menu, cake builder, checkout with advance payments, an AI ordering assistant and a full admin panel.**

React 18 · Vite · Tailwind CSS · Framer Motion · Express · MongoDB · Groq / Gemini

</div>

## What's inside

| Area | Highlights |
| --- | --- |
| **Storefront** | Editorial home page, 47-item menu (signature, bento, theme, celebration, cupcakes, brownies, dessert tubs, gift boxes), filters by category and occasion, search, favourites, reviews, gallery of 98 photos and 16 videos with lightbox, cake videos on their product pages, our story, baking classes, contact / corporate enquiries, FAQ and policies |
| **Product page** | Sizes in pounds with servings, flavour tiers (classic / special / premium per-lb surcharges), eggless option, message on cake with *Suggest a message* (AI), edible-photo upload, add-ons (candles, toppers, cards, rose bouquet, gajra, balloons), live price, earliest delivery date, "Order on WhatsApp" |
| **Cake builder** | Six guided steps (occasion, style, size from guest count, shape, flavour, colours, finish, topper, figures, theme, reference photos, messages, add-ons) with a live illustrated preview and a server-priced quote with breakdown; draft is saved on the device |
| **Checkout** | Guest or account checkout, delivery by Karachi area (fees per zone) or free pickup, live availability calendar with daily capacity and blocked days, time slots incl. midnight surprise, gift recipient & note, promo codes, COD for small menu orders and a 50% advance (JazzCash / Easypaisa / bank) for custom and large orders |
| **After ordering** | Order page with status timeline, payment-proof upload (screenshot or TID), finished-cake photos from Khansa, WhatsApp shortcut, cancellation before baking, review after delivery; tracking by order number + phone |
| **Cherry (AI assistant)** | Streams replies in English, Urdu or Roman Urdu; searches the menu, explains flavours and policies, suggests sizes, prices custom cakes, checks open dates, fills the box and places orders behind a server-enforced confirmation step; works for guests and signed-in customers. Without an AI key it shows quick links instead |
| **Admin panel** (`/admin`) | Dashboard (revenue, 30-day chart, today's bakes, 7-day capacity, top items, alerts), orders with status workflow, payment verification, price adjustment, finished-photo upload, WhatsApp message templates and printable kitchen tickets, kitchen calendar (open / close days), menu editor with image upload and *Write with AI*, settings for every store rule (contact, capacity, zones, slots, payment accounts, flavours, cake styles, add-ons, coupons, classes, policies), customers, reviews moderation, enquiries inbox |

Pricing follows 2026 Karachi home-baker rates (classic cream cakes about Rs 1,600/lb, fondant theme Rs 2,600/lb with a 3 lb minimum, premium flavours +Rs 300–450/lb). Every number lives in **Admin → Settings** or on each menu item.

## Quick start

Prerequisites: **Node.js 20+** and **Python 3** with Pillow and ffmpeg (only to rebuild the photo assets).

```bash
npm run install:all
cp backend/.env.example backend/.env       # optional in development
npm run dev:api                            # API  → http://localhost:9000
npm run dev:web                            # site → http://localhost:5173
```

With no `MONGODB_URI`, the API starts a local MongoDB that keeps its data in `backend/.data/` and fills it with the menu, settings, an admin account and sample data on first run.

**Admin sign-in (development):** `admin@cakebykhansa.pk` / `khansa123`. Change it after signing in, or set `ADMIN_EMAIL` / `ADMIN_PASSWORD` before the first seed.

**Cherry** needs a free key: put `GROQ_API_KEY` (console.groq.com) and/or `GEMINI_API_KEY` (aistudio.google.com) in `backend/.env` and restart the API.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev:api` / `npm run dev:web` | API with nodemon / storefront with Vite |
| `npm run build` | Production build of the storefront |
| `npm run lint` | ESLint on the storefront |
| `npm test` | API + assistant tests (in-memory MongoDB and a mock LLM) |
| `npm run seed` | Add the menu, settings, admin and sample data (never deletes real data) |
| `npm run seed -- --remove-samples` | Delete the sample orders and reviews |
| `npm run assets -- "<WhatsApp export folder>"` | Rebuild product photos, gallery, videos and icons from Khansa's raw exports (`-- --videos-only` for just the videos) |

## Photos

Every menu and gallery photo and every video is one of Khansa's own cakes (23 clips chosen from 70; those with TikTok watermarks, "ORDER NOW" overlays or captions were left out) (`npm run assets` rebuilds them from her WhatsApp exports). The home hero photo (`frontend/public/images/hero/hero-wide.webp` and its portrait crop) is an **AI-generated styled image** made in Khansa's look (pink lambeth piping, red bows, gold board), generated with Figma AI. It is used as atmosphere only: it isn't linked to a product or price, and the "Recently baked by Khansa" strip under it shows her real cakes. Swap it for a real photo whenever one is available.

## SEO

- **Search Console:** verified with `frontend/public/google421178e98d8e57ba.html`; submit `https://<domain>/sitemap.xml` there.
- **`/sitemap.xml`** (`api/sitemap.js`): every public page, each menu category and every cake, with its photos and video, built from the live database.
- **`/robots.txt`** (`api/robots.js`): keeps admin, checkout, account and order pages out, and points at the sitemap with an absolute URL.
- **Cake pages** (`api/cake.js`): `/cakes/:slug` is served with that cake's title, description, canonical URL, a 1200x630 JPEG share image and Product + Breadcrumb structured data in the HTML, so WhatsApp and Facebook previews show the right cake. The React app then takes over.
- **In the app** (`useSeo`): per-page title, description, canonical URL, Open Graph and X tags, and structured data (Bakery on the home page, Product on cake pages, FAQPage on the FAQ). Checkout, account, admin and order pages are `noindex`.
- **Domain:** absolute URLs come from `SITE_URL` (set on Vercel). After adding a custom domain, update `SITE_URL` and redeploy.
- Placeholder contact details are kept out of structured data until Khansa's real phone number is saved in Admin → Settings.

## Before going live

1. **Real business details** in Admin → Settings: WhatsApp and phone (placeholders are `0300 0000000`), email, Instagram, pickup area, JazzCash / Easypaisa / bank accounts, delivery zones and fees. The site assumes Karachi, Gulshan-e-Iqbal; change it there if needed.
2. `npm run seed -- --remove-samples` to delete the demo orders and the sample testimonials (they are marked `sample` and must not be shown as real reviews).
3. Change the admin password and set a long `JWT_SECRET`.
4. Set `MONGODB_URI` (MongoDB Atlas), `CLIENT_URL`, `SITE_URL`, an AI key, and optionally Cloudinary (image uploads) and Gmail (order emails).
5. Deploy `backend/` as a Node service and `frontend/` as a static Vite site with `VITE_BACKEND_URL` pointing at the API.

## Architecture

```
frontend/  React SPA (Vite, Tailwind, Redux Toolkit, Framer Motion)
  src/pages        storefront pages          src/admin        admin panel
  src/components   layout, ui, product, builder, checkout, agent (Cherry)
  src/store        config, auth, cart and assistant state
backend/   Express API (Mongoose)
  services/        pricing, cart, orders, settings, products (shared by REST and Cherry)
  agent/           provider client (Groq/Gemini/any OpenAI-compatible), tools, prompt, agent loop
  routes/          store, products, cart, checkout, orders, users, uploads, ai, agent, admin
  config/          defaults (store settings) and database
  data/            starting menu        tests/   end-to-end tests
scripts/   asset pipeline for Khansa's photos and videos
```

- **The server decides prices.** Cart lines store choices only; `pricingService` recomputes every price, surcharge, delivery fee, coupon and advance from the live menu and settings.
- **Capacity-aware dates.** Lead time comes from the slowest item in the box; dates are refused if too soon, blocked or fully booked.
- **Safe assistant.** Tools act as the requesting customer (JWT or guest id); an order is placed only after the customer confirms in a later message or clicks Confirm, and never if the box changed after the summary.
- **Private orders.** Orders open only for their account, the guest device that placed them, an admin, or someone with the order number and phone number.

## Author

**Syed Ibrahim Ali** · Full-Stack & AI Engineer
