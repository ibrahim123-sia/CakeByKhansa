// End-to-end API tests: the real Express app against an in-memory MongoDB and
// a mock OpenAI-compatible LLM that streams scripted tool calls.
//   npm test
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("http");
const { MongoMemoryServer } = require("mongodb-memory-server");

const scripts = []; // queued mock LLM responses
let llmCalls = 0;

function startMockLlm() {
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      llmCalls += 1;
      const next = scripts.shift() || { text: "Okay!" };
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      const send = (delta, finish = null) => res.write(`data: ${JSON.stringify({ choices: [{ delta, finish_reason: finish }] })}\n\n`);
      if (next.tool) {
        send({ tool_calls: [{ index: 0, id: `call_${llmCalls}`, function: { name: next.tool, arguments: JSON.stringify(next.args || {}) } }] }, "tool_calls");
      } else {
        for (const word of next.text.split(" ")) send({ content: `${word} ` });
        send({}, "stop");
      }
      res.end("data: [DONE]\n\n");
    });
  });
  return new Promise((resolve) => server.listen(0, () => resolve(server)));
}

let mongo;
let llm;
let api;
let base;
const GUEST = "guest_testsuite0001";

async function call(method, path, body, token) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data };
}

// Reads an SSE chat response into { events, reply }.
async function chat(message, sessionId) {
  const res = await fetch(`${base}/agent/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, sessionId, guestId: GUEST }) });
  const text = await res.text();
  const events = text
    .split("\n\n")
    .filter(Boolean)
    .map((block) => ({ event: block.match(/^event: (.*)$/m)?.[1], data: JSON.parse(block.match(/^data: (.*)$/m)?.[1] || "null") }));
  return { events, session: events.find((e) => e.event === "session")?.data.sessionId, done: events.find((e) => e.event === "done")?.data };
}

const firstOpenDate = async (lead) => (await call("GET", `/store/availability?lead=${lead}`)).data.dates.find((d) => d.status === "available").date;

before(async () => {
  mongo = await MongoMemoryServer.create({ binary: { version: process.env.MONGOMS_VERSION || "7.0.24" } });
  llm = await startMockLlm();
  Object.assign(process.env, {
    MONGODB_URI: mongo.getUri("cbk-test"),
    JWT_SECRET: "test-secret",
    AGENT_PROVIDER: "custom",
    AGENT_BASE_URL: `http://127.0.0.1:${llm.address().port}`,
    AGENT_API_KEY: "test",
    AGENT_MODEL: "mock",
    GROQ_API_KEY: "",
    GEMINI_API_KEY: "",
    ADMIN_EMAIL: "admin@test.pk",
    ADMIN_PASSWORD: "admin12345",
  });
  const app = require("../server");
  await require("../config/db")();
  await require("../seeder").seed({ quiet: true, samples: false });
  api = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  base = `http://127.0.0.1:${api.address().port}/api`;
});

after(async () => {
  api?.close();
  llm?.close();
  await require("mongoose").disconnect();
  await mongo?.stop();
});

test("menu, counts and product detail", async () => {
  const list = await call("GET", "/products?category=bento");
  assert.equal(list.status, 200);
  assert.ok(list.data.products.length >= 4);
  assert.ok(list.data.products.every((p) => p.category === "bento"));
  const search = await call("GET", "/products?q=unicorn");
  assert.equal(search.data.products[0].slug, "unicorn-dream-theme");
  const asc = (await call("GET", "/products?sort=priceAsc")).data.products.map((p) => p.fromPrice);
  assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
  const one = await call("GET", "/products/vintage-bow");
  assert.equal(one.data.name, "Vintage Bow Cake");
  assert.equal((await call("GET", "/products/not-a-cake")).status, 404);
});

test("store config hides coupon rules", async () => {
  const { data } = await call("GET", "/store/config");
  assert.ok(data.flavours.length > 5);
  assert.equal(data.coupons, undefined);
  assert.ok(data.promotions.some((p) => p.code === "WELCOME300"));
});

test("custom cake pricing is computed on the server", async () => {
  const { data } = await call("POST", "/store/custom-quote", { styleId: "fondant", weightLb: 4, flavourId: "lotus-biscoff", eggless: true, shape: "heart", figurines: 2 });
  // 4 x 2600 + 4 x 400 + 4 x 250 + 400 heart + 2 x 650 figures
  assert.equal(data.price, 14700);
  assert.equal(data.advance, 7350);
  const tooSmall = await call("POST", "/store/custom-quote", { styleId: "fondant", weightLb: 2, flavourId: "oreo" });
  assert.equal(tooSmall.status, 400);
  assert.match(tooSmall.data.message, /start at 3 lb/);
});

