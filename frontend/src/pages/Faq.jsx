import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { HiPlus } from "react-icons/hi2";
import { PageLoader, Reveal } from "../components/ui";
import { rs, cls } from "../lib/format";
import { useConfig, useSeo } from "../hooks";

function Item({ q, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-cocoa-800/10">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between gap-6 py-5 text-left" aria-expanded={open}>
        <span className="font-display text-xl text-cocoa-800 sm:text-2xl">{q}</span>
        <HiPlus className={cls("h-5 w-5 shrink-0 text-rose-500 transition-transform duration-300", open && "rotate-45")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="pb-6 pr-10 text-[15px] leading-relaxed text-cocoa-500">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function buildFaqs({ policies, ordering, delivery, brand }) {
  return [
    ["How much notice do you need?", policies.ordering],
    ["What size cake do I need?", (
      <>
        As a rough guide: 1 lb serves 4–6, 2 lb serves 10–14, 3 lb serves 16–22 and 4 lb serves 25–30. The cake builder suggests a size from your guest count. <Link to="/custom-cake" className="text-rose-600 underline">Try it</Link>.
      </>
    ), "As a rough guide: 1 lb serves 4–6, 2 lb serves 10–14, 3 lb serves 16–22 and 4 lb serves 25–30. The cake builder on our website suggests a size from your guest count."],
    ["How do I pay?", policies.payment],
    ["Do you deliver to my area?", (
      <>
        We deliver across {brand.city}: {delivery.zones.slice(0, 6).map((z) => z.name).join(", ")} and more. Fees start at {rs(Math.min(...delivery.zones.map((z) => z.fee)))}. {delivery.otherAreasNote}
      </>
    ), `We deliver across ${brand.city}: ${delivery.zones.slice(0, 6).map((z) => z.name).join(", ")} and more. Fees start at ${rs(Math.min(...delivery.zones.map((z) => z.fee)))}. ${delivery.otherAreasNote}`],
    ["Can I get a midnight surprise delivery?", "Yes! Choose the midnight surprise slot at checkout. It has a small extra fee because it's outside our usual hours."],
    ["Are your cakes halal? Do you make eggless cakes?", `${policies.ingredients} Eggless adds ${rs(ordering.egglessPerLb)} per pound.`],
    ["Can you copy a cake from a picture?", policies.customDesign],
    ["Can I cancel or change my order?", policies.cancellation],
    ["How should I store my cake?", policies.quality],
    ["Do you take bulk and corporate orders?", (
      <>
        Absolutely: logo cakes, sheet cakes for schools and offices, and cupcake or brownie boxes in bulk. <Link to="/contact" className="text-rose-600 underline">Send us the details</Link>.
      </>
    ), "Absolutely: logo cakes, sheet cakes for schools and offices, and cupcake or brownie boxes in bulk. Send us the details through the contact page."],
    ["Can Cherry, the website assistant, place my order?", "Yes. Cherry can suggest cakes, price custom designs, check open dates and place your order after you confirm the summary. She speaks English, Urdu and Roman Urdu."],
  ];
}

export default function Faq() {
  const config = useConfig();
  const faqs = config ? buildFaqs(config) : [];
  useSeo({
    title: "FAQs",
    description: "Answers about ordering, notice periods, delivery areas, payments, eggless and halal cakes at Cake By Khansa.",
    jsonLd: faqs.length
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map(([q, a, text]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: text || a } })),
        }
      : undefined,
  });
  if (!config) return <PageLoader />;
  const { brand } = config;

  return (
    <>
      <section className="grain relative overflow-hidden bg-gradient-to-b from-blush-100 to-cream pb-10 pt-16">
        <div className="container-page relative text-center">
          <Reveal>
            <p className="eyebrow">Questions</p>
            <h1 className="mt-3 text-display-lg">
              Good to <em className="accent">know</em>
            </h1>
          </Reveal>
        </div>
      </section>
      <section className="container-page max-w-3xl">
        {faqs.map(([q, a]) => (
          <Item key={q} q={q}>
            {a}
          </Item>
        ))}
        <p className="mt-10 text-center text-sm text-cocoa-500">
          Still wondering? <a href={`https://wa.me/${brand.whatsapp}`} className="text-rose-600 underline">Message us on WhatsApp</a>.
        </p>
      </section>
    </>
  );
}
