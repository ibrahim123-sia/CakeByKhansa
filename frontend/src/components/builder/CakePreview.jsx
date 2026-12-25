import { useId } from "react";
import { AnimatePresence, motion } from "framer-motion";

// An illustrated, live preview of the cake being designed. It isn't a
// render of the final cake, just enough to make choices feel real: tiers,
// colours, finish, topper and the message all redraw as the customer picks.

const shade = (hex, amt) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, v + amt));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => c(v).toString(16).padStart(2, "0")).join("")}`;
};

const TIER_SIZES = [
  { w: 250, h: 104 },
  { w: 182, h: 88 },
  { w: 124, h: 74 },
];

function tiersFor(spec) {
  if (spec.styleId === "tiered") return spec.weightLb >= 9 ? 3 : 2;
  return 1;
}

function Tier({ x, y, w, h, colour, accent, finish, shape, gid, index }) {
  const rx = w / 2;
  const ry = shape === "square" ? 10 : 16;
  const top = shade(colour, 18);
  const side = colour;
  const dark = shade(colour, -26);
  const body =
    shape === "square"
      ? `M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`
      : `M${x} ${y} L${x} ${y + h} A${rx} ${ry} 0 0 0 ${x + w} ${y + h} L${x + w} ${y} Z`;

  const drips = [];
  if (finish === "drip") {
    const n = Math.round(w / 22);
    let d = `M${x} ${y} `;
    for (let i = 0; i <= n; i++) {
      const px = x + (w / n) * i;
      const len = 10 + ((i * 37) % 26);
      d += `L${px} ${y + 4} Q${px + 3} ${y + len} ${px + 6} ${y + 4} `;
    }
    d += `L${x + w} ${y} Z`;
    drips.push(<path key="d" d={d} fill={accent} />);
  }

  return (
    <motion.g initial={{ opacity: 0, y: -24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.5, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}>
      <path d={body} fill={`url(#side-${gid}-${index})`} />
      <defs>
        <linearGradient id={`side-${gid}-${index}`} x1="0" x2="1">
          <stop offset="0" stopColor={dark} />
          <stop offset=".35" stopColor={side} />
          <stop offset=".7" stopColor={shade(colour, 10)} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      {finish === "naked" &&
        [0.33, 0.66].map((f) => <rect key={f} x={x} y={y + h * f - 3} width={w} height={6} fill={accent} opacity=".85" />)}
      {finish === "ruffles" &&
        [0.25, 0.5, 0.75].map((f) => (
          <path key={f} d={`M${x} ${y + h * f} ${Array.from({ length: Math.round(w / 16) }, (_, i) => `q8 ${i % 2 ? 7 : -7} 16 0`).join(" ")}`} fill="none" stroke={shade(colour, -14)} strokeWidth="3" strokeLinecap="round" />
        ))}
      {shape === "square" ? <rect x={x} y={y - ry} width={w} height={ry * 2} fill={top} /> : <ellipse cx={x + rx} cy={y} rx={rx} ry={ry} fill={top} />}
      {drips}
      {finish === "drip" && (shape === "square" ? <rect x={x} y={y - ry} width={w} height={ry * 2} fill={accent} /> : <ellipse cx={x + rx} cy={y} rx={rx} ry={ry} fill={accent} />)}
      {finish === "rosettes" &&
        Array.from({ length: Math.round(w / 26) }, (_, i) => {
          const cx = x + 13 + i * ((w - 26) / Math.max(Math.round(w / 26) - 1, 1));
          return (
            <g key={i}>
              <circle cx={cx} cy={y + 2} r="10" fill={accent} />
              <circle cx={cx} cy={y + 2} r="5" fill={shade(accent, 22)} />
            </g>
          );
        })}
      {/* piped beads along the base */}
      {Array.from({ length: Math.round(w / 14) }, (_, i) => (
        <circle key={i} cx={x + 7 + i * ((w - 14) / Math.max(Math.round(w / 14) - 1, 1))} cy={y + h + (shape === "square" ? 0 : Math.sin((i / Math.max(Math.round(w / 14) - 1, 1)) * Math.PI) * ry * 0.95)} r="5" fill={shade(colour, 26)} />
      ))}
    </motion.g>
  );
}

