import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { HiArrowLeft, HiArrowRight, HiCheck, HiMinus, HiPlus, HiOutlinePhoto, HiXMark, HiOutlineUserGroup, HiOutlineArrowPath } from "react-icons/hi2";
import { FaWhatsapp } from "react-icons/fa6";
import CakePreview from "../components/builder/CakePreview";
import MessageIdeas from "../components/product/MessageIdeas";
import { Field, PageLoader, Spinner } from "../components/ui";
import api, { assetUrl, errorMessage, uploadImage } from "../lib/api";
import { addToCart, openCart } from "../store/slices";
import { cls, rs } from "../lib/format";
import { customCakeMessage, waLink } from "../lib/whatsapp";
import { useConfig, useDebounced, useSeo } from "../hooks";

const STEPS = ["Occasion", "Style", "Size", "Flavour", "Design", "Message"];

const STYLE_IMAGES = {
  cream: "/images/cakes/qubool-hai-nikkah.webp",
  buttercream: "/images/cakes/vintage-bow.webp",
  fondant: "/images/cakes/little-racer-theme.webp",
  photo: "/images/cakes/photo-print-cake.webp",
  tiered: "/images/cakes/bride-to-be-gold.webp",
};

const PALETTES = [
  { name: "Blush & rose", colours: ["#F3D6D3", "#B4506A"] },
  { name: "Ivory & gold", colours: ["#FBF6F0", "#D2AD67"] },
  { name: "Chocolate", colours: ["#6E4636", "#3B2219"] },
  { name: "Lavender", colours: ["#DCCDEB", "#8E6FB5"] },
  { name: "Baby blue", colours: ["#CFE3EC", "#5D8DB0"] },
  { name: "Mint", colours: ["#D3EADF", "#5E9C7F"] },
  { name: "Sunshine", colours: ["#F7E08C", "#D9A21B"] },
  { name: "Ruby", colours: ["#F2D2D2", "#9B1C31"] },
  { name: "Peach", colours: ["#F6CDB6", "#D8775A"] },
  { name: "Noir & gold", colours: ["#2C2626", "#D2AD67"] },
];

const FINISHES = [
  ["smooth", "Smooth"],
  ["drip", "Drip"],
  ["ruffles", "Ruffles"],
  ["rosettes", "Rosettes"],
  ["naked", "Semi-naked"],
];

const TOPPERS = [
  ["none", "None"],
  ["flowers", "Flowers"],
  ["butterflies", "Butterflies"],
  ["fruit", "Berries"],
  ["chocolates", "Chocolates"],
  ["acrylic", "Script topper"],
  ["candles", "Candles"],
];

const SHAPES = [
  ["round", "Round"],
  ["square", "Square"],
  ["heart", "Heart"],
];

const DRAFT_KEY = "cbk_custom_draft";
const blank = { occasion: "", styleId: "", weightLb: 2, shape: "round", flavourId: "", eggless: false, colours: PALETTES[0].colours, finish: "smooth", topper: "none", figurines: 0, theme: "", referenceImages: [], messageOnCake: "", messageOnBoard: "", notes: "" };

const loadDraft = () => {
  try {
    return { ...blank, ...JSON.parse(localStorage.getItem(DRAFT_KEY) || "{}") };
  } catch {
    return blank;
  }
};

const weightForGuests = (guests) => Math.max(1, Math.round((guests / 7) * 2) / 2);

