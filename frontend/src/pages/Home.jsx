import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform, useReducedMotion, AnimatePresence } from "framer-motion";
import { HiArrowRight, HiPause, HiPlay, HiOutlineSparkles, HiOutlineCalendarDays, HiOutlineCreditCard, HiOutlineTruck, HiStar } from "react-icons/hi2";
import { Reveal, SectionHeading, Scallop, Stars, Sprinkles, Img, CakeMark } from "../components/ui";
import ProductCard, { ProductSkeleton } from "../components/product/ProductCard";
import Reels from "../components/product/Reels";
import CakePreview from "../components/builder/CakePreview";
import api from "../lib/api";
import { useConfig, useSeo } from "../hooks";
import gallery from "../data/gallery.json";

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

const MARQUEE = ["Birthdays", "Nikkah", "Mehndi & Mayun", "Bride to Be", "Eid Boxes", "Anniversaries", "Baby Showers", "Aqiqa", "Umrah Mubarak", "Corporate", "Just Because"];

const DEMO_DESIGNS = [
  { styleId: "buttercream", weightLb: 2, colours: ["#F3D6D3", "#B4506A"], finish: "rosettes", topper: "butterflies", messageOnBoard: "Happy Birthday" },
  { styleId: "cream", weightLb: 3, colours: ["#6E4636", "#3B2219"], finish: "drip", topper: "chocolates", messageOnBoard: "HBD Hamza" },
  { styleId: "tiered", weightLb: 6, colours: ["#FBF6F0", "#D2AD67"], finish: "smooth", topper: "flowers", messageOnBoard: "Qubool Hai" },
  { styleId: "fondant", weightLb: 3, colours: ["#CFE3EC", "#7DA7C2"], finish: "ruffles", topper: "candles", messageOnBoard: "Ali turns 1" },
];

function RotatingBadge() {
  return (
    <div className="absolute -left-6 top-10 z-20 hidden h-32 w-32 items-center justify-center rounded-full bg-cream shadow-lift sm:flex lg:-left-12">
      <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full motion-safe:animate-spin-slow" aria-hidden="true">
        <defs>
          <path id="badge-circle" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" />
        </defs>
        <text fontSize="10.5" letterSpacing="3.4" fill="#6E5A4F" fontFamily="Poppins">
          <textPath href="#badge-circle">FRESHLY BAKED ✦ MADE TO ORDER ✦ HALAL ✦</textPath>
        </text>
      </svg>
      <CakeMark className="h-12 w-12" />
    </div>
  );
}

