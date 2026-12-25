// Tools Cherry can call. Every handler acts as the customer making the
// request (ctx.owner comes from the JWT / guest id, never from the model),
// and placing or cancelling an order is a two-step prepare -> confirm flow
// enforced here on the server.

const { getSettings } = require("../services/settingsService");
const productService = require("../services/productService");
const cartService = require("../services/cartService");
const orderService = require("../services/orderService");
const pricing = require("../services/pricingService");
const { sendOrderConfirmation, sendNewOrderAlert } = require("../utils/mailer");
const { rs, normalizePhone } = require("../utils/text");
const { prettyDate } = require("../utils/dates");

const PENDING_TTL_MS = 15 * 60 * 1000;

// ---------- Shapers (small results keep free-tier token use down) ----------

function productCard(p) {
  const from = Math.min(...p.variants.map((v) => v.price));
  return {
    slug: p.slug,
    name: p.name,
    category: p.category,
    tagline: p.tagline,
    fromPrice: from,
    sizes: p.variants.map((v) => `${v.label} ${rs(v.price)}${v.serves ? ` (serves ${v.serves})` : ""}`),
    flavour: p.flavourMode === "fixed" ? p.fixedFlavour : p.flavourMode === "choice" ? "customer chooses" : undefined,
    leadTime: `${Math.ceil((p.leadHours || 24) / 24)} day(s) notice`,
    rating: p.rating || undefined,
    image: p.images?.[0]?.url,
  };
}

const modelCard = ({ image, ...rest }) => rest;

function boxView(view) {
  return {
    items: view.lines.map((l) => ({
      lineId: l.lineId,
      name: l.name,
      quantity: l.quantity,
      details: l.details.join("; "),
      addons: l.addons.map((a) => `${a.qty} × ${a.name}`).join(", ") || undefined,
      lineTotal: l.lineTotal,
    })),
    problems: view.problems.length ? view.problems.map((p) => p.message) : undefined,
    itemCount: view.itemCount,
    itemsTotal: view.itemsTotal,
    earliestDate: prettyDate(require("../utils/dates").earliestDate(view.leadHours)),
    needsAdvance: view.requiresAdvance || undefined,
  };
}

async function currentBox(ctx) {
  const view = await cartService.view(ctx.owner);
  ctx.emit("cart_view", { itemCount: view.itemCount, total: view.itemsTotal });
  return { view, box: boxView(view) };
}

// Identifies the exact box an order summary was priced from.
const boxSignature = (view) =>
  view.lines
    .map((l) => `${l.lineId}:${l.quantity}:${l.lineTotal}`)
    .sort()
    .join("|");

function orderView(order) {
  return {
    orderNumber: order.orderNumber,
    status: order.status,
    date: prettyDate(order.fulfilment.date),
    slot: order.fulfilment.slot?.label,
    method: order.fulfilment.method,
    items: order.items.map((i) => `${i.quantity} × ${i.name}`),
    total: order.pricing.total,
    payment: `${order.payment.method} · ${order.payment.status.replace("_", " ")}`,
    advanceDue: order.requiresAdvance && !["advance_paid", "paid"].includes(order.payment.status) ? order.pricing.advanceDue : undefined,
    timeline: order.statusHistory.map((s) => `${s.status}${s.note ? ` (${s.note})` : ""}`),
    finishedPhotoReady: order.finishedPhotos?.length ? true : undefined,
    canCancel: orderService.canCustomerCancel(order),
  };
}

// ---------- Definitions ----------

