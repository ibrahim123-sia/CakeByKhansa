import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, AnimatePresence } from "framer-motion";
import { HiArrowRight, HiOutlineSparkles, HiOutlineCalendarDays, HiOutlineCreditCard, HiOutlineTruck } from "react-icons/hi2";
import { Reveal, SectionHeading, Scallop, Stars, Img } from "../components/ui";
import ProductCard, { ProductSkeleton } from "../components/product/ProductCard";
import CakePreview from "../components/builder/CakePreview";
import api from "../lib/api";
import { useConfig, useSeo } from "../hooks";

const OCCASIONS = [
  { id: "birthday", title: "Birthdays", note: "From first birthdays to fiftieths", img: "/images/cakes/pink-butterfly-garden.webp" },
  { id: "nikkah,mehndi,bride-to-be", title: "Nikkah & Shaadi", note: "Qubool Hai, mayun & bride-to-be", img: "/images/cakes/bride-to-be-gold.webp" },
  { id: "eid,religious", title: "Eid & Ramzan", note: "Treat boxes, Umrah & Itikaf cakes", img: "/images/cakes/eid-cupcakes.webp" },
  { id: "love,anniversary", title: "Love & Anniversaries", note: "Bento cakes that say it all", img: "/images/cakes/be-mine-bento.webp" },
  { id: "first-birthday", title: "Little ones", note: "Unicorns, racers & mermaids", img: "/images/cakes/unicorn-dream-theme.webp" },
  { id: "corporate,congrats", title: "Office & school", note: "Logo cakes & brownie trays", img: "/images/cakes/corporate-sheet-cake.webp" },
];

const STEPS = [
  { icon: HiOutlineSparkles, title: "Choose or design", text: "Pick from the menu or design your own: style, size, flavour, colours and message." },
  { icon: HiOutlineCalendarDays, title: "Pick a date & slot", text: "Menu cakes need a day, theme cakes three. See open dates live and choose a time slot." },
  { icon: HiOutlineCreditCard, title: "Pay your way", text: "Cash on delivery for menu orders, or a 50% advance by JazzCash, Easypaisa or bank for custom work." },
  { icon: HiOutlineTruck, title: "Baked fresh, delivered", text: "We bake the day before, send you a photo, and deliver across Karachi or you pick up." },
];

const DEMO_DESIGNS = [
  { styleId: "buttercream", weightLb: 2, colours: ["#F3D6D3", "#B4506A"], finish: "rosettes", topper: "butterflies", messageOnBoard: "Happy Birthday" },
  { styleId: "cream", weightLb: 3, colours: ["#6E4636", "#3B2219"], finish: "drip", topper: "chocolates", messageOnBoard: "HBD Hamza" },
  { styleId: "tiered", weightLb: 6, colours: ["#FBF6F0", "#D2AD67"], finish: "smooth", topper: "flowers", messageOnBoard: "Qubool Hai" },
  { styleId: "fondant", weightLb: 3, colours: ["#CFE3EC", "#7DA7C2"], finish: "ruffles", topper: "candles", messageOnBoard: "Ali turns 1" },
];

// Real cakes shown under the hero, so the styled photo above sits next to
// Khansa's actual work.
const RECENT = [
  { slug: "pink-butterfly-garden", name: "Pink Butterfly Garden" },
  { slug: "unicorn-dream-theme", name: "Unicorn Dream" },
  { slug: "be-mine-bento", name: "Be Mine Bento" },
  { slug: "rose-swirl-cupcakes", name: "Rose Swirl Cupcakes" },
];

