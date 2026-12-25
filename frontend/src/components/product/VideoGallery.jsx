import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { HiChevronLeft, HiChevronRight, HiXMark, HiPlay, HiArrowRight } from "react-icons/hi2";
import videos from "../../data/videos.json";

export const galleryVideos = videos.filter((v) => v.gallery);
export const videoForSlug = (slug) => videos.find((v) => v.slug === slug);

// Poster grid: nothing downloads until a video is opened.
export default function VideoGallery() {
  const [open, setOpen] = useState(null);
  const player = useRef(null);
  const list = galleryVideos;
  const step = useCallback((d) => setOpen((i) => (i === null ? null : (i + d + list.length) % list.length)), [list.length]);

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

  const current = open === null ? null : list[open];

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {list.map((v, i) => (
          <motion.button
            key={v.name}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: (i % 4) * 0.05 }}
            onClick={() => setOpen(i)}
            className="group relative block overflow-hidden rounded-3xl bg-blush-100 text-left"
            aria-label={`Play video: ${v.title}`}
          >
            <img src={`/videos/${v.name}.webp`} alt="" width="480" height="848" loading="lazy" className="aspect-[9/16] w-full object-cover transition-transform duration-[1.2s] group-hover:scale-105" />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-cocoa-900/70 to-transparent px-3 pb-3 pt-10">
              <span className="block font-display text-base leading-tight text-cream sm:text-lg">{v.title}</span>
              <span className="text-[11px] text-cream/70">{v.seconds}s</span>
            </span>
            <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-cream/90 text-cocoa-800 shadow-lift transition group-hover:scale-110">
              <HiPlay className="ml-0.5 h-5 w-5" />
            </span>
          </motion.button>
        ))}
      </div>

      <AnimatePresence>
        {current && (
          <motion.div className="fixed inset-0 z-[80] flex items-center justify-center bg-cocoa-900/90 p-4 backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label={current.title} onClick={() => setOpen(null)}>
            <div className="flex max-h-full flex-col items-center" onClick={(e) => e.stopPropagation()}>
              <video
                key={current.name}
                ref={player}
                src={`/videos/${current.name}.mp4`}
                poster={`/videos/${current.name}.webp`}
                autoPlay
                muted
                loop
                playsInline
                controls
                className="max-h-[78vh] w-auto max-w-full rounded-2xl bg-black shadow-2xl"
              />
              <div className="mt-4 flex items-center gap-4 text-cream">
                <p className="font-display text-xl">{current.title}</p>
                {current.slug && (
                  <Link to={`/cakes/${current.slug}`} className="inline-flex items-center gap-1 rounded-full bg-cream px-4 py-2 text-xs font-medium text-cocoa-900 hover:bg-gold-300">
                    View this cake <HiArrowRight />
                  </Link>
                )}
              </div>
            </div>
            <button onClick={() => setOpen(null)} className="absolute right-4 top-4 rounded-full bg-cream/10 p-3 text-cream hover:bg-cream/20" aria-label="Close">
              <HiXMark className="h-5 w-5" />
            </button>
            <button onClick={(e) => { e.stopPropagation(); step(-1); }} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-cream/10 p-3 text-cream hover:bg-cream/20" aria-label="Previous video">
              <HiChevronLeft className="h-5 w-5" />
            </button>
            <button onClick={(e) => { e.stopPropagation(); step(1); }} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-cream/10 p-3 text-cream hover:bg-cream/20" aria-label="Next video">
              <HiChevronRight className="h-5 w-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
