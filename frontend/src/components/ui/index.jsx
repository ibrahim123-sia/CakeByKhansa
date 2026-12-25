import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { HiStar, HiXMark } from "react-icons/hi2";
import { assetUrl } from "../../lib/api";
import { cls, rs } from "../../lib/format";

// The two-tier cake from Khansa's logo, redrawn as SVG.
export function CakeMark({ className = "h-10 w-10" }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`g${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#E3C98F" />
          <stop offset=".5" stopColor="#C9A055" />
          <stop offset="1" stopColor="#A8813F" />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="55" rx="23" ry="3.2" fill={`url(#g${id})`} />
      <rect x="15" y="34" width="34" height="19" rx="3" fill="#E8AEBA" />
      <rect x="15" y="36.2" width="34" height="2.4" fill={`url(#g${id})`} />
      {[21, 27.5, 34, 40.5].map((x) => (
        <circle key={x} cx={x + 1.5} cy="44" r="1.4" fill="#FFF7F2" />
      ))}
      {[17.5, 22.3, 27.1, 31.9, 36.7, 41.5, 46.3].map((x) => (
        <circle key={x} cx={x} cy="52" r="2.6" fill="#F2C9D1" />
      ))}
      <rect x="22" y="21" width="20" height="13.5" rx="2.6" fill="#F3C9D2" />
      <rect x="22" y="23" width="20" height="2" fill={`url(#g${id})`} />
      <circle cx="28.5" cy="29.5" r="1.2" fill="#FFF7F2" />
      <circle cx="35.5" cy="29.5" r="1.2" fill="#FFF7F2" />
      <ellipse cx="32" cy="20.5" rx="9" ry="3.6" fill="#EBB1BE" />
      <path d="M33 13.8c1.2-3 3.6-4.6 6.8-4.4" fill="none" stroke="#8C7A3A" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="32" cy="15.6" r="3.6" fill="#B4506A" />
      <circle cx="30.9" cy="14.5" r="1" fill="#fff" opacity=".45" />
    </svg>
  );
}

export function Logo({ className = "", compact = false, light = false }) {
  return (
    <Link to="/" className={cls("group inline-flex items-center gap-2.5", className)} aria-label="Cake By Khansa home">
      <CakeMark className={cls("shrink-0 transition-transform duration-500 group-hover:-rotate-6", compact ? "h-9 w-9" : "h-11 w-11")} />
      <span className="flex flex-col leading-none">
        <span className={cls("font-sans text-[9px] font-medium tracking-[.42em]", light ? "text-cream/80" : "text-cocoa-600")}>CAKE BY</span>
        <span className={cls("-mt-1 font-script text-[30px] leading-[1.15]", light ? "text-blush-200" : "text-rose-500")}>Khansa</span>
      </span>
    </Link>
  );
}

// Fades and lifts content in as it scrolls into view. With reduced motion
// the content simply appears in its final state.
export function Reveal({ children, delay = 0, y = 28, className = "", as = "div", once = true, amount = 0.2 }) {
  const reduce = useReducedMotion();
  const Comp = motion[as] || motion.div;
  if (reduce) {
    const Tag = as;
    return <Tag className={className}>{children}</Tag>;
  }
  return (
    <Comp
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Comp>
  );
}

export function SectionHeading({ eyebrow, title, script, children, align = "center", className = "" }) {
  return (
    <div className={cls(align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-xl", className)}>
      {eyebrow && (
        <Reveal>
          <p className="eyebrow">{eyebrow}</p>
        </Reveal>
      )}
      <Reveal delay={0.05}>
        <h2 className="mt-3 text-display-md">
          {title} {script && <span className="script block text-[1.2em] leading-[1.1]">{script}</span>}
        </h2>
      </Reveal>
      {children && (
        <Reveal delay={0.1}>
          <div className="mt-4 text-[15px] text-cocoa-500">{children}</div>
        </Reveal>
      )}
    </div>
  );
}

// The scalloped edge from Khansa's Facebook cover.
export function Scallop({ className = "", color = "#F3D6D3", flip = false }) {
  return (
    <div aria-hidden="true" className={cls("pointer-events-none h-5 w-full", flip && "rotate-180", className)} style={{ backgroundImage: `radial-gradient(circle at 14px 20px, ${color} 13px, transparent 13.5px)`, backgroundSize: "28px 20px", backgroundRepeat: "repeat-x" }} />
  );
}

export function Stars({ value = 5, className = "h-3.5 w-3.5" }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <HiStar key={i} className={cls(className, i <= Math.round(value) ? "text-gold-500" : "text-cocoa-200")} />
      ))}
    </span>
  );
}