function Hero() {
  const reduce = useReducedMotion();
  const ease = [0.22, 1, 0.36, 1];
  const rise = (delay) => (reduce ? {} : { initial: { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay, ease } });

  return (
    <section className="relative -mt-[var(--header-h)] overflow-hidden bg-cream">
      {/* Photo: full-bleed behind the copy on large screens, a portrait crop on top on phones. */}
      <motion.picture
        className="relative block h-[62vh] max-h-[560px] supports-[height:1svh]:h-[62svh] min-h-[380px] lg:absolute lg:inset-0 lg:h-auto lg:max-h-none"
        initial={reduce ? false : { opacity: 0, scale: 1.04 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.6, ease }}
      >
        <source media="(min-width: 1024px)" srcSet="/images/hero/hero-wide.webp" width="1536" height="864" />
        <img
          src="/images/hero/hero-portrait.webp"
          width="691"
          height="864"
          alt="Vintage buttercream cake with pink piping, red satin bows and pastel butterflies on a gold board"
          fetchpriority="high"
          className="h-full w-full object-cover object-center lg:object-[70%_center]"
        />
      </motion.picture>
      {/* Cream wash so the copy reads over the photo. */}
      <div className="pointer-events-none absolute inset-x-0 top-[calc(max(380px,min(62vh,560px))-7rem)] supports-[height:1svh]:top-[calc(max(380px,min(62svh,560px))-7rem)] h-28 bg-gradient-to-t from-cream via-cream/70 to-transparent lg:hidden" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-cream via-cream/85 to-transparent lg:block lg:via-[38%] lg:to-[62%]" aria-hidden="true" />

      <div className="container-page relative -mt-6 pb-12 sm:pb-16 lg:mt-0 lg:flex lg:min-h-[min(88vh,780px)] lg:items-center lg:pb-24 lg:pt-[calc(var(--header-h)+24px)]">
        <div className="max-w-xl lg:max-w-[640px]">
          <motion.p {...rise(0.2)} className="eyebrow flex items-center gap-3">
            <span className="h-px w-8 bg-rose-400" /> Home bakery · Karachi
          </motion.p>
          <motion.h1 {...rise(0.3)} className="mt-5 text-display-xl text-cocoa-800 lg:text-[5.4rem]">
            Baked at home,
            <span className="script mt-1 block text-[0.82em] leading-[1.15]">made to remember.</span>
          </motion.h1>
          <motion.p {...rise(0.45)} className="mt-6 max-w-md text-[16px] leading-relaxed text-cocoa-600">
            Custom theme cakes, bento cakes, cupcakes and the fudgiest brownies, hand-made by Khansa for birthdays, nikkahs, Eid and every milestone in between.
          </motion.p>
          <motion.div {...rise(0.55)} className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Link to="/custom-cake" className="btn-primary group w-full px-7 py-4 sm:w-auto">
              Design your cake <HiArrowRight className="transition-transform group-hover:translate-x-1" />
            </Link>
            <Link to="/menu" className="btn-outline w-full bg-cream/60 px-7 py-4 backdrop-blur sm:w-auto">
              Browse the menu
            </Link>
          </motion.div>
          <motion.div {...rise(0.7)} className="mt-10">
            <p className="text-[11px] font-medium uppercase tracking-[.2em] text-cocoa-500">Recently baked by Khansa</p>
            <div className="mt-3 flex items-center gap-2.5 sm:gap-3">
              {RECENT.map((c) => (
                <Link key={c.slug} to={`/cakes/${c.slug}`} title={c.name} className="group relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl border-2 border-white shadow-soft min-[360px]:h-14 min-[360px]:w-14 sm:h-16 sm:w-16">
                  <img src={`/images/hero/thumbs/${c.slug}.webp`} alt={c.name} width="176" height="176" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-110" />
                </Link>
              ))}
              <Link to="/gallery" className="ml-1 inline-flex shrink-0 items-center gap-1 text-sm font-medium text-cocoa-700 hover:text-rose-600">
                Gallery <HiArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </motion.div>
          <motion.p {...rise(0.8)} className="mt-8 text-xs tracking-wide text-cocoa-500">
            100% halal · Delivery across Karachi · Order 24 hours ahead
          </motion.p>
        </div>
      </div>
      <Scallop color="#FBF6F0" className="absolute bottom-0 left-0 hidden lg:block" flip />
    </section>
  );
}

function Featured() {
  const [products, setProducts] = useState(null);
  useEffect(() => {
    api.get("/products", { params: { sort: "featured", limit: 8 } }).then(({ data }) => setProducts(data.products)).catch(() => setProducts([]));
  }, []);
  return (
    <section className="container-page py-16 sm:py-20 lg:py-28">
      <div className="flex flex-col items-start justify-between gap-5 md:flex-row md:items-end">
        <SectionHeading align="left" eyebrow="The signature collection" title="Cakes our families" script="keep coming back for" />
        <Reveal>
          <Link to="/menu" className="link-underline inline-flex items-center gap-2 text-sm font-medium text-cocoa-800">
            See the full menu <HiArrowRight />
          </Link>
        </Reveal>
      </div>
      <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:mt-14 sm:gap-x-6 md:grid-cols-4">
        {products
          ? products.map((p, i) => (
              <div key={p._id} className={i >= 4 ? "hidden md:block" : undefined}>
                <ProductCard product={p} index={i} />
              </div>
            ))
          : Array.from({ length: 4 }, (_, i) => <ProductSkeleton key={i} />)}
      </div>
    </section>
  );
}