test("cart validates choices and prices lines", async () => {
  const missing = await call("POST", "/cart", { guestId: GUEST, kind: "product", slug: "vintage-bow", variantLabel: "2 lb" });
  assert.equal(missing.status, 400);
  assert.match(missing.data.message, /choose a flavour/);
  const added = await call("POST", "/cart", { guestId: GUEST, kind: "product", slug: "vintage-bow", variantLabel: "2 lb", flavourId: "red-velvet", message: "Happy Birthday", addons: [{ id: "candles" }] });
  assert.equal(added.status, 201);
  // 3800 + red velvet 2 x 400 + candles 150
  assert.equal(added.data.itemsTotal, 4750);
  const line = added.data.lines[0];
  const updated = await call("PUT", `/cart/${line.lineId}`, { guestId: GUEST, quantity: 2 });
  assert.equal(updated.data.itemsTotal, 4600 * 2 + 150);
  const removed = await call("DELETE", `/cart/${line.lineId}?guestId=${GUEST}`);
  assert.equal(removed.data.lines.length, 0);
});

test("checkout enforces advance rules, coupons, dates and privacy", async () => {
  await call("POST", "/cart", { guestId: GUEST, kind: "custom", custom: { styleId: "fondant", weightLb: 3, flavourId: "chocolate-fudge", theme: "Racer" } });
  const date = await firstOpenDate(72);
  const body = {
    guestId: GUEST,
    customer: { name: "Ayesha Khan", phone: "0301 2345678" },
    fulfilment: { method: "delivery", date, slotId: "evening", zone: "Clifton", address: "House 1" },
    paymentMethod: "cod",
    couponCode: "WELCOME300",
  };
  const cod = await call("POST", "/checkout", body);
  assert.equal(cod.status, 400);
  assert.match(cod.data.message, /advance/);

  const tooSoon = await call("POST", "/checkout", { ...body, paymentMethod: "easypaisa", fulfilment: { ...body.fulfilment, date: (await call("GET", "/store/availability?lead=24")).data.earliest } });
  assert.equal(tooSoon.status, 400);

  const placed = await call("POST", "/checkout", { ...body, paymentMethod: "easypaisa" });
  assert.equal(placed.status, 201);
  const order = placed.data;
  assert.match(order.orderNumber, /^CBK-/);
  assert.equal(order.pricing.itemsTotal, 7800);
  assert.equal(order.pricing.discount, 300);
  assert.equal(order.pricing.deliveryFee, 550);
  assert.equal(order.pricing.total, 8050);
  assert.equal(order.pricing.advanceDue, 4025);
  assert.equal((await call("GET", `/cart?guestId=${GUEST}`)).data.lines.length, 0);

  // Only the owner (or someone with the phone number) can see the order.
  assert.equal((await call("GET", `/orders/${order.orderNumber}`)).status, 404);
  assert.equal((await call("GET", `/orders/${order.orderNumber}?guestId=${GUEST}`)).status, 200);
  assert.equal((await call("POST", "/orders/track", { orderNumber: order.orderNumber, phone: "0300 0000000" })).status, 404);
  assert.equal((await call("POST", "/orders/track", { orderNumber: order.orderNumber, phone: "+92 301 2345678" })).status, 200);

  // The first-order coupon can't be used twice by the same phone.
  await call("POST", "/cart", { guestId: GUEST, kind: "product", slug: "brownie-tray", variantLabel: "Tray of 24" });
  const again = await call("POST", "/checkout/quote", { ...body, paymentMethod: "cod" });
  assert.match(again.data.totals.couponError, /first orders/);

  const proof = await call("POST", `/orders/${order.orderNumber}/payment`, { guestId: GUEST, reference: "TID778899" });
  assert.equal(proof.data.payment.status, "proof_submitted");
});

test("daily capacity blocks a full date", async () => {
  const { updateSection, getSettings } = require("../services/settingsService");
  const settings = await getSettings({ fresh: true });
  const date = await firstOpenDate(24);
  await updateSection("ordering", { ...settings.ordering, dailyCapacity: 1 });
  try {
    const g = "guest_capacity00001";
    await call("POST", "/cart", { guestId: g, kind: "product", slug: "brownie-gift-box", variantLabel: "Box of 4" });
    const body = { guestId: g, customer: { name: "A", phone: "03111111111" }, fulfilment: { method: "pickup", date, slotId: "noon" }, paymentMethod: "cod" };
    assert.equal((await call("POST", "/checkout", body)).status, 201);
    await call("POST", "/cart", { guestId: g, kind: "product", slug: "brownie-gift-box", variantLabel: "Box of 4" });
    const full = await call("POST", "/checkout", { ...body, customer: { name: "B", phone: "03222222222" } });
    assert.equal(full.status, 409);
    assert.match(full.data.message, /fully booked/);
  } finally {
    await updateSection("ordering", settings.ordering);
  }
});