export const Price = ({ value, className = "" }) => <span className={cls("tabular-nums", className)}>{rs(value)}</span>;

export function Spinner({ className = "h-4 w-4" }) {
  return <span className={cls("inline-block animate-spin rounded-full border-2 border-current border-r-transparent", className)} role="status" aria-label="Loading" />;
}

// Image that fades in once loaded; lazy unless it's above the fold.
export function Img({ src, alt = "", className = "", priority = false, ...rest }) {
  const [loaded, setLoaded] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current?.complete) setLoaded(true);
  }, [src]);
  return (
    <img
      ref={ref}
      src={assetUrl(src)}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchpriority={priority ? "high" : undefined}
      decoding="async"
      onLoad={() => setLoaded(true)}
      className={cls("transition-opacity duration-700", loaded ? "opacity-100" : "opacity-0", className)}
      {...rest}
    />
  );
}

// Accessible dialog: focus moves in, Escape closes, page scroll is locked.
export function Modal({ open, onClose, title, children, size = "max-w-lg", side = false }) {
  const panel = useRef(null);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    setTimeout(() => panel.current?.focus(), 30);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus?.();
    };
  }, [open, onClose]);

  const variants = side
    ? { hidden: { x: reduce ? 0 : "100%", opacity: reduce ? 0 : 1 }, shown: { x: 0, opacity: 1 } }
    : { hidden: { y: reduce ? 0 : 24, opacity: 0, scale: reduce ? 1 : 0.98 }, shown: { y: 0, opacity: 1, scale: 1 } };

  return (
    <AnimatePresence>
      {open && (
        <div className={cls("fixed inset-0 z-[70] flex", side ? "justify-end" : "items-end justify-center p-0 sm:items-center sm:p-6")}>
          <motion.div className="absolute inset-0 bg-cocoa-900/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            variants={variants}
            initial="hidden"
            animate="shown"
            exit="hidden"
            transition={{ type: "tween", duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className={cls(
              "relative flex max-h-[100dvh] w-full flex-col bg-cream shadow-lift outline-none",
              side ? "h-full max-w-md" : cls(size, "max-h-[92dvh] rounded-t-[28px] sm:rounded-[28px]")
            )}
          >
            {title && (
              <div className="flex items-center justify-between border-b border-cocoa-800/10 px-6 py-4">
                <h2 className="text-2xl">{title}</h2>
                <button onClick={onClose} className="-mr-2 rounded-full p-2 text-cocoa-500 hover:bg-blush-100 hover:text-cocoa-800" aria-label="Close">
                  <HiXMark className="h-5 w-5" />
                </button>
              </div>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function EmptyState({ icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-blush-100 text-rose-500">{icon || <CakeMark className="h-12 w-12" />}</div>
      <h3 className="text-2xl">{title}</h3>
      {children && <p className="mt-2 max-w-sm text-sm text-cocoa-500">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Field({ label, hint, error, children, className = "" }) {
  return (
    <label className={cls("block", className)}>
      {label && <span className="field-label">{label}</span>}
      {children}
      {error ? <span className="mt-1 block text-xs text-rose-600">{error}</span> : hint ? <span className="mt-1 block text-xs text-cocoa-400">{hint}</span> : null}
    </label>
  );
}

// Floating sprinkles like the dots on Khansa's cover photo.
export function Sprinkles({ className = "" }) {
  const dots = [
    [8, 18, "bg-gold-400", 6],
    [22, 70, "bg-blush-300", 8],
    [40, 12, "bg-rose-300", 5],
    [64, 82, "bg-gold-300", 7],
    [78, 24, "bg-blush-300", 6],
    [90, 60, "bg-gold-400", 5],
    [52, 46, "bg-rose-300/70", 4],
  ];
  return (
    <div aria-hidden="true" className={cls("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {dots.map(([x, y, c, s], i) => (
        <span key={i} className={cls("absolute rounded-full motion-safe:animate-floaty", c)} style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, animationDelay: `${i * 0.7}s` }} />
      ))}
    </div>
  );
}

export function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center" role="status" aria-label="Loading">
      <CakeMark className="h-14 w-14 motion-safe:animate-floaty" />
    </div>
  );
}
