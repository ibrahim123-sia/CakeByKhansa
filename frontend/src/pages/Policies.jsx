import { PageLoader, Reveal, Sprinkles } from "../components/ui";
import { rs } from "../lib/format";
import { useConfig, useSeo } from "../hooks";

const SECTIONS = [
  ["ordering", "Ordering & notice"],
  ["payment", "Payments & advance"],
  ["delivery", "Delivery & pickup"],
  ["cancellation", "Cancellations"],
  ["quality", "Quality & storage"],
  ["ingredients", "Ingredients, halal & allergens"],
  ["customDesign", "Custom designs"],
];

export default function Policies() {
  const config = useConfig();
  useSeo({ title: "Delivery & policies", description: "Ordering, payment, delivery, cancellation and quality policies for Cake By Khansa." });
  if (!config) return <PageLoader />;
  const { policies, delivery } = config;

  return (
    <>
      <section className="grain relative overflow-hidden bg-gradient-to-b from-blush-100 to-cream pb-10 pt-16">
        <Sprinkles />
        <div className="container-page relative text-center">
          <Reveal>
            <p className="eyebrow">The fine print, made sweet</p>
            <h1 className="mt-3 text-display-lg">Delivery & policies</h1>
          </Reveal>
        </div>
      </section>
      <div className="container-page grid max-w-5xl gap-12 lg:grid-cols-[220px_1fr]">
        <nav className="hidden lg:block" aria-label="Sections">
          <ul className="sticky top-[calc(var(--header-h)+24px)] space-y-2 text-sm">
            {SECTIONS.map(([id, label]) => (
              <li key={id}>
                <a href={`#${id}`} className="text-cocoa-500 hover:text-rose-600">
                  {label}
                </a>
              </li>
            ))}
            <li>
              <a href="#areas" className="text-cocoa-500 hover:text-rose-600">
                Delivery areas & fees
              </a>
            </li>
          </ul>
        </nav>
        <div className="space-y-12">
          {SECTIONS.map(([id, label]) => (
            <section key={id} id={id}>
              <h2 className="text-3xl">{label}</h2>
              <p className="mt-3 text-[15px] leading-relaxed text-cocoa-500">{policies[id]}</p>
            </section>
          ))}
          <section id="areas">
            <h2 className="text-3xl">Delivery areas & fees</h2>
            <div className="mt-5 overflow-hidden rounded-3xl border border-cocoa-800/10">
              <table className="w-full text-left text-sm">
                <tbody>
                  {delivery.zones.map((z) => (
                    <tr key={z.name} className="border-b border-cocoa-800/5 last:border-0 odd:bg-white/60">
                      <td className="px-5 py-3 text-cocoa-700">{z.name}</td>
                      <td className="px-5 py-3 text-right tabular-nums text-cocoa-800">{rs(z.fee)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-sm text-cocoa-400">
              {delivery.freeAbove ? `Free delivery on orders above ${rs(delivery.freeAbove)}. ` : ""}
              {delivery.otherAreasNote}
            </p>
            <h3 className="mt-8 text-2xl">Time slots</h3>
            <ul className="mt-3 space-y-1 text-sm text-cocoa-600">
              {delivery.slots.map((s) => (
                <li key={s.id}>
                  {s.label}
                  {s.fee ? ` (+${rs(s.fee)})` : ""}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