function StepPill({ index, label, step, setStep, done }) {
  const active = index === step;
  const ref = useRef(null);
  // Keep the current step in view in the sideways-scrolling row on phones.
  useEffect(() => {
    const el = ref.current;
    const row = el?.parentElement;
    if (!active || !row || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({ left: el.offsetLeft - row.offsetLeft - (row.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);
  return (
    <button ref={ref} onClick={() => setStep(index)} className={cls("flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs transition", active ? "bg-cocoa-800 text-cream" : done ? "text-cocoa-700 hover:bg-blush-100" : "text-cocoa-400 hover:bg-blush-100")} aria-current={active ? "step" : undefined}>
      <span className={cls("flex h-5 w-5 items-center justify-center rounded-full text-[10px]", active ? "bg-cream text-cocoa-900" : done ? "bg-rose-500 text-white" : "border border-cocoa-800/20")}>{done && !active ? <HiCheck /> : index + 1}</span>
      {label}
    </button>
  );
}

function OptionCard({ on, onClick, children, className = "" }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} className={cls("relative rounded-2xl border p-4 text-left transition", on ? "border-cocoa-800 bg-white shadow-soft ring-1 ring-cocoa-800" : "border-cocoa-800/10 bg-white/60 hover:border-cocoa-800/40", className)}>
      {on && (
        <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-cocoa-800 text-cream">
          <HiCheck className="h-3 w-3" />
        </span>
      )}
      {children}
    </button>
  );
}

export default function CustomCake() {
  const config = useConfig();
  const dispatch = useDispatch();
  const busy = useSelector((s) => s.cart.busy);
  const [spec, setSpec] = useState(loadDraft);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [guests, setGuests] = useState(12);
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [addons, setAddons] = useState([]);
  const stepsTop = useRef(null);
  useSeo({ title: "Design your cake", description: "Design a custom cake online: choose the style, size, flavour, colours, topper and message, see a live price and order for delivery in Karachi." });

  const set = (patch) => setSpec((s) => ({ ...s, ...patch }));
  const style = config?.styles.find((s) => s.id === spec.styleId);
  const flavour = config?.flavours.find((f) => f.id === spec.flavourId);
  const occasion = config?.occasions.find((o) => o.id === spec.occasion);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(spec));
    } catch {
      /* ignore */
    }
  }, [spec]);

  // Keep the weight valid for the chosen style.
  useEffect(() => {
    if (style && spec.weightLb < style.minLb) set({ weightLb: style.minLb });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [style?.id]);

  const debounced = useDebounced(spec, 350);
  useEffect(() => {
    if (!debounced.styleId || !debounced.flavourId) {
      setQuote(null);
      return;
    }
    let live = true;
    api
      .post("/store/custom-quote", debounced)
      .then(({ data }) => {
        if (!live) return;
        setQuote(data);
        setQuoteError("");
      })
      .catch((e) => live && setQuoteError(errorMessage(e)));
    return () => {
      live = false;
    };
  }, [debounced]);

  const estimate = useMemo(() => {
    if (!config) return 0;
    const s = style || config.styles[0];
    return s.pricePerLb * Math.max(spec.weightLb, s.minLb);
  }, [config, style, spec.weightLb]);

  if (!config) return <PageLoader />;

  const complete = [Boolean(spec.occasion), Boolean(style), spec.weightLb >= (style?.minLb || 1), Boolean(flavour), true, true];
  const canNext = complete[step];
  const go = (n) => {
    setDir(n > step ? 1 : -1);
    setStep(n);
    // Bring the new step's options into view. Scrolling to the page top put
    // phones back on the preview, with the options a long scroll below.
    const el = stepsTop.current;
    if (!el) return;
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 76;
    const top = el.getBoundingClientRect().top + window.scrollY - header - 12;
    if (top < window.scrollY) window.scrollTo({ top, behavior: "smooth" });
  };

  // Single-choice steps move on by themselves once something is picked.
  const choose = (patch, nextStep) => {
    set(patch);
    setTimeout(() => go(nextStep), 280);
  };

  const onFiles = async (files) => {
    const room = 3 - spec.referenceImages.length;
    const list = [...files].slice(0, room);
    if (!list.length) return;
    setUploading(true);
    try {
      const urls = [];
      for (const f of list) urls.push(await uploadImage(f, { folder: "reference" }));
      set({ referenceImages: [...spec.referenceImages, ...urls] });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setUploading(false);
    }
  };

  const addToBox = async () => {
    const firstMissing = complete.findIndex((c) => !c);
    if (firstMissing !== -1) {
      go(firstMissing);
      toast.error(`Please finish the ${STEPS[firstMissing].toLowerCase()} step`);
      return;
    }
    const res = await dispatch(addToCart({ kind: "custom", custom: spec, addons: addons.map((id) => ({ id, qty: 1 })) }));
    if (res.error) toast.error(res.payload?.message || "Couldn't add your cake");
    else {
      toast.success("Your custom cake is in your box");
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        /* ignore */
      }
      dispatch(openCart());
    }
  };

  const reset = () => {
    setSpec(blank);
    setStep(0);
    setAddons([]);
  };

  const price = quote?.price ?? estimate;
  const addonsTotal = addons.reduce((s, id) => s + (config.addons.find((a) => a.id === id)?.price || 0), 0);
  const tiers = spec.styleId === "tiered" ? (spec.weightLb >= 9 ? 3 : 2) : 1;
  const servesFrom = Math.round(spec.weightLb * 6);
  const servesTo = Math.round(spec.weightLb * 8);

  const panels = [
    // Occasion
    <div key="o">
      <h2 className="text-3xl sm:text-4xl">What are we celebrating?</h2>
      <p className="mt-2 text-sm text-cocoa-500">It helps us suggest designs and the right message.</p>
      <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {config.occasions.map((o) => (
          <OptionCard key={o.id} on={spec.occasion === o.id} onClick={() => choose({ occasion: o.id }, 1)} className="py-5">
            <span className="text-sm font-medium text-cocoa-800">{o.name}</span>
          </OptionCard>
        ))}
      </div>
    </div>,
    // Style
    <div key="s">
      <h2 className="text-3xl sm:text-4xl">Choose a style</h2>
      <p className="mt-2 text-sm text-cocoa-500">The finish sets the look, the price per pound and how much notice we need.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {config.styles.map((s) => (
          <OptionCard key={s.id} on={spec.styleId === s.id} onClick={() => choose({ styleId: s.id, ...(s.id === "fondant" && spec.finish === "rosettes" ? { finish: "smooth" } : {}) }, 2)} className="flex gap-4 p-3">
            <img src={STYLE_IMAGES[s.id] || STYLE_IMAGES.cream} alt="" className="h-24 w-20 shrink-0 rounded-xl object-cover" loading="lazy" />
            <span className="min-w-0 py-1 pr-6">
              <span className="block font-display text-xl text-cocoa-800">{s.name}</span>
              <span className="mt-0.5 block text-xs text-rose-600">
                {rs(s.pricePerLb)}/lb · from {s.minLb} lb · {Math.ceil(s.leadHours / 24)} day{s.leadHours > 24 ? "s" : ""} notice
              </span>
              <span className="mt-1.5 block text-xs leading-relaxed text-cocoa-500">{s.description}</span>
            </span>
          </OptionCard>
        ))}
      </div>
    </div>,
    // Size
    <div key="z">
      <h2 className="text-3xl sm:text-4xl">How many guests?</h2>
      <p className="mt-2 text-sm text-cocoa-500">Slide to your guest count and we'll suggest a size, or set the weight yourself.</p>
      <div className="card mt-6 p-6">
        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-2 text-cocoa-600">
            <HiOutlineUserGroup className="text-rose-500" /> Guests
          </span>
          <span className="font-display text-3xl text-cocoa-800">{guests}</span>
        </div>
        <input
          type="range"
          min="4"
          max="120"
          step="2"
          value={guests}
          onChange={(e) => {
            const g = Number(e.target.value);
            setGuests(g);
            set({ weightLb: Math.max(weightForGuests(g), style?.minLb || 1) });
          }}
          className="mt-4 w-full accent-rose-500"
          aria-label="Number of guests"
        />
        <div className="mt-6 flex items-center justify-between gap-4 border-t border-cocoa-800/10 pt-6">
          <div>
            <p className="field-label mb-0">Weight</p>
            <p className="text-xs text-cocoa-400">
              Serves about {servesFrom}–{servesTo}
              {tiers > 1 && ` · ${tiers} tiers`}
            </p>
          </div>
          <div className="flex items-center rounded-full border border-cocoa-800/15 bg-white">
            <button onClick={() => set({ weightLb: Math.max(style?.minLb || 1, spec.weightLb - 0.5) })} className="p-3 text-cocoa-500 hover:text-cocoa-900" aria-label="Less">
              <HiMinus className="h-4 w-4" />
            </button>
            <span className="w-16 text-center font-display text-2xl tabular-nums">{spec.weightLb} lb</span>
            <button onClick={() => set({ weightLb: Math.min(30, spec.weightLb + 0.5) })} className="p-3 text-cocoa-500 hover:text-cocoa-900" aria-label="More">
              <HiPlus className="h-4 w-4" />
            </button>
          </div>
        </div>
        {style && <p className="mt-3 text-xs text-cocoa-400">{style.name} cakes start at {style.minLb} lb.</p>}
      </div>
      <p className="field-label mt-8">Shape</p>
      <div className="flex flex-wrap gap-2">
        {SHAPES.map(([id, label]) => (
          <button key={id} onClick={() => set({ shape: id })} className={cls("chip px-5 py-2", spec.shape === id && "chip-active")} aria-pressed={spec.shape === id}>
            {label}
            {config.ordering.shapeSurcharge?.[id] ? <span className="opacity-60">+{rs(config.ordering.shapeSurcharge[id])}</span> : null}
          </button>
        ))}
      </div>
      <details className="mt-8 text-sm text-cocoa-500">
        <summary className="cursor-pointer font-medium text-cocoa-700">Serving guide</summary>
        <table className="mt-3 w-full text-left text-xs">
          <tbody>
            {config.servingGuide.map((r) => (
              <tr key={r.weight} className="border-b border-cocoa-800/5">
                <td className="py-2 font-medium text-cocoa-700">{r.weight}</td>
                <td>serves {r.serves}</td>
                <td className="text-cocoa-400">{r.size}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>,
    // Flavour
    <div key="f">
      <h2 className="text-3xl sm:text-4xl">Pick a flavour</h2>
      <p className="mt-2 text-sm text-cocoa-500">Special and premium flavours add a little per pound.</p>
      {["classic", "special", "premium"].map((tier) => {
        const list = config.flavours.filter((f) => f.tier === tier);
        if (!list.length) return null;
        return (
          <div key={tier} className="mt-6">
            <p className="text-[10px] uppercase tracking-[.18em] text-cocoa-400">
              {tier}
              {list[0].surchargePerLb ? ` · +${rs(list[0].surchargePerLb)}/lb` : " · included"}
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {list.map((f) => (
                <OptionCard key={f.id} on={spec.flavourId === f.id} onClick={() => f.available !== false && set({ flavourId: f.id })} className={cls("py-3", f.available === false && "cursor-not-allowed opacity-45")}>
                  <span className="block pr-6 text-sm font-medium text-cocoa-800">
                    {f.name} {f.available === false && <span className="text-xs font-normal text-cocoa-400">· {f.seasonal ? "in season May–Aug" : "unavailable"}</span>}
                  </span>
                  <span className="block text-xs text-cocoa-500">{f.notes}</span>
                </OptionCard>
              ))}
            </div>
          </div>
        );
      })}
      <label className="mt-6 flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-cocoa-800/10 bg-white/70 px-4 py-3">
        <span>
          <span className="block text-sm font-medium text-cocoa-800">Eggless sponge</span>
          <span className="text-xs text-cocoa-400">+{rs(config.ordering.egglessPerLb)}/lb</span>
        </span>
        <input type="checkbox" checked={spec.eggless} onChange={(e) => set({ eggless: e.target.checked })} className="peer sr-only" />
        <span className="relative h-6 w-11 rounded-full bg-cocoa-200 transition peer-checked:bg-rose-500 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
      </label>
    </div>,
    // Design
    <div key="d">
      <h2 className="text-3xl sm:text-4xl">Make it yours</h2>
      <p className="mt-2 text-sm text-cocoa-500">Play with colours and details. The preview is a sketch; Khansa hand-crafts the real thing.</p>
      <p className="field-label mt-6">Colours</p>
      <div className="flex flex-wrap gap-2">
        {PALETTES.map((p) => {
          const on = p.colours.join() === spec.colours.slice(0, 2).join();
          return (
            <button key={p.name} onClick={() => set({ colours: p.colours })} className={cls("flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3 text-xs transition", on ? "border-cocoa-800 bg-white" : "border-cocoa-800/10 bg-white/60 hover:border-cocoa-800/40")} aria-pressed={on}>
              <span className="flex">
                {p.colours.map((c) => (
                  <span key={c} className="-mr-1 h-5 w-5 rounded-full border-2 border-white" style={{ background: c }} />
                ))}
              </span>
              <span className="ml-1">{p.name}</span>
            </button>
          );
        })}
        <label className="flex cursor-pointer items-center gap-2 rounded-full border border-dashed border-cocoa-800/20 py-1.5 pl-1.5 pr-3 text-xs hover:border-cocoa-800/40">
          <input type="color" value={spec.colours[0]} onChange={(e) => set({ colours: [e.target.value, spec.colours[1] || "#B4506A"] })} className="h-5 w-5 cursor-pointer rounded-full border-0 bg-transparent p-0" aria-label="Custom main colour" />
          Your own
        </label>
      </div>
      <p className="field-label mt-6">Finish</p>
      <div className="flex flex-wrap gap-2">
        {FINISHES.map(([id, label]) => (
          <button key={id} onClick={() => set({ finish: id })} className={cls("chip", spec.finish === id && "chip-active")} aria-pressed={spec.finish === id}>
            {label}
          </button>
        ))}
      </div>
      <p className="field-label mt-6">Topper</p>
      <div className="flex flex-wrap gap-2">
        {TOPPERS.map(([id, label]) => (
          <button key={id} onClick={() => set({ topper: id })} className={cls("chip", spec.topper === id && "chip-active")} aria-pressed={spec.topper === id}>
            {label}
          </button>
        ))}
      </div>
      {(spec.styleId === "fondant" || spec.styleId === "tiered") && (
        <div className="mt-6 flex items-center justify-between rounded-2xl border border-cocoa-800/10 bg-white/70 px-4 py-3">
          <span>
            <span className="block text-sm font-medium text-cocoa-800">Hand-modelled figures</span>
            <span className="text-xs text-cocoa-400">Cars, characters, animals… {rs(config.ordering.figurinePrice)} each</span>
          </span>
          <div className="flex items-center rounded-full border border-cocoa-800/15 bg-white">
            <button onClick={() => set({ figurines: Math.max(0, spec.figurines - 1) })} className="p-2.5 text-cocoa-500" aria-label="Fewer figures">
              <HiMinus className="h-3.5 w-3.5" />
            </button>
            <span className="w-6 text-center text-sm tabular-nums">{spec.figurines}</span>
            <button onClick={() => set({ figurines: Math.min(10, spec.figurines + 1) })} className="p-2.5 text-cocoa-500" aria-label="More figures">
              <HiPlus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
      <Field label="Describe your theme" className="mt-6" hint="Characters, colours, favourite things, anything that inspires you.">
        <textarea rows={3} maxLength={400} value={spec.theme} onChange={(e) => set({ theme: e.target.value })} className="input" placeholder="e.g. Pastel unicorn with a gold horn and flowers, name on the board" />
      </Field>
      <p className="field-label mt-6">Reference photos (up to 3)</p>
      <div className="flex flex-wrap gap-3">
        {spec.referenceImages.map((url) => (
          <div key={url} className="relative">
            <img src={assetUrl(url)} alt="Reference" className="h-20 w-20 rounded-2xl object-cover" />
            <button onClick={() => set({ referenceImages: spec.referenceImages.filter((u) => u !== url) })} className="absolute -right-2 -top-2 rounded-full bg-cocoa-800 p-1 text-cream" aria-label="Remove photo">
              <HiXMark className="h-3 w-3" />
            </button>
          </div>
        ))}
        {spec.referenceImages.length < 3 && (
          <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-cocoa-800/25 bg-white/60 text-[10px] text-cocoa-500 hover:border-rose-400">
            {uploading ? <Spinner /> : <HiOutlinePhoto className="h-5 w-5 text-rose-500" />}
            Add photo
            <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => onFiles(e.target.files)} />
          </label>
        )}
      </div>
    </div>,
    // Message
    <div key="m">
      <h2 className="text-3xl sm:text-4xl">Add your words</h2>
      <p className="mt-2 text-sm text-cocoa-500">We'll read it back to you before baking, so spellings are always right.</p>
      <div className="mt-6 space-y-5">
        <Field label={`Message on the cake (${spec.messageOnCake.length}/40)`}>
          <input maxLength={40} value={spec.messageOnCake} onChange={(e) => set({ messageOnCake: e.target.value })} className="input" placeholder="Happy Birthday Ayesha" />
        </Field>
        <MessageIdeas occasion={spec.occasion} maxLength={40} onPick={(m) => set({ messageOnCake: m })} />
        <Field label={`Message on the board (${spec.messageOnBoard.length}/60)`} hint="Written in fondant letters around the cake board.">
          <input maxLength={60} value={spec.messageOnBoard} onChange={(e) => set({ messageOnBoard: e.target.value })} className="input" placeholder="Happy 1st Birthday Ali" />
        </Field>
        <Field label="Anything else?">
          <textarea rows={3} maxLength={500} value={spec.notes} onChange={(e) => set({ notes: e.target.value })} className="input" placeholder="Allergies, delivery surprises, name spellings…" />
        </Field>
        <div>
          <p className="field-label">Add-ons</p>
          <div className="flex flex-wrap gap-2">
            {config.addons.map((a) => {
              const on = addons.includes(a.id);
              return (
                <button key={a.id} onClick={() => setAddons(on ? addons.filter((x) => x !== a.id) : [...addons, a.id])} className={cls("chip", on && "chip-active")} aria-pressed={on}>
                  {on ? <HiCheck /> : <HiPlus className="h-3 w-3" />} {a.name} <span className={on ? "text-cream/60" : "text-cocoa-400"}>{rs(a.price)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>,
  ];

  const summary = [occasion?.name, style && `${style.name}`, `${spec.weightLb} lb${tiers > 1 ? `, ${tiers} tiers` : ""}`, spec.shape !== "round" && spec.shape, flavour && `${flavour.name}${spec.eggless ? " (eggless)" : ""}`].filter(Boolean);

  return (
    <>
      <section className="grain relative overflow-hidden bg-gradient-to-b from-blush-100 to-cream pb-6 pt-10">
        <div className="container-page relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">The cake builder</p>
            <h1 className="mt-2 text-display-lg">
              Design your <em className="accent">cake</em>
            </h1>
          </div>
          <button onClick={reset} className="btn-ghost btn-sm">
            <HiOutlineArrowPath /> Start over
          </button>
        </div>
      </section>

      <div className="container-page grid grid-cols-1 gap-8 pb-12 sm:pb-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14">
        {/* Live preview */}
        <aside className="min-w-0 lg:sticky lg:top-[calc(var(--header-h)+16px)] lg:self-start">
          <div className="card relative overflow-hidden bg-gradient-to-b from-white to-blush-50 p-4 sm:p-6">
            <div className="mx-auto max-w-[230px] sm:max-w-[300px] lg:max-w-[420px]">
              <CakePreview spec={spec} className="w-full" />
            </div>
            <div className="mt-2 border-t border-cocoa-800/10 pt-4">
              <div className="flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[.18em] text-cocoa-400">{quote ? "Your price" : "Estimated from"}</p>
                  <AnimatePresence mode="popLayout">
                    <motion.p key={price + addonsTotal} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="font-display text-4xl tabular-nums text-cocoa-900">
                      {rs(price + addonsTotal)}
                    </motion.p>
                  </AnimatePresence>
                </div>
                {quote && (
                  <p className="text-right text-xs text-cocoa-500">
                    Serves {quote.serves}
                    <br />
                    {Math.ceil(quote.leadHours / 24)} days notice
                  </p>
                )}
              </div>
              {summary.length > 0 && <p className="mt-2 text-xs text-cocoa-500">{summary.join(" · ")}</p>}
              {quote && (
                <details className="mt-3 text-xs text-cocoa-500">
                  <summary className="cursor-pointer text-cocoa-700">Price breakdown</summary>
                  <ul className="mt-2 space-y-1">
                    {quote.breakdown.map((b) => (
                      <li key={b.label} className="flex justify-between gap-3">
                        <span>{b.label}</span>
                        <span className="tabular-nums">{rs(b.amount)}</span>
                      </li>
                    ))}
                    <li className="flex justify-between gap-3 border-t border-cocoa-800/10 pt-1 font-medium text-cocoa-700">
                      <span>{config.ordering.advancePercent}% advance to confirm</span>
                      <span className="tabular-nums">{rs(quote.advance)}</span>
                    </li>
                  </ul>
                </details>
              )}
              {quoteError && <p className="mt-2 text-xs text-rose-600">{quoteError}</p>}
            </div>
          </div>
        </aside>

        {/* Steps */}
        <div ref={stepsTop} className="min-w-0">
          <div className="scrollbar-none -mx-4 flex gap-1 overflow-x-auto px-4 pb-2">
            {STEPS.map((label, i) => (
              <StepPill key={label} index={i} label={label} step={step} setStep={go} done={i < step && complete[i]} />
            ))}
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-blush-100">
            <motion.div className="h-full bg-rose-500" animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }} transition={{ duration: 0.5 }} />
          </div>

          <div className="relative mt-8 min-h-[420px]">
            <AnimatePresence mode="wait" custom={dir}>
              <motion.div key={step} custom={dir} initial={{ opacity: 0, x: dir * 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -30 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
                {panels[step]}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Sticky so the next step is always one tap away, however long the step. */}
          <div className="sticky bottom-0 z-30 -mx-4 mt-10 flex items-center gap-3 border-t border-cocoa-800/10 bg-cream/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:mx-0 sm:rounded-t-2xl sm:px-0">
            <button onClick={() => go(Math.max(0, step - 1))} disabled={step === 0} className="btn-ghost px-3" aria-label="Previous step">
              <HiArrowLeft /> <span className="hidden sm:inline">Back</span>
            </button>
            <div className="min-w-0 flex-1 text-right sm:text-left">
              <p className="text-[10px] uppercase tracking-[.16em] text-cocoa-400">{quote ? "Your price" : "From"}</p>
              <p className="font-display text-xl leading-none tabular-nums text-cocoa-900">{rs(price + addonsTotal)}</p>
            </div>
            {step < STEPS.length - 1 ? (
              <button onClick={() => go(step + 1)} disabled={!canNext} className="btn-primary px-6 sm:px-8">
                <span className="sm:hidden">Next</span>
                <span className="hidden sm:inline">Next: {STEPS[step + 1]}</span> <HiArrowRight />
              </button>
            ) : (
              <button onClick={addToBox} disabled={busy} className="btn-rose px-6 sm:px-8">
                {busy ? <Spinner /> : "Add to box"}
              </button>
            )}
          </div>
          {step === STEPS.length - 1 && (
            <div className="mt-6 flex flex-col items-center gap-2 text-center text-xs text-cocoa-500">
              <a href={waLink(config.brand.whatsapp, customCakeMessage({ ...spec, styleName: style?.name, flavourName: flavour?.name, occasionName: occasion?.name }, quote?.price))} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-[#1f9d55]">
                <FaWhatsapp className="h-4 w-4 text-[#25D366]" /> Rather discuss it first? Send this design on WhatsApp
              </a>
              <p>Very detailed designs may need a small price adjustment, which we always confirm with you before baking.</p>
            </div>
          )}
          <p className="mt-8 text-center text-xs text-cocoa-400">
            Looking for something quicker? <Link to="/menu" className="underline">Browse ready designs</Link> or ask Cherry, our assistant, in the corner.
          </p>
        </div>
      </div>
    </>
  );
}
