import { rs, prettyDate } from "./format";

// WhatsApp deep links with a pre-filled message, the way most Pakistani
// customers like to confirm cake orders.
export const waLink = (number, text) => `https://wa.me/${String(number || "").replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;

export const productEnquiry = (product, choice = {}) =>
  [
    `Assalam o Alaikum Khansa! I'd like to order the *${product.name}*.`,
    choice.variant && `Size: ${choice.variant}`,
    choice.flavour && `Flavour: ${choice.flavour}`,
    choice.message && `Message on cake: "${choice.message}"`,
    choice.date && `Date: ${prettyDate(choice.date)}`,
    `${typeof window !== "undefined" ? window.location.origin : ""}/cakes/${product.slug}`,
  ]
    .filter(Boolean)
    .join("\n");

export const orderMessage = (order) =>
  [
    `Assalam o Alaikum! My order *${order.orderNumber}* for ${prettyDate(order.fulfilment.date)} (${order.fulfilment.slot?.label}).`,
    `Total: ${rs(order.pricing.total)}`,
    order.pricing.advanceDue ? `I've sent the advance of ${rs(order.pricing.advanceDue)}. Sharing the screenshot here.` : null,
  ]
    .filter(Boolean)
    .join("\n");

export const customCakeMessage = (spec, price) =>
  [
    "Assalam o Alaikum Khansa! I'd like a custom cake:",
    spec.occasionName && `Occasion: ${spec.occasionName}`,
    `${spec.styleName}, ${spec.weightLb} lb, ${spec.shape}`,
    spec.flavourName && `Flavour: ${spec.flavourName}${spec.eggless ? " (eggless)" : ""}`,
    spec.theme && `Theme: ${spec.theme}`,
    spec.messageOnCake && `On cake: "${spec.messageOnCake}"`,
    price && `Website estimate: ${rs(price)}`,
  ]
    .filter(Boolean)
    .join("\n");