function DesignTeaser() {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % DEMO_DESIGNS.length), 3200);
    return () => clearInterval(t);
  }, [reduce]);
  return (
    <section className="relative overflow-hidden bg-cocoa-800 py-20 text-cream sm:py-24 lg:py-32">
      <Scallop color="#FBF6F0" className="absolute left-0 top-0" />
      <div className="pointer-events-none absolute -left-32 top-1/3 h-96 w-96 rounded-full bg-rose-500/20 blur-3xl" />
      <div className="container-page relative grid items-center gap-10 sm:gap-14 lg:grid-cols-2">
        <Reveal className="order-2 lg:order-1">
          <div className="relative mx-auto max-w-[460px]">
            <div className="absolute inset-8 rounded-full border border-dashed border-gold-400/30" />
            <AnimatePresence mode="wait">
              <motion.div key={i} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.6 }}>
                <CakePreview spec={DEMO_DESIGNS[i]} glow={false} className="w-full drop-shadow-2xl" />
              </motion.div>
            </AnimatePresence>
            <div className="mt-2 flex justify-center gap-2" aria-hidden="true">
              {DEMO_DESIGNS.map((_, n) => (
                <span key={n} className={`h-1.5 rounded-full transition-all duration-500 ${n === i ? "w-6 bg-gold-400" : "w-1.5 bg-cream/25"}`} />
              ))}
            </div>
          </div>
        </Reveal>
        <div className="order-1 lg:order-2">
          <Reveal>
            <p className="eyebrow text-gold-300">The cake builder</p>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mt-3 text-display-lg text-cream">
              Dream it up. <em className="accent text-blush-200">We'll bake it.</em>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-6 max-w-md text-cream/70">
              Choose a style, size and flavour, play with colours, toppers and your message, and watch your cake come together with a live price. Attach a reference photo and Khansa takes it from there.
            </p>
          </Reveal>
          <Reveal delay={0.15}>
            <ul className="mt-8 grid max-w-md grid-cols-2 gap-3 text-sm text-cream/80">
              {["Classic cream", "Vintage buttercream", "Fondant theme", "Photo print", "Tiered", "Eggless option"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-gold-400" /> {t}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.2}>
            <Link to="/custom-cake" className="btn mt-8 bg-cream px-7 py-4 text-cocoa-900 hover:bg-gold-300 sm:mt-10">
              Start designing <HiArrowRight />
            </Link>
          </Reveal>
        </div>
      </div>
      <Scallop color="#FBF6F0" flip className="absolute bottom-0 left-0" />
    </section>
  );
}

