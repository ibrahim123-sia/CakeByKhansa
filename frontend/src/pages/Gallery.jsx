import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { HiChevronLeft, HiChevronRight, HiXMark, HiArrowRight } from "react-icons/hi2";
import { Img, Reveal } from "../components/ui";
import VideoGallery, { galleryVideos } from "../components/product/VideoGallery";
import gallery from "../data/gallery.json";
import { cls } from "../lib/format";
import { useSeo } from "../hooks";

const FILTERS = [
  ["all", "Everything"],
  ["birthday", "Birthdays"],
  ["theme", "Theme cakes"],
  ["love", "Love & bento"],
  ["wedding", "Nikkah & shaadi"],
  ["festive", "Eid & festive"],
  ["family", "For Mama"],
  ["cupcakes", "Cupcakes"],
  ["brownies", "Brownies"],
  ["desserts", "Desserts & gifts"],
];

export default function Gallery() {
  const [params, setParams] = useSearchParams();
  const view = params.get("view") === "videos" ? "videos" : "photos";
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(null);
  useSeo({ title: "Gallery", description: "100+ custom cakes, cupcakes and dessert boxes baked by Khansa in Karachi: theme cakes, bento cakes, nikkah cakes and Eid boxes." });

  const items = useMemo(() => (filter === "all" ? gallery : gallery.filter((g) => g.tags.includes(filter))), [filter]);

  const step = useCallback((d) => setOpen((i) => (i === null ? null : (i + d + items.length) % items.length)), [items.length]);

  useEffect(() => {
    if (open === null) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, step]);

  return (
    <>
      <section className="grain relative overflow-hidden bg-gradient-to-b from-blush-100 to-cream pb-10 pt-14">
        <div className="container-page relative text-center">
          <Reveal>
            <p className="eyebrow">The gallery</p>
            <h1 className="mt-3 text-display-lg">
              Every cake <em className="accent">tells a story</em>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-cocoa-500">Real cakes from real celebrations, all baked and decorated by hand in our Karachi kitchen. See one you love? Send it as a reference in the cake builder.</p>
          </Reveal>
        </div>
      </section>

      <div className="container-page">
        <div className="mx-auto mt-2 flex w-fit rounded-full border border-cocoa-800/10 bg-white/70 p-1" role="tablist" aria-label="Gallery view">
          {[
            ["photos", `Photos · ${gallery.length}`],
            ["videos", `Videos · ${galleryVideos.length}`],
          ].map(([id, label]) => (
            <button key={id} role="tab" aria-selected={view === id} onClick={() => setParams(id === "videos" ? { view: "videos" } : {}, { replace: true })} className={cls("relative rounded-full px-5 py-2 text-sm transition-colors", view === id ? "text-cream" : "text-cocoa-600 hover:text-cocoa-900")}>
              {view === id && <motion.span layoutId="gallery-tab" className="absolute inset-0 rounded-full bg-cocoa-800" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
              <span className="relative">{label}</span>
            </button>
          ))}
        </div>

        {view === "photos" ? (
          <>
            <div className="scrollbar-none -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-4">
              {FILTERS.map(([id, label]) => (
                <button key={id} onClick={() => setFilter(id)} className={cls("chip shrink-0", filter === id && "chip-active")} aria-pressed={filter === id}>
                  {label}
                </button>
              ))}
            </div>

            <motion.div layout className="mt-6 columns-2 gap-3 sm:columns-3 sm:gap-4 lg:columns-4">
              <AnimatePresence>
                {items.map((g, i) => (
                  <motion.button layout key={g.src} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.4 }} onClick={() => setOpen(i)} className="group mb-3 block w-full break-inside-avoid overflow-hidden rounded-3xl bg-blush-100 sm:mb-4" aria-label="Open photo">
                    <Img src={g.src} alt="Cake by Khansa" width={g.w} height={g.h} className="h-auto w-full transition-transform duration-[1.2s] group-hover:scale-105" />
                  </motion.button>
                ))}
              </AnimatePresence>
            </motion.div>
          </>
        ) : (
          <div className="mt-8">
            <VideoGallery />
          </div>
        )}
      </div>

      <section className="py-20 text-center">
        <p className="text-cocoa-500">Seen one you love? Use it as a reference for your own cake.</p>
        <Link to="/custom-cake" className="btn-primary mt-5 px-8 py-4">
          Design yours <HiArrowRight />
        </Link>
      </section>

      <AnimatePresence>
        {open !== null && items[open] && (
          <motion.div className="fixed inset-0 z-[80] flex items-center justify-center bg-cocoa-900/90 p-4 backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Photo viewer" onClick={() => setOpen(null)}>
            <AnimatePresence mode="wait">
              <motion.img key={items[open].src} src={items[open].src} alt="Cake by Khansa" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="max-h-[88vh] max-w-full rounded-2xl object-contain shadow-2xl" onClick={(e) => e.stopPropagation()} />
            </AnimatePresence>
            <button onClick={() => setOpen(null)} className="absolute right-4 top-4 rounded-full bg-cream/10 p-3 text-cream hover:bg-cream/20" aria-label="Close">
              <HiXMark className="h-5 w-5" />
            </button>
            <button onClick={(e) => { e.stopPropagation(); step(-1); }} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-cream/10 p-3 text-cream hover:bg-cream/20" aria-label="Previous photo">
              <HiChevronLeft className="h-5 w-5" />
            </button>
            <button onClick={(e) => { e.stopPropagation(); step(1); }} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-cream/10 p-3 text-cream hover:bg-cream/20" aria-label="Next photo">
              <HiChevronRight className="h-5 w-5" />
            </button>
            <p className="absolute bottom-5 left-1/2 -translate-x-1/2 text-xs tabular-nums text-cream/60">
              {open + 1} / {items.length}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