const definitions = [
  {
    name: "search_menu",
    description: "Search the ready menu. Results show as cards.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string" },
        category: { type: "string", enum: ["signature", "bento", "theme", "celebration", "cupcakes", "brownies", "desserts", "gifts"] },
        occasion: { type: "string", description: "e.g. birthday, first-birthday, anniversary, nikkah, mehndi, eid, love, corporate" },
        maxPrice: { type: "number" },
        sort: { type: "string", enum: ["featured", "popular", "priceAsc", "priceDesc"] },
        limit: { type: "integer", minimum: 1, maximum: 6 },
      },
    },
  },
  {
    name: "get_item_details",
    description: "One menu item: sizes, prices, servings, allowed flavours, options, notice.",
    parameters: { type: "object", properties: { slug: { type: "string" } }, required: ["slug"] },
  },
  {
    name: "list_flavours",
    description: "Flavours with tier, per-lb surcharge and availability.",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "get_store_info",
    description: "Policies and help topics.",
    parameters: {
      type: "object",
      properties: {
        topic: {
          type: "string",
          enum: ["ordering_and_notice", "payment", "delivery", "delivery_areas", "time_slots", "cancellation", "quality", "ingredients_halal_eggless", "custom_designs", "serving_guide", "cake_styles", "add_ons", "contact", "promotions", "baking_classes"],
        },
      },
      required: ["topic"],
    },
  },
  {
    name: "check_dates",
    description: "Earliest and next open delivery dates. leadHours: 24 menu, 72 fondant, 168 tiered; omit to use the box.",
    parameters: { type: "object", properties: { leadHours: { type: "integer" } } },
  },
  {
    name: "estimate_custom_cake",
    description: "Price a custom cake without adding it (shows a quote card). Ids from cake_styles and list_flavours.",
    parameters: {
      type: "object",
      properties: {
        styleId: { type: "string", enum: ["cream", "buttercream", "fondant", "photo", "tiered"] },
        weightLb: { type: "number" },
        flavourId: { type: "string" },
        shape: { type: "string", enum: ["round", "square", "heart"] },
        eggless: { type: "boolean" },
        figurines: { type: "integer", minimum: 0, maximum: 10 },
        occasion: { type: "string" },
      },
      required: ["styleId", "weightLb", "flavourId"],
    },
  },
  {
    name: "add_menu_item",
    description: "Add a menu item to the box. variantLabel must be one of its sizes; flavourId needed when the item lets the customer choose.",
    parameters: {
      type: "object",
      properties: {
        slug: { type: "string" },
        variantLabel: { type: "string" },
        flavourId: { type: "string" },
        eggless: { type: "boolean" },
        message: { type: "string" },
        quantity: { type: "integer", minimum: 1, maximum: 10 },
        addons: { type: "array", items: { type: "string" }, description: "Add-on ids" },
      },
      required: ["slug", "variantLabel"],
    },
  },
  {
    name: "add_custom_cake",
    description: "Add a custom cake to the box. Include the theme and messages the customer gave.",
    parameters: {
      type: "object",
      properties: {
        styleId: { type: "string", enum: ["cream", "buttercream", "fondant", "photo", "tiered"] },
        weightLb: { type: "number" },
        flavourId: { type: "string" },
        occasion: { type: "string" },
        shape: { type: "string", enum: ["round", "square", "heart"] },
        eggless: { type: "boolean" },
        theme: { type: "string", description: "Design in the customer's words (e.g. unicorn, gold horn, pastel)" },
        messageOnCake: { type: "string" },
        messageOnBoard: { type: "string" },
        figurines: { type: "integer", minimum: 0, maximum: 10 },
        notes: { type: "string" },
        addons: { type: "array", items: { type: "string" } },
      },
      required: ["styleId", "weightLb", "flavourId", "theme"],
    },
  },
  {
    name: "get_box",
    description: "The current box (cart). It can change on the site, so call this instead of trusting earlier messages.",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "update_box_item",
    description: "Set a box line's quantity; 0 removes it.",
    parameters: { type: "object", properties: { lineId: { type: "string" }, quantity: { type: "integer", minimum: 0, maximum: 20 } }, required: ["lineId", "quantity"] },
  },
  {
    name: "get_checkout_details",
    description: "Signed-in status and saved name, phone, addresses.",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "prepare_order",
    description: "Validate details and price the box. Does NOT place the order; shows a summary to confirm.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string" },
        phone: { type: "string" },
        email: { type: "string" },
        method: { type: "string", enum: ["delivery", "pickup"] },
        zone: { type: "string", description: "Area name from delivery_areas" },
        address: { type: "string" },
        landmark: { type: "string" },
        date: { type: "string", description: "YYYY-MM-DD" },
        slotId: { type: "string" },
        paymentMethod: { type: "string", enum: ["cod", "jazzcash", "easypaisa", "bank"] },
        couponCode: { type: "string" },
        recipientName: { type: "string" },
        recipientPhone: { type: "string" },
        giftNote: { type: "string" },
      },
      required: ["method", "date", "slotId", "paymentMethod"],
    },
  },
  {
    name: "prepare_cancellation",
    description: "Start cancelling an order (before baking). Does NOT cancel yet.",
    parameters: { type: "object", properties: { orderNumber: { type: "string" }, reason: { type: "string" } }, required: ["orderNumber"] },
  },
  {
    name: "confirm_pending_action",
    description: "Carry out the prepared order or cancellation, only after the customer says yes in a new message.",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "discard_pending_action",
    description: "Drop the prepared order or cancellation.",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "track_order",
    description: "Order status. Without a number, lists recent orders here; other devices need number + phone.",
    parameters: { type: "object", properties: { orderNumber: { type: "string" }, phone: { type: "string" } } },
  },
];

