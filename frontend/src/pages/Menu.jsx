import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { HiMagnifyingGlass, HiXMark, HiArrowRight, HiAdjustmentsHorizontal } from "react-icons/hi2";
import ProductCard, { ProductSkeleton } from "../components/product/ProductCard";
import { EmptyState, Reveal, Spinner } from "../components/ui";
import api from "../lib/api";
import { CATEGORY_LABELS, cls } from "../lib/format";
import { useConfig, useDebounced, useSeo } from "../hooks";

const SORTS = [
  ["featured", "Featured"],
  ["popular", "Most loved"],
  ["priceAsc", "Price: low to high"],
  ["priceDesc", "Price: high to low"],
  ["newest", "Newest"],
];

const INTROS = {
  all: ["The menu", "Every cake, cupcake and brownie we bake, ready to personalise with your flavour and message."],
  signature: ["Signature cakes", "Our most-loved designs, in the flavour of your choice."],
  bento: ["Bento cakes", "Little cakes with big feelings, perfect for two (or just you)."],
  theme: ["Theme cakes", "Hand-modelled fondant details for the birthday star. Order 2–3 days ahead."],
  celebration: ["Celebrations", "Nikkah, mayun, Umrah Mubarak, anniversaries and every milestone."],
  cupcakes: ["Cupcakes", "Swirled, boxed and ribboned. Perfect for gifting."],
  brownies: ["Brownies", "Crackly tops, fudgy middles. Dangerously moreish."],
  desserts: ["Dessert tubs", "Layered, spoonable and ready to share."],
  gifts: ["Gift boxes", "Surprise hampers, smash hearts and Eid treat boxes."],
};