function Hero() {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const yBig = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 90]);
  const ySmall = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -60]);
  const words = ["Baked", "at", "home,"];

  return (
    <section ref={ref} className="grain relative -mt-[var(--header-h)] overflow-hidden bg-gradient-to-b from-blush-100 via-blush-50 to-cream pt-[var(--header-h)]">
      <Sprinkles />
      <div className="pointer-events-none absolute -right-40 top-10 h-[620px] w-[620px] rounded-full bg-blush-200/50 blur-3xl" />
      <div className="container-page relative grid items-center gap-12 pb-20 pt-10 lg:grid-cols-[1.05fr_1fr] lg:gap-6 lg:pb-28 lg:pt-14">
        <div className="relative z-10">
          <Reveal>
            <p className="eyebrow flex items-center gap-3">
              <span className="h-px w-8 bg-rose-400" /> Home bakery · Karachi
            </p>
          </Reveal>
          <h1 className="mt-6 text-display-xl text-cocoa-800">
            {words.map((w, i) => (
              <motion.span key={w} className="mr-[0.22em] inline-block" initial={reduce ? false : { opacity: 0, y: 40, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.9, delay: 0.15 + i * 0.1, ease: [0.22, 1, 0.36, 1] }}>
                {w}
              </motion.span>
            ))}
            <motion.span className="script mt-1 block text-[1.08em] leading-[1.05]" initial={reduce ? false : { opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1.1, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}>
              made to remember.
            </motion.span>
          </h1>
          <Reveal delay={0.7}>
            <p className="mt-7 max-w-lg text-[16px] leading-relaxed text-cocoa-500">
              Custom theme cakes, dreamy bento cakes, cupcakes and the fudgiest brownies, hand-made by Khansa for birthdays, nikkahs, Eid and every little milestone in between.
            </p>
          </Reveal>
          <Reveal delay={0.8}>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link to="/custom-cake" className="btn-primary group px-7 py-4">
                Design your cake <HiArrowRight className="transition-transform group-hover:translate-x-1" />
              </Link>
              <Link to="/menu" className="btn-outline px-7 py-4">
                Browse the menu
              </Link>
            </div>
          </Reveal>
          <Reveal delay={0.9}>
            <dl className="mt-12 flex flex-wrap gap-x-10 gap-y-4 text-sm">
              <div>
                <dt className="flex items-center gap-1 font-display text-3xl text-cocoa-800">
                  100+ <HiStar className="h-5 w-5 text-gold-500" />
                </dt>
                <dd className="text-xs text-cocoa-400">cakes in our gallery</dd>
              </div>
              <div>
                <dt className="font-display text-3xl text-cocoa-800">100%</dt>
                <dd className="text-xs text-cocoa-400">halal · no gelatin</dd>
              </div>
              <div>
                <dt className="font-display text-3xl text-cocoa-800">14+</dt>
                <dd className="text-xs text-cocoa-400">areas across Karachi</dd>
              </div>
            </dl>
          </Reveal>
        </div>

        <div className="relative mx-auto w-full max-w-[520px]">
          <motion.div style={{ y: yBig }} className="relative">
            <div className="dotted-ring absolute -inset-6 rounded-arch opacity-40 [mask-image:radial-gradient(closest-side,transparent_88%,#000_89%)]" />
            <motion.div initial={reduce ? false : { clipPath: "inset(100% 0 0 0 round 999px 999px 24px 24px)" }} animate={{ clipPath: "inset(0% 0 0 0 round 999px 999px 24px 24px)" }} transition={{ duration: 1.4, delay: 0.2, ease: [0.65, 0, 0.35, 1] }} className="overflow-hidden rounded-arch border-[10px] border-white shadow-lift">
              <img src="/images/cakes/vintage-bow.webp" alt="Vintage bow cake with pink lambeth piping and a gold Happy Birthday topper" fetchpriority="high" className="aspect-[4/5] w-full object-cover" />
            </motion.div>
          </motion.div>
          <RotatingBadge />
          <motion.div style={{ y: ySmall }} initial={reduce ? false : { opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1, delay: 0.9 }} className="absolute -bottom-8 -right-2 z-20 w-40 overflow-hidden rounded-full border-[6px] border-white shadow-lift sm:w-48 lg:-right-10">
            <img src="/images/cakes/be-mine-bento.webp" alt="Be Mine bento cake" className="aspect-square w-full object-cover" />
          </motion.div>
          <motion.div initial={reduce ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 1.2 }} className="absolute -left-2 bottom-16 z-20 hidden items-center gap-3 rounded-2xl bg-cream/95 p-3 pr-5 shadow-lift backdrop-blur sm:flex lg:-left-16">
            <img src="/images/cakes/brownie-gift-box.webp" alt="" className="h-12 w-12 rounded-xl object-cover" />
            <div className="leading-tight">
              <p className="text-[11px] text-cocoa-400">Bestseller</p>
              <p className="font-display text-lg text-cocoa-800">Fudgy brownie box</p>
            </div>
          </motion.div>
        </div>
      </div>
      <Scallop color="#FBF6F0" className="absolute bottom-0 left-0" flip />
    </section>
  );
}