// ---------- Handlers ----------

const handlers = {
  async search_menu(args, ctx) {
    const { products, total } = await productService.search({
      q: args.query,
      category: args.category,
      occasion: args.occasion,
      maxPrice: args.maxPrice,
      sort: args.sort || "featured",
      limit: Math.min(Number(args.limit) || 4, 6),
    });
    const cards = products.map(productCard);
    if (cards.length) ctx.emit("products", { cards });
    return {
      total,
      items: cards.map(modelCard),
      note: cards.length ? undefined : "Nothing on the ready menu matches. Offer a custom cake (estimate_custom_cake) or a related item.",
    };
  },

  async get_item_details({ slug }, ctx) {
    const [p, settings] = await Promise.all([productService.getProduct(slug), getSettings()]);
    ctx.emit("products", { cards: [productCard(p)] });
    const flavours =
      p.flavourMode === "choice"
        ? settings.flavours.filter((f) => f.available !== false && (!p.flavours?.length || p.flavours.includes(f.id))).map((f) => `${f.id} (${f.name}${f.surchargePerLb ? `, +${rs(f.surchargePerLb)}/lb` : ""})`)
        : undefined;
    return {
      ...modelCard(productCard(p)),
      description: p.description,
      variants: p.variants.map((v) => ({ label: v.label, price: v.price, weightLb: v.weightLb || undefined, serves: v.serves })),
      flavourMode: p.flavourMode,
      flavours,
      fixedFlavour: p.fixedFlavour,
      messageOnCake: p.options?.message !== false ? `yes, up to ${p.options?.messageMax || 30} characters` : "no",
      photoPrint: p.options?.photo || undefined,
      eggless: p.options?.eggless !== false ? `available (+${rs(settings.ordering.egglessPerLb)}/lb)` : "not available",
      needsAdvance: p.requiresAdvance || undefined,
      allergens: p.allergens,
    };
  },

  async list_flavours() {
    const settings = await getSettings();
    return settings.flavours.map((f) => ({ id: f.id, name: f.name, tier: f.tier, surchargePerLb: f.surchargePerLb, notes: f.notes, available: f.available !== false }));
  },

  async get_store_info({ topic }) {
    const s = await getSettings();
    switch (topic) {
      case "ordering_and_notice":
        return { policy: s.policies.ordering, dailyCapacity: s.ordering.dailyCapacity };
      case "payment":
        return { policy: s.policies.payment, methods: s.payment.methods.filter((m) => m.active !== false).map((m) => m.id), advancePercent: s.ordering.advancePercent, codLimit: s.ordering.codLimit, accounts: s.payment.accounts };
      case "delivery":
        return { policy: s.policies.delivery, pickup: s.delivery.pickup, freeDeliveryAbove: s.delivery.freeAbove, otherAreas: s.delivery.otherAreasNote };
      case "delivery_areas":
        return { city: s.brand.city, zones: s.delivery.zones.filter((z) => z.active !== false).map((z) => `${z.name}: ${rs(z.fee)}`), otherAreas: s.delivery.otherAreasNote };
      case "time_slots":
        return s.delivery.slots.filter((x) => x.active !== false).map((x) => ({ id: x.id, label: x.label, fee: x.fee || undefined }));
      case "cancellation":
        return { policy: s.policies.cancellation };
      case "quality":
        return { policy: s.policies.quality };
      case "ingredients_halal_eggless":
        return { policy: s.policies.ingredients, egglessPerLb: s.ordering.egglessPerLb };
      case "custom_designs":
        return { policy: s.policies.customDesign, styles: s.styles.map((x) => `${x.id}: ${x.name}, ${rs(x.pricePerLb)}/lb, min ${x.minLb} lb, ${Math.ceil(x.leadHours / 24)} day(s) notice`), figurinePrice: s.ordering.figurinePrice };
      case "serving_guide":
        return s.servingGuide;
      case "cake_styles":
        return s.styles.map((x) => ({ id: x.id, name: x.name, pricePerLb: x.pricePerLb, minLb: x.minLb, noticeDays: Math.ceil(x.leadHours / 24), extra: x.extra || undefined, description: x.description }));
      case "add_ons":
        return s.addons.filter((a) => a.active !== false).map((a) => ({ id: a.id, name: a.name, price: a.price }));
      case "contact":
        return { phone: s.brand.phone, whatsapp: `+${s.brand.whatsapp}`, email: s.brand.email, instagram: `@${s.brand.instagram}`, area: `${s.brand.area}, ${s.brand.city}`, hours: s.brand.hours };
      case "promotions":
        return s.coupons.filter((c) => c.active).map((c) => ({ code: c.code, details: c.description }));
      case "baking_classes":
        return s.classes.enabled ? { intro: s.classes.intro, classes: s.classes.list, howToJoin: "Register on the Classes page or message us on WhatsApp." } : { note: "No classes are open right now." };
      default:
        return { error: "Unknown topic" };
    }
  },

  async check_dates({ leadHours }, ctx) {
    const settings = await getSettings();
    let lead = Number(leadHours);
    if (!lead) lead = (await cartService.view(ctx.owner)).leadHours;
    const { earliest, dates } = await pricing.availability(settings, { leadHours: lead, days: 30 });
    const open = dates.filter((d) => d.status === "available" || d.status === "limited").slice(0, 8);
    ctx.emit("dates", { dates: open.map((d) => ({ date: d.date, label: prettyDate(d.date), limited: d.status === "limited" })) });
    return {
      earliestPossible: `${earliest} (${prettyDate(earliest)})`,
      openDates: open.map((d) => `${d.date} (${prettyDate(d.date)})${d.status === "limited" ? " - almost full" : ""}`),
      fullyBooked: dates.filter((d) => d.status === "full").slice(0, 5).map((d) => d.date),
    };
  },

  async estimate_custom_cake(args, ctx) {
    const settings = await getSettings();
    const result = pricing.priceCustomCake(args, settings);
    const advance = Math.round((result.unitPrice * settings.ordering.advancePercent) / 100);
    ctx.emit("quote", { title: `${result.style.name} cake · ${result.custom.weightLb} lb`, price: result.unitPrice, breakdown: result.breakdown, serves: result.serves, advance, noticeDays: Math.ceil(result.leadHours / 24) });
    return { price: result.unitPrice, breakdown: result.breakdown.map((b) => `${b.label}: ${rs(b.amount)}`), serves: result.serves, advance, noticeDays: Math.ceil(result.leadHours / 24) };
  },

  async add_menu_item(args, ctx) {
    const { name } = await cartService.addLine(ctx.owner, {
      kind: "product",
      slug: args.slug,
      variantLabel: args.variantLabel,
      flavourId: args.flavourId,
      eggless: args.eggless,
      message: args.message,
      quantity: args.quantity || 1,
      addons: (args.addons || []).map((id) => ({ id, qty: 1 })),
    });
    ctx.emit("cart", { action: "added", name });
    return { added: name, box: (await currentBox(ctx)).box };
  },

  async add_custom_cake(args, ctx) {
    const { addons, ...custom } = args;
    // Khansa bakes from this description, so never add a custom cake without one.
    if (!String(custom.theme || "").trim()) {
      return { error: "Missing the design. Ask what the cake should look like (theme, colours, characters) and pass it as theme." };
    }
    const { name } = await cartService.addLine(ctx.owner, { kind: "custom", custom, addons: (addons || []).map((id) => ({ id, qty: 1 })) });
    ctx.emit("cart", { action: "added", name });
    return { added: name, box: (await currentBox(ctx)).box, note: "Mention that the customer can attach reference photos from the Custom Cake page or send them on WhatsApp after ordering." };
  },

  async get_box(args, ctx) {
    return (await currentBox(ctx)).box;
  },

  async update_box_item({ lineId, quantity }, ctx) {
    await cartService.updateLine(ctx.owner, lineId, { quantity });
    ctx.emit("cart", { action: "updated" });
    return { updated: true, box: (await currentBox(ctx)).box };
  },

  async get_checkout_details(args, ctx) {
    if (!ctx.user) return { signedIn: false, note: "Guest: ask for name, mobile number and (for delivery) area + full address. Email is optional." };
    return { signedIn: true, name: ctx.user.name, phone: ctx.user.phone || null, email: ctx.user.email, savedAddresses: (ctx.user.addresses || []).map((a) => ({ label: a.label, zone: a.zone, address: a.address, landmark: a.landmark })) };
  },

  async prepare_order(args, ctx) {
    const input = {
      customer: { name: args.name, phone: args.phone, email: args.email },
      fulfilment: {
        method: args.method,
        date: args.date,
        slotId: args.slotId,
        zone: args.zone,
        address: args.address,
        landmark: args.landmark,
        recipientName: args.recipientName,
        recipientPhone: args.recipientPhone,
        giftNote: args.giftNote,
      },
      paymentMethod: args.paymentMethod,
      couponCode: args.couponCode,
    };
    const { cart, totals, settings } = await orderService.checkoutQuote(ctx.owner, input, ctx.user);
    if (cart.lines.length === 0) return { error: "The box is empty. Help the customer add something first." };
    if (cart.problems.length) return { error: `Some items can't be made as chosen: ${cart.problems.map((p) => p.message).join("; ")}` };
    const checkout = orderService.validateCheckout(input, settings, ctx.user);
    if (checkout.paymentMethod === "cod" && !totals.codAllowed) {
      return { error: `This order needs a ${totals.advancePercent}% advance (${rs(totals.advanceAmount)}), so cash on delivery isn't possible. Ask the customer to choose JazzCash, Easypaisa or bank transfer.` };
    }
    await pricing.assertDateAvailable(settings, checkout.fulfilment.date, totals.leadHours);

    const summary = {
      items: cart.lines.map((l) => ({ name: l.name, quantity: l.quantity, details: l.details, lineTotal: l.lineTotal, image: l.image })),
      itemsTotal: totals.itemsTotal,
      deliveryFee: checkout.fulfilment.method === "delivery" ? totals.deliveryFee : 0,
      slotFee: totals.slotFee,
      discount: totals.discount,
      couponCode: totals.couponCode,
      total: totals.total,
      advanceDue: totals.advanceDue,
      paymentMethod: checkout.paymentMethod,
      customer: checkout.customer,
      fulfilment: { ...checkout.fulfilment, dateLabel: prettyDate(checkout.fulfilment.date) },
    };
    ctx.session.pendingAction = { type: "place_order", turn: ctx.session.turn, createdAt: Date.now(), payload: { input, box: boxSignature(cart) }, summary };
    ctx.emit("confirm", { kind: "order", summary });
    return {
      status: "awaiting_confirmation",
      total: totals.total,
      advanceDue: totals.advanceDue || undefined,
      couponNote: totals.couponError || undefined,
      instruction: "The customer now sees the order summary with Confirm / Cancel buttons. Recap the date, slot and total in one or two sentences and ask them to confirm. Do not call confirm_pending_action until they reply yes.",
    };
  },

  async prepare_cancellation({ orderNumber, reason }, ctx) {
    const order = await orderService.findOwnedOrder(ctx.owner, orderNumber);
    if (!orderService.canCustomerCancel(order)) {
      return { error: `Order ${order.orderNumber} is ${order.status} for ${prettyDate(order.fulfilment.date)} and can't be cancelled online any more. Suggest WhatsApp.` };
    }
    ctx.session.pendingAction = {
      type: "cancel_order",
      turn: ctx.session.turn,
      createdAt: Date.now(),
      payload: { orderId: String(order._id), reason: reason ? String(reason).slice(0, 200) : undefined },
      summary: { orderNumber: order.orderNumber, total: order.pricing.total, date: prettyDate(order.fulfilment.date) },
    };
    ctx.emit("confirm", { kind: "cancel", summary: ctx.session.pendingAction.summary });
    return { status: "awaiting_confirmation", instruction: "Ask the customer to confirm the cancellation. Do not call confirm_pending_action until they reply yes." };
  },

  async confirm_pending_action(args, ctx) {
    return executePendingAction(ctx);
  },

  async discard_pending_action(args, ctx) {
    const had = Boolean(ctx.session.pendingAction);
    ctx.session.pendingAction = null;
    ctx.emit("confirm_cleared", {});
    return { discarded: had };
  },

  async track_order({ orderNumber, phone }, ctx) {
    if (!orderNumber) {
      const orders = await orderService.listForOwner(ctx.owner, 5);
      return orders.length ? { recentOrders: orders.map(orderView) } : { recentOrders: [], note: "No orders on this device or account. Ask for the order number and phone number." };
    }
    try {
      return orderView(await orderService.findOwnedOrder(ctx.owner, orderNumber));
    } catch {
      if (!normalizePhone(phone)) return { error: "That order isn't on this device. Ask for the phone number used for the order." };
      return orderView(await orderService.trackOrder(orderNumber, phone));
    }
  },
};