export default function Menu() {
  const config = useConfig();
  const [params, setParams] = useSearchParams();
  const category = params.get("category") || "all";
  const occasion = params.get("occasion") || "";
  const sort = params.get("sort") || "featured";
  const [q, setQ] = useState(params.get("q") || "");
  const query = useDebounced(q, 350);
  const [counts, setCounts] = useState({});
  const [state, setState] = useState({ products: [], total: 0, page: 1, pages: 1, loading: true });
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [title, intro] = INTROS[category] || INTROS.all;
  useSeo({ title: title === "The menu" ? "Menu" : title, description: intro });

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };

  useEffect(() => {
    if ((params.get("q") || "") !== query) update({ q: query });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  useEffect(() => {
    api.get("/products/counts").then(({ data }) => setCounts(data)).catch(() => {});
  }, []);

  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true }));
    api
      .get("/products", { params: { category: category === "all" ? undefined : category, occasion: occasion || undefined, q: query || undefined, sort, limit: 24 } })
      .then(({ data }) => live && setState({ ...data, loading: false }))
      .catch(() => live && setState((s) => ({ ...s, loading: false })));
    return () => {
      live = false;
    };
  }, [category, occasion, query, sort]);

  const loadMore = async () => {
    setState((s) => ({ ...s, loadingMore: true }));
    const { data } = await api.get("/products", { params: { category: category === "all" ? undefined : category, occasion: occasion || undefined, q: query || undefined, sort, limit: 24, page: state.page + 1 } });
    setState((s) => ({ ...data, products: [...s.products, ...data.products], loading: false }));
  };

  const totalCount = useMemo(() => Object.values(counts).reduce((a, b) => a + b, 0), [counts]);
  const occasions = config?.occasions || [];
  const activeOccasions = occasion ? occasion.split(",") : [];
  const occasionLabel = activeOccasions.map((id) => occasions.find((o) => o.id === id)?.name).filter(Boolean).join(" & ");

  return (
    <>
      <section className="bg-gradient-to-b from-blush-100 to-cream pb-6 pt-10">
        <div className="container-page relative text-center">
          <Reveal>
            {occasionLabel && <p className="eyebrow mb-3">{occasionLabel}</p>}
            <h1 className="text-display-lg">{title}</h1>
            <p className="mx-auto mt-3 max-w-xl text-sm text-cocoa-500 sm:text-[15px]">{intro}</p>
          </Reveal>
        </div>
      </section>

      <div className="sticky top-[var(--header-h)] z-30 border-b border-cocoa-800/[.06] bg-cream/90 backdrop-blur-xl">
        <div className="container-page">
          <div className="scrollbar-none -mx-4 flex gap-1 overflow-x-auto px-4 py-3 [mask-image:linear-gradient(to_right,#000_88%,transparent)] lg:[mask-image:none]">
            {[["all", "All", totalCount], ...Object.entries(CATEGORY_LABELS).map(([k, v]) => [k, v, counts[k]])].map(([key, label, n]) => (
              <button key={key} onClick={() => update({ category: key === "all" ? "" : key })} className={cls("relative shrink-0 rounded-full px-4 py-2 text-[13px] transition-colors", category === key ? "text-cream" : "text-cocoa-600 hover:text-cocoa-900")}>
                {category === key && <motion.span layoutId="menu-tab" className="absolute inset-0 rounded-full bg-cocoa-800" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
                <span className="relative">
                  {label}
                  {n ? <span className={cls("ml-1.5 text-[10px]", category === key ? "text-cream/60" : "text-cocoa-300")}>{n}</span> : null}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <section className="container-page py-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-sm">
            <HiMagnifyingGlass className="absolute left-4 top-1/2 -translate-y-1/2 text-cocoa-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chocolate, unicorn, nikkah…" className="input rounded-full pl-11 pr-10" aria-label="Search the menu" />
            {q && (
              <button onClick={() => setQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-cocoa-400 hover:text-cocoa-800" aria-label="Clear search">
                <HiXMark />
              </button>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => setFiltersOpen((o) => !o)} className={cls("chip shrink-0", (filtersOpen || occasion) && "chip-active")} aria-expanded={filtersOpen}>
              <HiAdjustmentsHorizontal /> Occasion{activeOccasions.length ? ` (${activeOccasions.length})` : ""}
            </button>
            <label className="flex min-w-0 flex-1 items-center gap-2 text-xs text-cocoa-500 sm:flex-none">
              <span className="hidden sm:inline">Sort</span>
              <select value={sort} onChange={(e) => update({ sort: e.target.value === "featured" ? "" : e.target.value })} className="input min-w-0 rounded-full py-2 pr-8 text-xs sm:w-auto" aria-label="Sort by">
                {SORTS.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {(filtersOpen || occasion) && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-5 flex flex-wrap gap-2">
            {occasions.map((o) => {
              const on = activeOccasions.includes(o.id);
              return (
                <button key={o.id} onClick={() => update({ occasion: on ? activeOccasions.filter((x) => x !== o.id).join(",") : [...activeOccasions, o.id].join(",") })} className={cls("chip", on && "chip-active")} aria-pressed={on}>
                  {o.name}
                </button>
              );
            })}
            {occasion && (
              <button onClick={() => update({ occasion: "" })} className="chip border-transparent bg-transparent text-rose-600">
                Clear
              </button>
            )}
          </motion.div>
        )}

        <p className="mt-6 text-xs text-cocoa-400">{state.loading ? "Loading…" : `${state.total} item${state.total === 1 ? "" : "s"}`}</p>

        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3 xl:grid-cols-4">
          {state.loading && state.products.length === 0
            ? Array.from({ length: 8 }, (_, i) => <ProductSkeleton key={i} />)
            : state.products.map((p, i) => <ProductCard key={p._id} product={p} index={i} priority={i < 4} />)}
        </div>

        {!state.loading && state.products.length === 0 && (
          <EmptyState title="Nothing matches just yet" action={<Link to="/custom-cake" className="btn-primary">Design it as a custom cake <HiArrowRight /></Link>}>
            Try another word or occasion, or tell us your idea and we'll make it from scratch.
          </EmptyState>
        )}

        {state.page < state.pages && (
          <div className="mt-14 text-center">
            <button onClick={loadMore} disabled={state.loadingMore} className="btn-outline">
              {state.loadingMore ? <Spinner /> : "Show more"}
            </button>
          </div>
        )}

        <Reveal className="mt-20">
          <div className="flex flex-col items-center justify-between gap-6 rounded-[32px] bg-cocoa-800 px-8 py-10 text-center text-cream sm:flex-row sm:text-left">
            <div>
              <h2 className="text-3xl text-cream">Can't find the one?</h2>
              <p className="mt-1 text-sm text-cream/70">Design a cake from scratch with a live price, or send Khansa your reference photo.</p>
            </div>
            <Link to="/custom-cake" className="btn shrink-0 bg-cream text-cocoa-900 hover:bg-gold-300">
              Design your cake <HiArrowRight />
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