function Occasions() {
  return (
    <section className="container-page py-16 sm:py-20 lg:py-28">
      <SectionHeading eyebrow="Shop by occasion" title="Something sweet for" script="every chapter">
        Pakistani celebrations are big, loud and full of love. Our cakes are made to match.
      </SectionHeading>
      <div className="mt-10 grid grid-cols-2 gap-3 sm:mt-14 sm:gap-5 lg:grid-cols-3">
        {OCCASIONS.map((o, i) => (
          <Reveal key={o.id} delay={(i % 3) * 0.06}>
            <Link to={`/menu?occasion=${o.id}`} className="group relative block aspect-[4/5] overflow-hidden rounded-[28px] sm:aspect-[5/4]">
              <Img src={o.img} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.4s] ease-out group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-cocoa-900/75 via-cocoa-900/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 min-[400px]:p-5 sm:p-7">
                <h3 className="font-display text-[1.35rem] leading-tight text-cream min-[400px]:text-2xl sm:text-3xl">{o.title}</h3>
                <p className="mt-1 hidden text-sm text-cream/75 sm:block">{o.note}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[.18em] text-gold-200 transition-all group-hover:gap-3">
                  Explore <HiArrowRight />
                </span>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section className="bg-blush-50 py-16 sm:py-24 lg:py-28">
      <div className="container-page">
        <SectionHeading eyebrow="How ordering works" title="From your idea" script="to your table" />
        <ol className="relative mt-12 grid gap-6 md:mt-16 md:grid-cols-4 md:gap-6">
          <div className="absolute left-0 right-0 top-8 hidden h-px bg-[linear-gradient(90deg,transparent,theme(colors.gold.400)_15%,theme(colors.gold.400)_85%,transparent)] opacity-50 md:block" aria-hidden="true" />
          {STEPS.map((s, i) => (
            <Reveal as="li" key={s.title} delay={i * 0.1} className="relative flex items-start gap-4 md:block md:text-center">
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-gold-300 bg-cream text-rose-500 shadow-soft md:mx-auto md:h-16 md:w-16">
                <s.icon className="h-6 w-6" />
                <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-cocoa-800 text-[11px] font-medium text-cream">{i + 1}</span>
              </div>
              <div>
                <h3 className="text-xl md:mt-6 md:text-2xl">{s.title}</h3>
                <p className="mt-1 text-sm text-cocoa-500 md:mx-auto md:mt-2 md:max-w-[260px]">{s.text}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Testimonials() {
  const [data, setData] = useState(null);
  useEffect(() => {
    api.get("/store/testimonials").then(({ data }) => setData(data)).catch(() => setData({ reviews: [] }));
  }, []);
  if (data && data.reviews.length === 0) return null;
  const reviews = (data?.reviews || []).slice(0, 3);
  return (
    <section className="container-page py-16 sm:py-20 lg:py-28">
      <SectionHeading eyebrow="Kind words" title="Made with love," script="shared with love">
        {data?.count > 0 && (
          <span className="inline-flex items-center gap-2">
            <Stars value={data.average} /> {data.average} average from {data.count} reviews
          </span>
        )}
      </SectionHeading>
      <div className="mt-10 grid gap-5 sm:mt-14 md:grid-cols-3">
        {reviews.map((r, i) => (
          <Reveal key={r._id} delay={i * 0.08}>
            <figure className="card h-full p-6 sm:p-7">
              <Stars value={r.rating} />
              <blockquote className="mt-4 font-display text-[19px] leading-snug text-cocoa-700 sm:text-[21px]">“{r.comment}”</blockquote>
              <figcaption className="mt-5 flex items-center gap-3 text-sm">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blush-200 font-display text-lg text-rose-600">{r.name[0]}</span>
                <span>
                  <span className="block font-medium text-cocoa-800">{r.name}</span>
                  {r.occasion && <span className="text-xs text-cocoa-400">{r.occasion}</span>}
                </span>
              </figcaption>
            </figure>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function MeetKhansa() {
  return (
    <section className="container-page py-16 sm:py-24 lg:py-28">
      <div className="grid items-center gap-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
        <Reveal>
          <div className="relative mx-auto max-w-[300px] sm:max-w-md">
            <img src="/images/brand/logo-round.webp" alt="Cake By Khansa logo" className="w-full rounded-full shadow-lift" loading="lazy" />
            <img src="/images/cakes/rosette-garden.webp" alt="" className="absolute -bottom-14 right-2 w-28 rotate-6 rounded-3xl border-[6px] border-white shadow-lift sm:w-36" loading="lazy" />
          </div>
        </Reveal>
        <div>
          <SectionHeading align="left" eyebrow="Meet the baker" title="Hi, I'm" script="Khansa" />
          <Reveal delay={0.1}>
            <div className="prose-cake mt-6 max-w-xl text-cocoa-500">
              <p>What started as birthday cakes for family turned into a little home studio in Karachi, and a lot of very happy WhatsApp messages. Every cake is baked to order in my own kitchen, decorated by hand, and boxed with a ribbon like it's going to my own family.</p>
              <p>I love the details: the tiny fondant cars, the lambeth bows, the Urdu lettering on a nikkah cake. Tell me about your celebration and let's make something you'll remember.</p>
            </div>
          </Reveal>
          <Reveal delay={0.15}>
            <p className="script mt-6 text-5xl">Khansa</p>
            <Link to="/about" className="link-underline mt-6 inline-flex items-center gap-2 text-sm font-medium text-cocoa-800">
              Read our story <HiArrowRight />
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

// Placeholder contact details (from the starting settings) never go to Google.
const isRealPhone = (p) => p && !/0000000/.test(p);

function bakerySchema(config) {
  const origin = window.location.origin;
  const b = config?.brand;
  if (!b) return undefined;
  return {
    "@context": "https://schema.org",
    "@type": "Bakery",
    "@id": `${origin}/#bakery`,
    name: b.name,
    description: b.tagline,
    url: `${origin}/`,
    image: [`${origin}/og-image.jpg`, `${origin}/images/cakes/vintage-bow.webp`],
    logo: `${origin}/icon-512.png`,
    ...(isRealPhone(b.phone) ? { telephone: b.phone } : {}),
    address: { "@type": "PostalAddress", addressLocality: b.city, addressRegion: "Sindh", addressCountry: "PK", streetAddress: b.area },
    areaServed: { "@type": "City", name: b.city },
    priceRange: "Rs. 1,000 – 15,000",
    servesCuisine: ["Cakes", "Cupcakes", "Brownies", "Desserts"],
    currenciesAccepted: "PKR",
    paymentAccepted: (config.payment?.methods || []).map((m) => m.label).join(", "),
    sameAs: [b.instagram && `https://www.instagram.com/${b.instagram}`, b.tiktok && `https://www.tiktok.com/@${b.tiktok}`].filter(Boolean),
  };
}

export default function Home() {
  const config = useConfig();
  useSeo({
    description: "Custom theme cakes, bento cakes, cupcakes and brownies, baked at home in Karachi by Khansa. Design your cake online and order for delivery or pickup.",
    jsonLd: bakerySchema(config),
  });
  return (
    <>
      <Hero />
      <Featured />
      <Occasions />
      <DesignTeaser />
      <HowItWorks />
      <Testimonials />
      <MeetKhansa />
    </>
  );
}
