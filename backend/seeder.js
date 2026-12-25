// Fills the database with the starting menu, store settings and an admin.
//
//   npm run seed                    menu + settings + admin, plus sample reviews and orders
//   npm run seed -- --no-samples    without the sample reviews and orders
//   npm run seed -- --remove-samples   delete only the sample reviews and orders (do this before launch)
//   npm run seed -- --reset-menu    replace the whole menu with the starting one
//
// Real customers, orders and reviews are never touched.

const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const mongoose = require("mongoose");

const Product = require("./models/Product");
const User = require("./models/User");
const Order = require("./models/Order");
const Settings = require("./models/Settings");
const { Review } = require("./models/misc");
const defaults = require("./config/defaults");
const products = require("./data/products");
const { pkDate, addDays } = require("./utils/dates");
const { invalidate } = require("./services/settingsService");

const SAMPLE_REVIEWS = [
  ["Ayesha", "Birthday", 5, "Ordered the vintage bow cake for my sister's birthday and it looked exactly like the reference, even better in person. The chocolate fudge flavour was so moist. Everyone asked where it was from!"],
  ["Hira", "1st Birthday", 5, "The unicorn cake for my daughter's first birthday was a dream. Khansa kept me updated on WhatsApp and sent a photo before delivery. MashaAllah, beautiful work."],
  ["Fatima", "Mother's Day", 5, "Rosette cake + gajra for Ammi. Packing was so neat and the cake tasted fresh and light, not too sweet. Will order again InshaAllah."],
  ["Usman", "Anniversary", 5, "Ordered the Be Mine bento as a surprise for my wife. Small but so pretty, and delivered right on time in the evening slot."],
  ["Mariam", "Nikkah", 5, "Qubool Hai cake for my nikkah was perfect. The Urdu script was so neat. Thank you for making our day sweeter."],
  ["Sana", "Eid", 5, "The Eid cupcakes and brownie boxes were a hit with the whole khandan. Brownies are seriously the fudgiest in Karachi."],
  ["Bilal", "Birthday", 4, "Racer theme cake for my son. Detailing on the cars was amazing and he loved it. Delivery was a bit late but Khansa informed us in advance."],
  ["Zainab", "Bride to Be", 5, "The gold bride-to-be cake was the highlight of my sister's dholki. Pictures came out stunning!"],
];

const STATUS_FLOW = ["Received", "Confirmed", "Baking", "Ready", "Out for delivery", "Delivered"];
const NAMES = ["Ayesha Khan", "Hira Ahmed", "Fatima Raza", "Usman Ali", "Mariam Siddiqui", "Sana Tariq", "Bilal Hussain", "Zainab Shah", "Areeba Malik", "Hamza Qureshi", "Noor Fatima", "Saad Iqbal", "Rabia Noor", "Danish Akhtar"];

async function seedSamples(menu) {
  if (await Order.exists({ sample: true })) return;
  const today = pkDate();
  const settings = defaults;
  const pick = (arr, i) => arr[i % arr.length];
  for (let i = 0; i < 28; i++) {
    const product = pick(menu, i * 7 + 3);
    const variant = product.variants[i % product.variants.length];
    const dayOffset = i < 18 ? -(i + 1) : i - 17; // past orders delivered, upcoming ones in progress
    const date = addDays(today, dayOffset);
    const zone = pick(settings.delivery.zones, i);
    const slot = pick(settings.delivery.slots.slice(0, 3), i);
    const pickup = i % 6 === 0;
    const deliveryFee = pickup ? 0 : zone.fee;
    const total = variant.price + deliveryFee;
    const status = dayOffset < 0 ? (i === 5 ? "Cancelled" : "Delivered") : pick(["Received", "Confirmed", "Baking", "Confirmed"], i);
    const online = product.requiresAdvance || i % 3 === 0;
    const advance = online ? Math.round(total / 2) : 0;
    const history = STATUS_FLOW.slice(0, Math.max(STATUS_FLOW.indexOf(status), 0) + 1).map((s) => ({ status: s }));
    if (status === "Cancelled") history.push({ status: "Cancelled", note: "Customer changed plans" });
    const order = await Order.create({
      customer: { name: pick(NAMES, i), phone: `9230${String(10000000 + i * 7919).slice(0, 8)}`, email: undefined },
      items: [
        {
          kind: "product",
          productId: product._id,
          slug: product.slug,
          name: product.name,
          image: product.images[0].url,
          variantLabel: variant.label,
          weightLb: variant.weightLb,
          flavour: product.fixedFlavour || pick(settings.flavours, i).name,
          details: [variant.label, product.fixedFlavour || pick(settings.flavours, i).name],
          unitPrice: variant.price,
          quantity: 1,
          lineTotal: variant.price,
        },
      ],
      fulfilment: pickup
        ? { method: "pickup", date, slot: { id: slot.id, label: slot.label } }
        : { method: "delivery", date, slot: { id: slot.id, label: slot.label }, zone: zone.name, address: `House ${12 + i}, Block ${(i % 9) + 1}, ${zone.name}` },
      pricing: { itemsTotal: variant.price, deliveryFee, slotFee: 0, discount: 0, total, advanceDue: advance },
      payment: {
        method: online ? pick(["jazzcash", "easypaisa", "bank"], i) : "cod",
        status: status === "Delivered" ? "paid" : online ? (status === "Received" ? "proof_submitted" : "advance_paid") : "unpaid",
        amountPaid: status === "Delivered" ? total : online && status !== "Received" ? advance : 0,
      },
      requiresAdvance: Boolean(product.requiresAdvance),
      status,
      statusHistory: history,
      source: pick(["web", "web", "assistant", "whatsapp"], i),
      sample: true,
    });
    const created = new Date(`${addDays(date, -(2 + (i % 3)))}T${String(9 + (i % 10)).padStart(2, "0")}:15:00+05:00`);
    // Mongoose treats createdAt as immutable, so back-date through the driver.
    await Order.collection.updateOne({ _id: order._id }, { $set: { createdAt: created, updatedAt: created } });
    await Product.updateOne({ _id: product._id }, { $inc: { soldCount: 1 } });
  }
}

