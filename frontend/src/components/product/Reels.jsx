import { useEffect, useRef, useState } from "react";
import { HiPause, HiPlay } from "react-icons/hi2";
import { FaInstagram } from "react-icons/fa6";

const REELS = [
  { name: "racer", caption: "Little racer, big day" },
  { name: "unicorn", caption: "Sleepy unicorn" },
  { name: "hearts", caption: "Pastel hearts" },
  { name: "doll", caption: "Princess doll cake" },
  { name: "mermaid", caption: "Mermaid lagoon" },
  { name: "chocolate", caption: "Chocolate overload" },
  { name: "bride", caption: "Bride to be" },
];

// Short clips from Khansa's kitchen. They play only while on screen, never
// when the visitor prefers reduced motion, and can be paused at any time.
export default function Reels({ instagram }) {
  const [playing, setPlaying] = useState(() => !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const wrap = useRef(null);

  useEffect(() => {
    const videos = [...(wrap.current?.querySelectorAll("video") || [])];
    if (!playing) {
      videos.forEach((v) => v.pause());
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => (e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause())),
      { threshold: 0.4 }
    );
    videos.forEach((v) => io.observe(v));
    return () => io.disconnect();
  }, [playing]);

  return (
    <div>
      <div ref={wrap} className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        {REELS.map((r, i) => (
          <figure key={r.name} className={`relative w-[200px] shrink-0 snap-start sm:w-[230px] ${i % 2 ? "sm:mt-10" : ""}`}>
            <div className="overflow-hidden rounded-[30px] border-[6px] border-white bg-blush-100 shadow-lift">
              <video src={`/reels/${r.name}.mp4`} poster={`/reels/${r.name}.jpg`} muted loop playsInline preload="none" className="aspect-[9/16] w-full object-cover" aria-label={r.caption} />
            </div>
            <figcaption className="mt-3 text-center font-display text-lg italic text-cocoa-600">{r.caption}</figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        <button onClick={() => setPlaying((p) => !p)} className="btn-outline btn-sm">
          {playing ? <HiPause /> : <HiPlay />} {playing ? "Pause videos" : "Play videos"}
        </button>
        {instagram && (
          <a href={`https://instagram.com/${instagram}`} target="_blank" rel="noreferrer" className="btn-ghost btn-sm">
            <FaInstagram /> More on @{instagram}
          </a>
        )}
      </div>
    </div>
  );
}