function Topper({ type, cx, y, accent, colours }) {
  const gold = "#C9A055";
  switch (type) {
    case "flowers":
      return (
        <g>
          {[
            [-34, 2, colours[1] || "#E9BAB7"],
            [0, -8, "#F8F0E6"],
            [32, 0, colours[2] || "#D98CA0"],
          ].map(([dx, dy, c], i) => (
            <g key={i} transform={`translate(${cx + dx} ${y + dy})`}>
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse key={a} cx="0" cy="-9" rx="7" ry="10" fill={c} transform={`rotate(${a})`} />
              ))}
              <circle r="5" fill={gold} />
            </g>
          ))}
          <path d={`M${cx - 52} ${y + 8} q12 -12 24 -4 M${cx + 50} ${y + 8} q-12 -12 -24 -4`} stroke="#8FA67A" strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      );
    case "butterflies":
      return (
        <g>
          {[
            [-30, -6, 1],
            [8, -26, 0.8],
            [34, -2, 0.9],
          ].map(([dx, dy, s], i) => (
            // framer-motion owns the transform of a motion element, so the
            // static placement lives on a plain wrapper group.
            <g key={i} transform={`translate(${cx + dx} ${y + dy}) scale(${s})`}>
              <motion.g animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 3 + i, ease: "easeInOut" }}>
                <path d="M0 0 C-14 -22 -26 -6 -12 4 C-22 14 -8 20 0 6 C8 20 22 14 12 4 C26 -6 14 -22 0 0Z" fill={i === 1 ? gold : colours[1] || "#E9BAB7"} stroke={gold} strokeWidth="1.2" />
              </motion.g>
            </g>
          ))}
        </g>
      );
    case "fruit":
      return (
        <g>
          {[-36, -18, 0, 18, 36].map((dx, i) => (
            <g key={dx}>
              <circle cx={cx + dx} cy={y - 4 - (i % 2) * 6} r="9" fill={i % 2 ? "#7D3247" : "#C0392B"} />
              <circle cx={cx + dx - 3} cy={y - 7 - (i % 2) * 6} r="2.2" fill="#fff" opacity=".5" />
            </g>
          ))}
          <path d={`M${cx - 6} ${y - 22} q6 -10 14 -8`} stroke="#5E7A3A" strokeWidth="3" fill="none" />
        </g>
      );
    case "chocolates":
      return (
        <g>
          <rect x={cx - 44} y={y - 34} width="8" height="40" rx="4" fill="#E8D3B0" transform={`rotate(-12 ${cx - 40} ${y})`} />
          <rect x={cx + 30} y={y - 38} width="8" height="44" rx="4" fill="#E8D3B0" transform={`rotate(10 ${cx + 34} ${y})`} />
          <rect x={cx - 26} y={y - 28} width="30" height="22" rx="3" fill="#4A2C20" transform={`rotate(-8 ${cx - 11} ${y - 17})`} />
          <rect x={cx + 2} y={y - 24} width="24" height="18" rx="3" fill="#6B4030" transform={`rotate(12 ${cx + 14} ${y - 15})`} />
          <circle cx={cx - 2} cy={y - 4} r="8" fill={accent} />
        </g>
      );
    case "acrylic":
      return (
        <g>
          <line x1={cx - 30} y1={y - 6} x2={cx - 30} y2={y - 30} stroke={gold} strokeWidth="2.5" />
          <line x1={cx + 30} y1={y - 6} x2={cx + 30} y2={y - 30} stroke={gold} strokeWidth="2.5" />
          <text x={cx} y={y - 34} textAnchor="middle" fontFamily="Pinyon Script, cursive" fontSize="34" fill={gold}>
            Celebrate
          </text>
        </g>
      );
    case "candles":
      return (
        <g>
          {[-28, 0, 28].map((dx, i) => (
            <g key={dx}>
              <rect x={cx + dx - 4} y={y - 40} width="8" height="40" rx="3" fill={i === 1 ? colours[1] || "#E9BAB7" : "#F8F0E6"} />
              <motion.path d={`M${cx + dx} ${y - 58} q6 8 0 14 q-6 -6 0 -14z`} fill="#F2B544" animate={{ scaleY: [1, 1.15, 0.95, 1] }} style={{ originX: `${cx + dx}px`, originY: `${y - 44}px` }} transition={{ repeat: Infinity, duration: 1.2 + i * 0.2 }} />
            </g>
          ))}
        </g>
      );
    default:
      return null;
  }
}