function OccasionMarquee() {
  const [paused, setPaused] = useState(false);
  const items = [...MARQUEE, ...MARQUEE];
  return (
    <section className={`relative border-y border-cocoa-800/[.06] bg-cream py-5 ${paused ? "marquee-paused" : ""}`} aria-label="Occasions we bake for">
      <div className="overflow-hidden">
        <div className="marquee-track flex w-max gap-10 whitespace-nowrap">
          {items.map((t, i) => (
            <span key={i} className="flex items-center gap-10 font-display text-2xl italic text-cocoa-500 sm:text-3xl" aria-hidden={i >= MARQUEE.length}>
              {t} <span className="text-base not-italic text-gold-400">✦</span>
            </span>
          ))}
        </div>
      </div>
      <button onClick={() => setPaused((p) => !p)} className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-cream text-cocoa-500 shadow-soft hover:text-cocoa-900" aria-label={paused ? "Play scrolling text" : "Pause scrolling text"}>
        {paused ? <HiPlay className="h-3.5 w-3.5" /> : <HiPause className="h-3.5 w-3.5" />}
      </button>
    </section>
  );
}

function Featured() {
  const [products, setProducts] = useState(null);
  useEffect(() => {
    api.get("/products", { params: { sort: "featured", limit: 8 } }).then(({ data }) => setProducts(data.products)).catch(() => setProducts([]));
  }, []);
  return (
    <section className="container-page py-24 lg:py-32">
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <SectionHeading align="left" eyebrow="The signature collection" title="Cakes our families" script="keep coming back for" />
        <Reveal>
          <Link to="/menu" className="link-underline inline-flex items-center gap-2 text-sm font-medium text-cocoa-800">
            See the full menu <HiArrowRight />
          </Link>
        </Reveal>
      </div>
      <div className="mt-14 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
        {products ? products.map((p, i) => <ProductCard key={p._id} product={p} index={i} />) : Array.from({ length: 8 }, (_, i) => <ProductSkeleton key={i} />)}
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
    <section className="relative overflow-hidden bg-cocoa-800 py-24 text-cream lg:py-32">
      <Scallop color="#FBF6F0" className="absolute left-0 top-0" />
      <div className="pointer-events-none absolute -left-32 top-1/3 h-96 w-96 rounded-full bg-rose-500/20 blur-3xl" />
      <div className="container-page relative grid items-center gap-14 lg:grid-cols-2">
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
              Dream it up. <span className="script block text-blush-200">We'll bake it.</span>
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
            <Link to="/custom-cake" className="btn mt-10 bg-cream px-7 py-4 text-cocoa-900 hover:bg-gold-300">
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
    <section className="container-page py-24 lg:py-32">
      <SectionHeading eyebrow="Shop by occasion" title="Something sweet for" script="every chapter">
        Pakistani celebrations are big, loud and full of love. Our cakes are made to match.
      </SectionHeading>
      <div className="mt-14 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
        {OCCASIONS.map((o, i) => (
          <Reveal key={o.id} delay={(i % 3) * 0.06}>
            <Link to={`/menu?occasion=${o.id}`} className="group relative block aspect-[4/5] overflow-hidden rounded-[28px] sm:aspect-[5/4]">
              <Img src={o.img} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.4s] ease-out group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-cocoa-900/75 via-cocoa-900/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
                <h3 className="font-display text-2xl text-cream sm:text-3xl">{o.title}</h3>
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
    <section className="bg-blush-50 py-24 lg:py-28">
      <div className="container-page">
        <SectionHeading eyebrow="How ordering works" title="From your idea" script="to your table" />
        <ol className="relative mt-16 grid gap-10 md:grid-cols-4 md:gap-6">
          <div className="absolute left-0 right-0 top-8 hidden h-px bg-[linear-gradient(90deg,transparent,theme(colors.gold.400)_15%,theme(colors.gold.400)_85%,transparent)] opacity-50 md:block" aria-hidden="true" />
          {STEPS.map((s, i) => (
            <Reveal as="li" key={s.title} delay={i * 0.1} className="relative text-center">
              <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-gold-300 bg-cream text-rose-500 shadow-soft">
                <s.icon className="h-6 w-6" />
                <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-cocoa-800 text-[11px] font-medium text-cream">{i + 1}</span>
              </div>
              <h3 className="mt-6 text-2xl">{s.title}</h3>
              <p className="mx-auto mt-2 max-w-[260px] text-sm text-cocoa-500">{s.text}</p>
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
  const reviews = data?.reviews || [];
  return (
    <section className="container-page py-24 lg:py-32">
      <SectionHeading eyebrow="Kind words" title="Made with love," script="shared with love">
        {data?.count > 0 && (
          <span className="inline-flex items-center gap-2">
            <Stars value={data.average} /> {data.average} average from {data.count} reviews
          </span>
        )}
      </SectionHeading>
      <div className="mt-14 columns-1 gap-5 sm:columns-2 lg:columns-3">
        {reviews.map((r, i) => (
          <Reveal key={r._id} delay={(i % 3) * 0.08} className="mb-5 break-inside-avoid">
            <figure className="card p-7">
              <Stars value={r.rating} />
              <blockquote className="mt-4 font-display text-[21px] leading-snug text-cocoa-700">“{r.comment}”</blockquote>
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

function GalleryTeaser() {
  const picks = [81, 37, 89, 86, 23, 55, 94, 5].map((i) => gallery[i]).filter(Boolean);
  return (
    <section className="container-page pb-24">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {picks.map((g, i) => (
          <Reveal key={g.src} delay={(i % 4) * 0.06} className={i === 0 || i === 5 ? "row-span-2" : ""}>
            <Link to="/gallery" className="group block h-full overflow-hidden rounded-3xl bg-blush-100">
              <Img src={g.src} alt="A cake by Khansa" className={`h-full w-full object-cover transition-transform duration-[1.2s] group-hover:scale-105 ${i === 0 || i === 5 ? "aspect-[3/5]" : "aspect-square"}`} />
            </Link>
          </Reveal>
        ))}
      </div>
      <div className="mt-10 text-center">
        <Link to="/gallery" className="btn-outline">
          See 100+ cakes in the gallery
        </Link>
      </div>
    </section>
  );
}

function MeetKhansa() {
  return (
    <section className="container-page py-24 lg:py-28">
      <div className="grid items-center gap-14 lg:grid-cols-[0.9fr_1.1fr]">
        <Reveal>
          <div className="relative mx-auto max-w-md">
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

function ClassesBand() {
  return (
    <section className="container-page">
      <Reveal>
        <div className="grain relative overflow-hidden rounded-[36px] bg-gradient-to-br from-blush-200 via-blush-100 to-cream px-8 py-14 sm:px-14">
          <Sprinkles />
          <div className="relative grid items-center gap-8 md:grid-cols-[1.4fr_1fr]">
            <div>
              <p className="eyebrow">Baking classes</p>
              <h2 className="mt-3 text-display-md">
                Learn to bake <span className="script">like a pro</span>
              </h2>
              <p className="mt-4 max-w-lg text-cocoa-500">Small, hands-on classes at the studio: cake basics, bento & vintage piping, fondant figurines and brownie boxes you can sell.</p>
            </div>
            <div className="flex md:justify-end">
              <Link to="/classes" className="btn-primary px-7 py-4">
                See upcoming classes <HiArrowRight />
              </Link>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export default function Home() {
  const config = useConfig();
  useSeo({ description: "Custom theme cakes, bento cakes, cupcakes and brownies, baked at home in Karachi by Khansa. Design your cake online and order for delivery or pickup." });
  return (
    <>
      <Hero />
      <OccasionMarquee />
      <Featured />
      <DesignTeaser />
      <Occasions />
      <HowItWorks />
      <section className="py-24 lg:py-28">
        <div className="container-page">
          <SectionHeading eyebrow="From the kitchen" title="Little moments" script="behind the cakes" />
          <div className="mt-14">
            <Reels instagram={config?.brand?.instagram} />
          </div>
        </div>
      </section>
      <Testimonials />
      <GalleryTeaser />
      <MeetKhansa />
      <ClassesBand />
    </>
  );
}