test("accounts, guest box merge and admin rules", async () => {
  const g = "guest_mergetest0001";
  await call("POST", "/cart", { guestId: g, kind: "product", slug: "fudge-brownies", variantLabel: "Box of 6" });
  const reg = await call("POST", "/users/register", { name: "Sara", email: "sara@test.pk", password: "secret12", phone: "0333 1234567", guestId: g });
  assert.equal(reg.status, 201);
  const token = reg.data.token;
  assert.equal((await call("GET", "/cart", null, token)).data.lines.length, 1);
  assert.equal((await call("POST", "/users/register", { name: "x", email: "sara@test.pk", password: "secret12" })).status, 409);
  assert.equal((await call("GET", "/admin/stats", null, token)).status, 403);

  const admin = await call("POST", "/users/login", { email: "admin@test.pk", password: "admin12345" });
  const at = admin.data.token;
  const stats = await call("GET", "/admin/stats", null, at);
  assert.equal(stats.status, 200);
  assert.ok(stats.data.orders >= 2);

  const { data: orders } = await call("GET", "/admin/orders?payment=proof_submitted", null, at);
  const id = orders.orders[0]._id;
  const paid = await call("PATCH", `/admin/orders/${id}/payment`, { status: "advance_paid" }, at);
  assert.equal(paid.data.status, "Confirmed");
  assert.equal(paid.data.payment.amountPaid, paid.data.pricing.advanceDue);
  const adjusted = await call("PATCH", `/admin/orders/${id}/adjust`, { amount: 500, note: "Extra figure" }, at);
  assert.equal(adjusted.data.pricing.total, paid.data.pricing.total + 500);
  const delivered = await call("PATCH", `/admin/orders/${id}/status`, { status: "Delivered", notify: false }, at);
  assert.equal(delivered.data.status, "Delivered");

  const bad = await call("PUT", "/admin/settings/flavours", [{ name: "A" }, { name: "A" }], at);
  assert.equal(bad.status, 400);
});

test("Cherry adds to the box, prepares an order and waits for confirmation", async () => {
  const g = GUEST;
  await call("DELETE", `/cart/none?guestId=${g}`).catch(() => {});
  const date = await firstOpenDate(24);

  scripts.push({ tool: "add_menu_item", args: { slug: "brownie-gift-box", variantLabel: "Box of 6" } }, { text: "Added your brownies!" });
  const first = await chat("Brownie box of 6 please");
  assert.ok(first.events.some((e) => e.event === "cart_view"));
  assert.match(first.done.reply, /Added/);
  const box = (await call("GET", `/cart?guestId=${g}`)).data;
  assert.ok(box.lines.some((l) => l.slug === "brownie-gift-box"));

  // The model tries to confirm in the same turn it prepared: the server refuses.
  scripts.push(
    { tool: "prepare_order", args: { name: "Hira", phone: "03451234567", method: "pickup", date, slotId: "noon", paymentMethod: "cod" } },
    { tool: "confirm_pending_action" },
    { text: "Please confirm the summary." }
  );
  const second = await chat("Pickup tomorrow noon, cash. I'm Hira 03451234567", first.session);
  assert.ok(second.events.some((e) => e.event === "confirm"));
  assert.equal(second.done.pendingAction.type, "place_order");
  const tool = second.events.filter((e) => e.event === "tool").map((e) => e.data.label);
  assert.ok(tool.includes("Confirming"));
  assert.equal((await call("GET", "/orders/mine?guestId=" + g)).data.filter((o) => o.customer.name === "Hira").length, 0);

  // The Confirm button places it without calling the model.
  const before = llmCalls;
  const action = await call("POST", "/agent/action", { decision: "confirm", sessionId: first.session, guestId: g });
  assert.equal(action.status, 200);
  assert.match(action.data.reply, /CBK-/);
  assert.equal(llmCalls, before);
  assert.equal((await call("GET", "/orders/mine?guestId=" + g)).data.filter((o) => o.customer.name === "Hira").length, 1);
});

test("a conversation belongs to its owner", async () => {
  scripts.push({ text: "Hello!" });
  const { session } = await chat("Hi");
  const other = await fetch(`${base}/agent/session/${session}?guestId=guest_someoneelse01`);
  assert.equal(other.status, 404);
  const mine = await fetch(`${base}/agent/session/${session}?guestId=${GUEST}`);
  assert.equal(mine.status, 200);
});