export default function CakePreview({ spec = {}, className = "", glow = true }) {
  const gid = useId().replace(/:/g, "");
  const colours = spec.colours?.length ? spec.colours : ["#F3D6D3", "#B4506A"];
  const base = colours[0];
  const accent = spec.finish === "drip" ? colours[1] && colours[1] !== base ? colours[1] : "#5A3527" : colours[1] || "#B4506A";
  const tiers = tiersFor(spec);
  const shape = spec.shape === "square" ? "square" : "round";
  const boardY = 372;
  const sizes = TIER_SIZES.slice(0, tiers);
  let cursor = boardY - 16;
  const placed = sizes.map((s, i) => {
    const scale = tiers === 1 ? 1.12 : 1;
    const w = s.w * scale;
    const h = s.h * scale;
    const y = cursor - h;
    cursor = y - (i === sizes.length - 1 ? 0 : 6);
    return { x: 200 - w / 2, y, w, h };
  });
  const top = placed[placed.length - 1];
  const message = (spec.messageOnBoard || spec.messageOnCake || "").slice(0, 30);

  return (
    <svg viewBox="0 0 400 430" className={className} role="img" aria-label="Preview of your cake design">
      <defs>
        <radialGradient id={`glow-${gid}`} cx=".5" cy=".55" r=".5">
          <stop offset="0" stopColor="#fff" stopOpacity=".9" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`board-${gid}`} x1="0" x2="1">
          <stop offset="0" stopColor="#E3C98F" />
          <stop offset=".5" stopColor="#C9A055" />
          <stop offset="1" stopColor="#A8813F" />
        </linearGradient>
      </defs>
      {glow && <circle cx="200" cy="230" r="190" fill={`url(#glow-${gid})`} />}
      <ellipse cx="200" cy={boardY + 10} rx="178" ry="26" fill="#352621" opacity=".08" />
      <ellipse cx="200" cy={boardY} rx="170" ry="24" fill={`url(#board-${gid})`} />
      <ellipse cx="200" cy={boardY - 3} rx="164" ry="20" fill="#E9D3A2" />

      <AnimatePresence>
        {placed.map((p, i) => (
          <Tier key={`${tiers}-${i}-${shape}`} {...p} index={i} colour={i % 2 && tiers > 1 ? shade(base, 12) : base} accent={accent} finish={spec.finish || "smooth"} shape={shape} gid={gid} />
        ))}
      </AnimatePresence>

      {spec.shape === "heart" && <path d={`M200 ${top.y + top.h * 0.62} c-22 -18 -30 -34 -16 -42 c8 -4 14 0 16 6 c2 -6 8 -10 16 -6 c14 8 6 24 -16 42z`} fill={accent} opacity=".9" />}

      <AnimatePresence mode="wait">
        <motion.g key={spec.topper || "none"} initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
          <Topper type={spec.topper} cx={200} y={top.y - 6} accent={accent} colours={colours} />
        </motion.g>
      </AnimatePresence>

      {message && (
        <text x="200" y={boardY + 7} textAnchor="middle" fontFamily="Pinyon Script, cursive" fontSize={message.length > 20 ? 20 : 26} fill="#7D3247">
          {message}
        </text>
      )}
    </svg>
  );
}
