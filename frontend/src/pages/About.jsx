import { Link } from "react-router-dom";
import { HiArrowRight, HiOutlineHeart, HiOutlineSparkles, HiOutlineShieldCheck, HiOutlineHandRaised } from "react-icons/hi2";
import { Reveal, SectionHeading, Sprinkles, Img } from "../components/ui";
import { useSeo } from "../hooks";

const VALUES = [
  { icon: HiOutlineHeart, title: "Baked to order", text: "Nothing sits on a shelf. Your cake is baked the day before and decorated by hand." },
  { icon: HiOutlineShieldCheck, title: "100% halal", text: "No gelatin, no alcohol, alcohol-free vanilla. Eggless sponge whenever you need it." },
  { icon: HiOutlineSparkles, title: "Details, details", text: "Fondant cars with tiny wheels, lambeth bows, Urdu lettering. The little things make it yours." },
  { icon: HiOutlineHandRaised, title: "Honest & personal", text: "You talk to Khansa directly. We send a photo before dispatch and fix anything that isn't right." },
];

export default function About() {
  useSeo({ title: "Our story", description: "Cake By Khansa is a home-based custom cake studio in Karachi. Every cake is baked to order and decorated by hand." });
  return (
    <>
      <section className="grain relative overflow-hidden bg-gradient-to-b from-blush-100 to-cream py-16 lg:py-24">
        <Sprinkles />
        <div className="container-page relative grid items-center gap-12 lg:grid-cols-2">
          <div>
            <Reveal>
              <p className="eyebrow">Our story</p>
              <h1 className="mt-3 text-display-lg">
                A little kitchen with <span className="script block">a lot of love</span>
              </h1>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="prose-cake mt-6 max-w-lg text-[16px] text-cocoa-500">
                <p>Cake By Khansa began the way so many Pakistani home bakeries do: a birthday cake for a cousin, then one for a friend's nikkah, then a phone that wouldn't stop buzzing with “can you make one for us too?”</p>
                <p>Today it's a small home studio in Karachi baking theme cakes, bento cakes, cupcakes, brownies and gift boxes for families across the city, still one cake at a time, still with a ribbon on every box.</p>
              </div>
            </Reveal>
          </div>
          <Reveal delay={0.15}>
            <div className="relative mx-auto max-w-md">
              <div className="overflow-hidden rounded-arch border-[10px] border-white shadow-lift">
                <Img src="/images/cakes/unicorn-dream-theme.webp" alt="Unicorn theme cake" className="aspect-[4/5] w-full object-cover" priority />
              </div>
              <div className="absolute -bottom-8 -left-8 w-40 overflow-hidden rounded-3xl border-[6px] border-white shadow-lift">
                <Img src="/images/cakes/brownie-gift-box.webp" alt="" className="aspect-square w-full object-cover" />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="container-page py-24">
        <SectionHeading eyebrow="What we believe" title="The way we" script="bake" />
        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v, i) => (
            <Reveal key={v.title} delay={i * 0.08}>
              <div className="card h-full p-7">
                <v.icon className="h-7 w-7 text-rose-500" />
                <h3 className="mt-5 text-2xl">{v.title}</h3>
                <p className="mt-2 text-sm text-cocoa-500">{v.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container-page">
        <div className="grid items-center gap-12 rounded-[36px] bg-cocoa-800 p-8 text-cream sm:p-14 lg:grid-cols-2">
          <Reveal>
            <h2 className="text-display-md text-cream">
              From the first sketch <span className="script block text-blush-200">to the last sprinkle</span>
            </h2>
            <ol className="mt-8 space-y-5 text-sm text-cream/75">
              {["You share your idea, a reference photo or just a feeling.", "We confirm size, flavour, design and price, and your date is locked with an advance.", "We bake the day before, decorate by hand, and send you a photo.", "Your cake arrives boxed and ribboned, ready for its moment."].map((t, i) => (
                <li key={i} className="flex gap-4">
                  <span className="font-display text-3xl leading-none text-gold-300">0{i + 1}</span>
                  <span className="pt-1">{t}</span>
                </li>
              ))}
            </ol>
            <Link to="/custom-cake" className="btn mt-10 bg-cream text-cocoa-900 hover:bg-gold-300">
              Start your cake <HiArrowRight />
            </Link>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="grid grid-cols-2 gap-3">
              {["little-racer-theme", "qubool-hai-nikkah", "be-mine-bento", "rose-swirl-cupcakes"].map((s, i) => (
                <Img key={s} src={`/images/cakes/${s}.webp`} alt="" className={`aspect-[4/5] w-full rounded-3xl object-cover ${i % 2 ? "mt-8" : ""}`} />
              ))}
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