async function seed({ quiet = false, samples = true, resetMenu = false } = {}) {
  const log = (...a) => !quiet && console.log(...a);

  if (!(await Settings.exists({ key: "store" }))) {
    await Settings.create({ key: "store", ...defaults });
    log("✓ Store settings created");
  }
  invalidate();

  if (resetMenu) {
    await Product.deleteMany({});
    log("✓ Old menu removed");
  }
  let added = 0;
  for (const p of products) {
    const res = await Product.updateOne({ slug: p.slug }, { $setOnInsert: p }, { upsert: true });
    added += res.upsertedCount;
  }
  log(`✓ Menu: ${added} new item(s), ${products.length - added} already there`);

  const email = (process.env.ADMIN_EMAIL || "admin@cakebykhansa.pk").toLowerCase();
  if (!(await User.exists({ email }))) {
    const password = process.env.ADMIN_PASSWORD || "khansa123";
    await User.create({ name: process.env.ADMIN_NAME || "Khansa", email, password, role: "admin" });
    log(`✓ Admin account: ${email} / ${process.env.ADMIN_PASSWORD ? "(ADMIN_PASSWORD)" : password}  ← change this password after signing in`);
  }

  if (samples) {
    const menu = await Product.find({ isActive: true }).sort({ sortOrder: 1 });
    if (!(await Review.exists({ sample: true }))) {
      const bySlug = Object.fromEntries(menu.map((p) => [p.slug, p._id]));
      const targets = ["vintage-bow", "unicorn-dream-theme", "rosette-garden", "be-mine-bento", "qubool-hai-nikkah", "brownie-gift-box", "little-racer-theme", "bride-to-be-gold"];
      await Review.insertMany(
        SAMPLE_REVIEWS.map(([name, occasion, rating, comment], i) => ({ name, occasion, rating, comment, product: bySlug[targets[i]], approved: true, featured: true, verified: true, sample: true }))
      );
      const { refreshRating } = require("./services/productService");
      for (const slug of targets) await refreshRating(bySlug[slug]);
      log("✓ Sample reviews added (remove before launch: npm run seed -- --remove-samples)");
    }
    await seedSamples(menu);
    log("✓ Sample orders added for the admin dashboard");
  }
}

async function removeSamples() {
  const orders = await Order.deleteMany({ sample: true });
  const reviews = await Review.deleteMany({ sample: true });
  const { refreshRating } = require("./services/productService");
  for (const p of await Product.find({}, "_id")) await refreshRating(p._id);
  console.log(`✓ Removed ${orders.deletedCount} sample orders and ${reviews.deletedCount} sample reviews`);
}

if (require.main === module) {
  const args = process.argv.slice(2);
  (async () => {
    const connectDB = require("./config/db");
    await connectDB();
    if (args.includes("--remove-samples")) await removeSamples();
    else await seed({ samples: !args.includes("--no-samples"), resetMenu: args.includes("--reset-menu") });
    await require("./config/db").disconnectDB();
    process.exit(0);
  })().catch(async (error) => {
    console.error(error);
    await mongoose.disconnect();
    process.exit(1);
  });
}

module.exports = { seed, removeSamples };
