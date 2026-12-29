import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import { HiMinus, HiPlus, HiPlay, HiOutlineCalendarDays, HiOutlineShieldCheck, HiOutlinePhoto, HiCheck, HiChevronDown, HiOutlineTruck, HiXMark } from "react-icons/hi2";
import { FaWhatsapp } from "react-icons/fa6";
import ProductCard from "../components/product/ProductCard";
import MessageIdeas from "../components/product/MessageIdeas";
import { videoForSlug } from "../components/product/VideoGallery";
import { Reveal, Stars, Spinner, EmptyState, Field, PageLoader } from "../components/ui";
import api, { assetUrl, errorMessage, uploadImage } from "../lib/api";
import { addToCart, openCart } from "../store/slices";
import { CATEGORY_LABELS, cls, prettyDate, rs, timeAgo } from "../lib/format";
import { productEnquiry, waLink } from "../lib/whatsapp";
import { useConfig, useSeo } from "../hooks";

const TIER_LABEL = { classic: "Classic", special: "Special", premium: "Premium" };

function productSchema(p) {
  const origin = window.location.origin;
  const abs = (u) => (/^https?:/.test(u) ? u : `${origin}${u}`);
  const prices = p.variants.map((v) => v.price);
  const url = `${origin}/cakes/${p.slug}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.name,
      description: (p.description || p.tagline || "").slice(0, 500),
      image: (p.images || []).slice(0, 4).map((i) => abs(i.url)),
      sku: p.slug,
      category: CATEGORY_LABELS[p.category],
      brand: { "@type": "Brand", name: "Cake By Khansa" },
      offers: { "@type": "AggregateOffer", priceCurrency: "PKR", lowPrice: Math.min(...prices), highPrice: Math.max(...prices), offerCount: prices.length, availability: "https://schema.org/InStock", url },
      ...(p.numReviews > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.numReviews, bestRating: 5 } } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
        { "@type": "ListItem", position: 2, name: "Menu", item: `${origin}/menu` },
        { "@type": "ListItem", position: 3, name: CATEGORY_LABELS[p.category], item: `${origin}/menu?category=${p.category}` },
        { "@type": "ListItem", position: 4, name: p.name, item: url },
      ],
    },
  ];
}

function earliestFor(leadHours) {
  const d = new Date();
  d.setDate(d.getDate() + Math.max(1, Math.ceil((leadHours || 24) / 24)));
  return d.toISOString().slice(0, 10);
}

function Accordion({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-cocoa-800/10">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between py-4 text-left text-sm font-medium text-cocoa-800" aria-expanded={open}>
        {title}
        <HiChevronDown className={cls("transition-transform duration-300", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="pb-5 text-sm leading-relaxed text-cocoa-500">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Reviews({ product }) {
  const user = useSelector((s) => s.auth.user);
  const [data, setData] = useState(null);
  const [form, setForm] = useState({ rating: 5, comment: "", name: "" });
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/products/${product.slug}/reviews`).then(({ data }) => setData(data)).catch(() => setData({ reviews: [] }));
  }, [product.slug]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data: res } = await api.post(`/products/${product.slug}/reviews`, form);
      toast.success(res.message);
      setOpen(false);
      setForm({ rating: 5, comment: "", name: "" });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={cls("container-page", product.numReviews ? "py-16" : "py-8")} id="reviews">
      <div className={cls("flex flex-col justify-between gap-4 border-t border-cocoa-800/10 md:flex-row md:items-end", product.numReviews ? "pt-14" : "pt-8")}>
        <div>
          <h2 className={product.numReviews ? "text-display-md" : "text-2xl"}>{product.numReviews ? "What families say" : "Reviews"}</h2>
          <p className="mt-2 flex items-center gap-2 text-sm text-cocoa-500">
            {product.numReviews > 0 ? (
              <>
                <Stars value={product.rating} /> {product.rating} · {product.numReviews} review{product.numReviews > 1 ? "s" : ""}
              </>
            ) : (
              "No reviews yet. Ordered this cake? Tell others how it was."
            )}
          </p>
        </div>
        <button onClick={() => setOpen((o) => !o)} className="btn-outline btn-sm self-start md:self-auto">
          {open ? "Close" : "Write a review"}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.form initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} onSubmit={submit} className="overflow-hidden">
            <div className="card mt-8 grid gap-4 p-6 md:grid-cols-2">
              <div className="md:col-span-2">
                <span className="field-label">Your rating</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button type="button" key={n} onClick={() => setForm((f) => ({ ...f, rating: n }))} className={cls("text-2xl transition", n <= form.rating ? "text-gold-500" : "text-cocoa-200")} aria-label={`${n} star${n > 1 ? "s" : ""}`}>
                      ★
                    </button>
                  ))}
                </div>
              </div>
              {!user && (
                <Field label="Your name">
                  <input required className="input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
                </Field>
              )}
              <Field label="Your review" className="md:col-span-2">
                <textarea required minLength={5} rows={4} className="input" value={form.comment} onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))} placeholder="How did it taste? How did it look on the day?" />
              </Field>
              <div className="md:col-span-2">
                <button disabled={busy} className="btn-primary">
                  {busy ? <Spinner /> : "Submit review"}
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {data?.reviews.length > 0 && (
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {data.reviews.map((r) => (
            <figure key={r._id} className="card p-6">
              <div className="flex items-center justify-between">
                <Stars value={r.rating} />
                <span className="text-xs text-cocoa-400">{timeAgo(r.createdAt)}</span>
              </div>
              <blockquote className="mt-3 text-[15px] text-cocoa-600">{r.comment}</blockquote>
              <figcaption className="mt-4 text-sm font-medium text-cocoa-800">
                {r.name}
                {r.verified && <span className="ml-2 text-xs font-normal text-gold-600">✓ Verified order</span>}
                {r.occasion && <span className="ml-2 text-xs font-normal text-cocoa-400">· {r.occasion}</span>}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </section>
  );
}

export default function Product() {
  const { slug } = useParams();
  const dispatch = useDispatch();
  const config = useConfig();
  const busy = useSelector((s) => s.cart.busy);
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [error, setError] = useState(null);
  const [active, setActive] = useState(0);
  const [choice, setChoice] = useState({ variantLabel: "", flavourId: "", eggless: false, message: "", notes: "", photoUrl: "", quantity: 1, addons: [] });
  const [uploading, setUploading] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [extrasOpen, setExtrasOpen] = useState(false);

  useSeo({ title: product?.name, description: product?.tagline, image: product?.images?.[0]?.url, jsonLd: product ? productSchema(product) : undefined });

  useEffect(() => {
    let live = true;
    setProduct(null);
    setError(null);
    setActive(0);
    setAttempted(false);
    api
      .get(`/products/${slug}`)
      .then(({ data }) => {
        if (!live) return;
        setProduct(data);
        setChoice({ variantLabel: data.variants[0]?.label, flavourId: "", eggless: false, message: "", notes: "", photoUrl: "", quantity: 1, addons: [] });
      })
      .catch((e) => live && setError(errorMessage(e)));
    api.get(`/products/${slug}/related`).then(({ data }) => live && setRelated(data)).catch(() => {});
    return () => {
      live = false;
    };
  }, [slug]);

  const flavours = useMemo(() => {
    if (!product || !config || product.flavourMode !== "choice") return [];
    return config.flavours.filter((f) => f.available !== false && (!product.flavours?.length || product.flavours.includes(f.id)));
  }, [product, config]);

  if (error) return <EmptyState title="We couldn't find that cake" action={<Link to="/menu" className="btn-primary">Back to the menu</Link>}>{error}</EmptyState>;
  if (!product || !config) return <PageLoader />;

  const video = videoForSlug(product.slug);
  const variant = product.variants.find((v) => v.label === choice.variantLabel) || product.variants[0];
  const flavour = flavours.find((f) => f.id === choice.flavourId);
  const weight = variant.weightLb || 0;
  const flavourExtra = flavour ? flavour.surchargePerLb * weight : 0;
  const egglessExtra = choice.eggless ? (weight ? config.ordering.egglessPerLb * weight : 200) : 0;
  const addons = choice.addons.map((id) => config.addons.find((a) => a.id === id)).filter(Boolean);
  const addonsTotal = addons.reduce((s, a) => s + a.price, 0);
  const unit = variant.price + flavourExtra + egglessExtra;
  const total = unit * choice.quantity + addonsTotal;
  const needsFlavour = product.flavourMode === "choice" && !flavour;
  const messageMax = product.options?.messageMax || 30;
  const earliest = earliestFor(product.leadHours);

  const set = (patch) => setChoice((c) => ({ ...c, ...patch }));

  const onPhoto = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      set({ photoUrl: await uploadImage(file, { folder: "reference" }) });
      toast.success("Photo attached");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setUploading(false);
    }
  };

  const add = async () => {
    setAttempted(true);
    if (needsFlavour) {
      toast.error("Please choose a flavour");
      document.getElementById("flavours")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const res = await dispatch(addToCart({ kind: "product", productId: product._id, variantLabel: variant.label, flavourId: flavour?.id, eggless: choice.eggless, message: choice.message, notes: choice.notes, photoUrl: choice.photoUrl || undefined, quantity: choice.quantity, addons: choice.addons.map((id) => ({ id, qty: 1 })) }));
    if (res.error) toast.error(res.payload?.message || "Couldn't add that");
    else {
      toast.success(`${product.name} added to your box`);
      dispatch(openCart());
    }
  };

  const addonGroups = ["candles", "toppers", "gifts", "extras"].map((g) => [g, config.addons.filter((a) => a.category === g)]).filter(([, list]) => list.length);

  return (
    <>
      <div className="container-page pt-6 text-xs text-cocoa-400">
        <nav aria-label="Breadcrumb" className="flex flex-wrap gap-1.5">
          <Link to="/menu" className="hover:text-cocoa-800">Menu</Link> /
          <Link to={`/menu?category=${product.category}`} className="hover:text-cocoa-800">{CATEGORY_LABELS[product.category]}</Link> /
          <span className="text-cocoa-600">{product.name}</span>
        </nav>
      </div>

      <section className="container-page grid grid-cols-1 gap-8 pb-10 pt-6 md:grid-cols-2 md:gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        {/* Gallery: photos, plus Khansa's video of this cake when there is one. */}
        <div className="min-w-0 md:sticky md:top-[calc(var(--header-h)+24px)] md:self-start">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[32px] bg-blush-100">
            <AnimatePresence mode="wait">
              {active === product.images.length && video ? (
                <motion.video key="video" src={`/videos/${video.name}.mp4`} poster={`/videos/${video.name}.webp`} autoPlay muted loop playsInline controls initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 h-full w-full bg-black object-contain" aria-label={`Video: ${video.title}`} />
              ) : (
                <motion.img key={active} src={assetUrl(product.images[active]?.url)} alt={product.name} initial={{ opacity: 0, scale: 1.03 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} className="absolute inset-0 h-full w-full object-cover" fetchpriority="high" />
              )}
            </AnimatePresence>
            {product.badges?.[0] && active < product.images.length && <span className="badge absolute left-4 top-4 bg-cream/90 text-cocoa-700">{product.badges[0]}</span>}
          </div>
          {(product.images.length > 1 || video) && (
            <div className="scrollbar-none mt-3 flex gap-3 overflow-x-auto">
              {product.images.map((img, i) => (
                <button key={img.url} onClick={() => setActive(i)} className={cls("h-20 w-16 shrink-0 overflow-hidden rounded-2xl border-2 transition", i === active ? "border-rose-400" : "border-transparent opacity-70 hover:opacity-100")} aria-label={`Photo ${i + 1}`}>
                  <img src={assetUrl(img.url)} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
              {video && (
                <button onClick={() => setActive(product.images.length)} className={cls("relative h-20 w-16 shrink-0 overflow-hidden rounded-2xl border-2 transition", active === product.images.length ? "border-rose-400" : "border-transparent opacity-80 hover:opacity-100")} aria-label="Play video">
                  <img src={`/videos/${video.name}.webp`} alt="" className="h-full w-full object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center bg-cocoa-900/25">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-cream/95 text-cocoa-800">
                      <HiPlay className="ml-0.5 h-3.5 w-3.5" />
                    </span>
                  </span>
                </button>
              )}
            </div>
          )}
          {video && active !== product.images.length && (
            <button onClick={() => setActive(product.images.length)} className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 hover:text-rose-700">
              <HiPlay /> Watch this cake ({video.seconds}s)
            </button>
          )}
        </div>

        {/* Configurator */}
        <div className="min-w-0">
          <Reveal>
            <p className="eyebrow">{CATEGORY_LABELS[product.category]}</p>
            <h1 className="mt-3 text-display-md">{product.name}</h1>
            {product.numReviews > 0 && (
              <a href="#reviews" className="mt-2 inline-flex items-center gap-2 text-xs text-cocoa-500">
                <Stars value={product.rating} /> {product.numReviews} review{product.numReviews > 1 ? "s" : ""}
              </a>
            )}
            <p className="mt-4 text-[16px] text-cocoa-500">{product.tagline}</p>
          </Reveal>

          <div className="mt-8 space-y-8">
            <fieldset>
              <legend className="field-label">Size</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-2 xl:grid-cols-3">
                {product.variants.map((v) => {
                  const on = v.label === variant.label;
                  return (
                    <button key={v.label} onClick={() => set({ variantLabel: v.label })} className={cls("min-w-0 rounded-2xl border px-3.5 py-3 text-left transition sm:px-4", on ? "border-cocoa-800 bg-cocoa-800 text-cream" : "border-cocoa-800/10 bg-white/70 hover:border-cocoa-800/40")} aria-pressed={on}>
                      <span className="block text-sm font-medium">{v.label}</span>
                      <span className={cls("block text-xs", on ? "text-cream/70" : "text-cocoa-400")}>
                        {rs(v.price)}
                        {v.serves && ` · serves ${v.serves}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {product.flavourMode === "choice" && (
              <fieldset id="flavours">
                <legend className={cls("field-label", attempted && needsFlavour && "text-rose-600")}>Flavour {attempted && needsFlavour && "— please choose one"}</legend>
                {["classic", "special", "premium"].map((tier) => {
                  const list = flavours.filter((f) => f.tier === tier);
                  if (!list.length) return null;
                  return (
                    <div key={tier} className="mb-3">
                      <p className="mb-1.5 text-[10px] uppercase tracking-[.18em] text-cocoa-400">
                        {TIER_LABEL[tier]}
                        {weight > 0 && list[0].surchargePerLb ? ` · +${rs(list[0].surchargePerLb)}/lb` : ""}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {list.map((f) => (
                          <button key={f.id} onClick={() => set({ flavourId: f.id })} className={cls("chip", choice.flavourId === f.id && "chip-active")} title={f.notes} aria-pressed={choice.flavourId === f.id}>
                            {choice.flavourId === f.id && <HiCheck />} {f.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {flavour?.notes && <p className="mt-1 text-xs italic text-cocoa-500">{flavour.notes}</p>}
              </fieldset>
            )}
            {product.flavourMode === "fixed" && product.fixedFlavour && (
              <p className="text-sm">
                <span className="field-label inline">Flavour: </span>
                {product.fixedFlavour}
              </p>
            )}

            {product.options?.eggless !== false && (
              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-cocoa-800/10 bg-white/70 px-4 py-3">
                <span>
                  <span className="block text-sm font-medium text-cocoa-800">Make it eggless</span>
                  <span className="text-xs text-cocoa-400">+{rs(weight ? config.ordering.egglessPerLb * weight : 200)}</span>
                </span>
                <input type="checkbox" checked={choice.eggless} onChange={(e) => set({ eggless: e.target.checked })} className="peer sr-only" />
                <span className="relative h-6 w-11 rounded-full bg-cocoa-200 transition peer-checked:bg-rose-500 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
              </label>
            )}

            {product.options?.message !== false && (
              <div>
                <div className="flex items-end justify-between">
                  <label htmlFor="msg" className="field-label">
                    Message on the cake <span className="font-normal text-cocoa-400">(optional)</span>
                  </label>
                  <span className="mb-1.5 text-[11px] text-cocoa-400">
                    {choice.message.length}/{messageMax}
                  </span>
                </div>
                <input id="msg" maxLength={messageMax} value={choice.message} onChange={(e) => set({ message: e.target.value })} className="input" placeholder="e.g. Happy Birthday Ayesha" />
                <div className="mt-2">
                  <MessageIdeas occasion={product.occasions?.[0]} maxLength={messageMax} onPick={(m) => set({ message: m.slice(0, messageMax) })} />
                </div>
              </div>
            )}

            {product.options?.photo && (
              <div>
                <span className="field-label">Photo for the edible print</span>
                {choice.photoUrl ? (
                  <div className="flex items-center gap-3">
                    <img src={assetUrl(choice.photoUrl)} alt="Your photo" className="h-16 w-16 rounded-xl object-cover" />
                    <button onClick={() => set({ photoUrl: "" })} className="inline-flex items-center gap-1 text-xs text-rose-600">
                      <HiXMark /> Remove
                    </button>
                  </div>
                ) : (
                  <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-cocoa-800/20 bg-white/60 px-4 py-4 text-sm text-cocoa-500 hover:border-rose-400">
                    {uploading ? <Spinner /> : <HiOutlinePhoto className="h-5 w-5 text-rose-500" />} Upload a photo, logo or character image
                    <input type="file" accept="image/*" className="sr-only" onChange={(e) => onPhoto(e.target.files?.[0])} />
                  </label>
                )}
              </div>
            )}

            {/* Extras and notes stay folded away so the choice that matters (size,
                flavour, message) isn't buried under a wall of chips. */}
            <div className="rounded-2xl border border-cocoa-800/10 bg-white/60">
              <button type="button" onClick={() => setExtrasOpen((o) => !o)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left" aria-expanded={extrasOpen}>
                <span>
                  <span className="block text-sm font-medium text-cocoa-800">Extras & a note for Khansa</span>
                  <span className="text-xs text-cocoa-400">{choice.addons.length || choice.notes ? [choice.addons.length && `${choice.addons.length} extra${choice.addons.length > 1 ? "s" : ""} added`, choice.notes && "note added"].filter(Boolean).join(" · ") : "Candles, toppers, flowers, gajra… (optional)"}</span>
                </span>
                <HiChevronDown className={cls("shrink-0 text-cocoa-500 transition-transform duration-300", extrasOpen && "rotate-180")} />
              </button>
              <AnimatePresence initial={false}>
                {extrasOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="space-y-4 border-t border-cocoa-800/10 px-4 pb-4 pt-3">
                      {addonGroups.map(([group, list]) => (
                        <div key={group}>
                          <p className="mb-1.5 text-[10px] uppercase tracking-[.18em] text-cocoa-400">{group}</p>
                          <div className="flex flex-wrap gap-2">
                            {list.map((a) => {
                              const on = choice.addons.includes(a.id);
                              return (
                                <button key={a.id} onClick={() => set({ addons: on ? choice.addons.filter((x) => x !== a.id) : [...choice.addons, a.id] })} className={cls("chip", on && "chip-active")} aria-pressed={on}>
                                  {on ? <HiCheck /> : <HiPlus className="h-3 w-3" />} {a.name} <span className={on ? "text-cream/60" : "text-cocoa-400"}>{rs(a.price)}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                      <Field label="Note for Khansa">
                        <textarea rows={2} maxLength={300} value={choice.notes} onChange={(e) => set({ notes: e.target.value })} className="input" placeholder="Colours, name spelling, allergies…" />
                      </Field>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Total + add */}
            <div className="sticky bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 rounded-[28px] border border-cocoa-800/[.06] bg-cream/95 p-3 shadow-lift backdrop-blur min-[400px]:p-4 sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none sm:backdrop-blur-none">
              <div className="flex items-center gap-2 min-[400px]:gap-3">
                {product.category !== "theme" && (
                  <div className="flex shrink-0 items-center rounded-full border border-cocoa-800/15 bg-white/70">
                    <button onClick={() => set({ quantity: Math.max(1, choice.quantity - 1) })} className="p-2.5 text-cocoa-500 min-[400px]:p-3 hover:text-cocoa-900" aria-label="Decrease quantity">
                      <HiMinus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-sm tabular-nums">{choice.quantity}</span>
                    <button onClick={() => set({ quantity: Math.min(20, choice.quantity + 1) })} className="p-2.5 text-cocoa-500 min-[400px]:p-3 hover:text-cocoa-900" aria-label="Increase quantity">
                      <HiPlus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
                <button onClick={add} disabled={busy} className="btn-primary min-w-0 flex-1 px-4 py-4 sm:px-6">
                  {busy ? (
                    <Spinner />
                  ) : (
                    <span>
                      <span className="hidden min-[360px]:inline">Add to box</span>
                      <span className="min-[360px]:hidden">Add</span> · {rs(total)}
                    </span>
                  )}
                </button>
              </div>
              <a href={waLink(config.brand.whatsapp, productEnquiry(product, { variant: variant.label, flavour: flavour?.name, message: choice.message }))} target="_blank" rel="noreferrer" className="mt-3 flex items-center justify-center gap-2 text-xs text-cocoa-500 hover:text-[#1f9d55]">
                <FaWhatsapp className="h-4 w-4 text-[#25D366]" /> Prefer WhatsApp? Order this cake in a chat
              </a>
            </div>

            <ul className="grid gap-3 rounded-3xl bg-blush-50 p-5 text-sm text-cocoa-600 sm:grid-cols-2">
              <li className="flex gap-2.5">
                <HiOutlineCalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                <span>
                  Earliest delivery <strong className="font-medium text-cocoa-800">{prettyDate(earliest)}</strong>
                  <span className="block text-xs text-cocoa-400">{Math.ceil((product.leadHours || 24) / 24)} day{product.leadHours > 24 ? "s" : ""} notice</span>
                </span>
              </li>
              <li className="flex gap-2.5">
                <HiOutlineTruck className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                <span>
                  Delivery across {config.brand.city}
                  <span className="block text-xs text-cocoa-400">or free pickup from {config.brand.area}</span>
                </span>
              </li>
              <li className="flex gap-2.5 sm:col-span-2">
                <HiOutlineShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                <span>
                  {product.requiresAdvance ? `${config.ordering.advancePercent}% advance confirms your date; the rest on delivery.` : `Cash on delivery available for orders up to ${rs(config.ordering.codLimit)}.`}
                </span>
              </li>
            </ul>

            <div>
              <Accordion title="About this cake" defaultOpen>
                <div className="prose-cake">
                  {product.description?.split("\n").filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
                </div>
              </Accordion>
              <Accordion title="Ingredients & allergens">
                <p>{config.policies.ingredients}</p>
                {product.allergens?.length > 0 && <p className="mt-2">Contains: {product.allergens.join(", ")}.</p>}
              </Accordion>
              <Accordion title="Delivery & storage">
                <p>{config.policies.delivery}</p>
                <p className="mt-2">{config.policies.quality}</p>
              </Accordion>
            </div>
          </div>
        </div>
      </section>

      <Reviews product={product} />

      {related.length > 0 && (
        <section className="container-page pb-10">
          <h2 className="text-display-md">You might also love</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:mt-10 sm:gap-x-6 md:grid-cols-4">
            {related.map((p, i) => (
              <ProductCard key={p._id} product={p} index={i} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