// Runs the prepared order / cancellation. Used by the confirm tool and by the
// Confirm button in the chat window (which skips the model entirely).
async function executePendingAction(ctx) {
  const pending = ctx.session.pendingAction;
  if (!pending) return { error: "There is nothing waiting for confirmation." };
  if (Date.now() - pending.createdAt > PENDING_TTL_MS) {
    ctx.session.pendingAction = null;
    return { error: "That confirmation expired. Prepare it again." };
  }
  // The customer must confirm in a later message than the one that prepared it.
  if (pending.turn >= ctx.session.turn) {
    return { error: "Not confirmed yet. Show the summary and wait for the customer to reply yes in their next message." };
  }
  ctx.session.pendingAction = null;

  if (pending.type === "place_order") {
    const view = await cartService.view(ctx.owner);
    if (pending.payload.box && boxSignature(view) !== pending.payload.box) {
      return { error: "Your box changed after the summary was shown, so I haven't placed the order. Ask me to check out again to see the updated total." };
    }
    const order = await orderService.placeOrder({ owner: ctx.owner, user: ctx.user, input: pending.payload.input, source: "assistant" });
    sendOrderConfirmation(order).catch((e) => console.error("Order email failed:", e.message));
    sendNewOrderAlert(order).catch((e) => console.error("Alert email failed:", e.message));
    ctx.emit("cart", { action: "cleared" });
    ctx.emit("order", { orderId: String(order._id), orderNumber: order.orderNumber, total: order.pricing.total, advanceDue: order.pricing.advanceDue, paymentMethod: order.payment.method, date: prettyDate(order.fulfilment.date), slot: order.fulfilment.slot?.label });
    return { placed: true, orderNumber: order.orderNumber, total: rs(order.pricing.total), advanceDue: order.pricing.advanceDue ? rs(order.pricing.advanceDue) : undefined, paymentMethod: order.payment.method, date: prettyDate(order.fulfilment.date), slot: order.fulfilment.slot?.label };
  }

  if (pending.type === "cancel_order") {
    const order = await orderService.findOwnedOrder(ctx.owner, pending.payload.orderId);
    await orderService.cancelOrder(order, { reason: pending.payload.reason || "Cancelled via Cherry" });
    ctx.emit("order_cancelled", { orderNumber: order.orderNumber });
    return { cancelled: true, orderNumber: order.orderNumber };
  }
  return { error: "Unknown action" };
}

// Shown in the chat window while a tool runs.
const LABELS = {
  search_menu: "Looking through the menu",
  get_item_details: "Checking the details",
  list_flavours: "Checking flavours",
  get_store_info: "Looking that up",
  check_dates: "Checking the calendar",
  estimate_custom_cake: "Pricing your design",
  add_menu_item: "Adding to your box",
  add_custom_cake: "Adding your custom cake",
  get_box: "Checking your box",
  update_box_item: "Updating your box",
  get_checkout_details: "Getting your details",
  prepare_order: "Preparing your order summary",
  prepare_cancellation: "Preparing cancellation",
  confirm_pending_action: "Confirming",
  discard_pending_action: "Cancelling that",
  track_order: "Tracking your order",
};

const toolSchemas = definitions.map((d) => ({ type: "function", function: d }));

module.exports = { toolSchemas, handlers, LABELS, executePendingAction };
