import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { HiPaperAirplane, HiStop, HiArrowPath, HiXMark, HiOutlineSparkles, HiOutlineCake, HiOutlineSquares2X2, HiOutlineTruck } from "react-icons/hi2";
import { FaWhatsapp } from "react-icons/fa6";
import Markdown from "./Markdown";
import { BoxCard, ConfirmCard, DatesCard, OrderPlacedCard, ProductsCard, QuoteCard } from "./Cards";
import { closeAgent, loadAgentSession, resetAgentChat, sendAgentMessage, stopAgentReply, toggleAgent } from "../../store/agentSlice";
import { useConfig } from "../../hooks";
import { cls } from "../../lib/format";

const SUGGESTIONS = [
  "Birthday cake for 20 people under Rs. 6,000",
  "Unicorn cake kitna ka hoga 3 lb?",
  "What can you deliver this Friday?",
  "Brownie box for Eid gifts",
  "Eggless options?",
  "Track my order",
];

// Cherry: a cherry like the one on top of Khansa's logo.
export function CherryAvatar({ className = "h-9 w-9" }) {
  return (
    <span className={cls("flex shrink-0 items-center justify-center rounded-full bg-blush-100", className)}>
      <svg viewBox="0 0 32 32" className="h-[62%] w-[62%]" aria-hidden="true">
        <path d="M17 11c1.5-4 4.5-6.5 9-6" fill="none" stroke="#7E6B33" strokeWidth="2" strokeLinecap="round" />
        <path d="M21 6.5c2-1.6 4.6-1.4 5.6.2-2 1.4-4 1.3-5.6-.2z" fill="#8FA67A" />
        <circle cx="15" cy="19" r="9" fill="#B4506A" />
        <circle cx="12" cy="16" r="2.4" fill="#fff" opacity=".45" />
      </svg>
    </span>
  );
}

const Typing = () => (
  <span className="inline-flex gap-1 py-1" aria-label="Cherry is typing">
    {[0, 1, 2].map((i) => (
      <span key={i} className="h-1.5 w-1.5 rounded-full bg-cocoa-400 motion-safe:animate-dot-pulse" style={{ animationDelay: `${i * 0.15}s` }} />
    ))}
  </span>
);

function MessageCards({ cards, isLast }) {
  const pending = useSelector((s) => s.agent.pendingAction);
  return cards.map((c, i) => {
    const key = `${c.type}-${i}`;
    if (c.type === "products") return <ProductsCard key={key} cards={c.cards} />;
    if (c.type === "quote") return <QuoteCard key={key} {...c} />;
    if (c.type === "dates") return isLast ? <DatesCard key={key} dates={c.dates} /> : null;
    if (c.type === "cart_view") return isLast ? <BoxCard key={key} /> : null;
    if (c.type === "confirm") return <ConfirmCard key={key} kind={c.kind} summary={c.summary} live={isLast && Boolean(pending)} />;
    if (c.type === "order") return <OrderPlacedCard key={key} {...c} />;
    return null;
  });
}

function OfflinePanel({ config }) {
  const links = [
    { to: "/custom-cake", label: "Design a custom cake", icon: HiOutlineCake },
    { to: "/menu", label: "Browse the menu", icon: HiOutlineSquares2X2 },
    { to: "/track", label: "Track an order", icon: HiOutlineTruck },
  ];
  return (
    <div className="space-y-2 p-5">
      <p className="text-sm text-cocoa-600">Cherry is taking a little break, but you can still do everything here:</p>
      {links.map((l) => (
        <Link key={l.to} to={l.to} className="flex items-center gap-3 rounded-2xl border border-cocoa-800/[.07] bg-white px-4 py-3 text-sm text-cocoa-700 hover:border-rose-300">
          <l.icon className="text-rose-500" /> {l.label}
        </Link>
      ))}
      {config && (
        <a href={`https://wa.me/${config.brand.whatsapp}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-2xl bg-[#25D366] px-4 py-3 text-sm text-white">
          <FaWhatsapp /> Message Khansa on WhatsApp
        </a>
      )}
    </div>
  );
}

export default function ChatWidget() {
  const dispatch = useDispatch();
  const config = useConfig();
  const { pathname } = useLocation();
  const { open, enabled, messages, streaming, toolLabel, sessionId, sessionLoaded } = useSelector((s) => s.agent);
  const user = useSelector((s) => s.auth.user);
  const [input, setInput] = useState("");
  const [nudge, setNudge] = useState(false);
  const scroller = useRef(null);
  const field = useRef(null);

  useEffect(() => {
    if (open && sessionId && !sessionLoaded) dispatch(loadAgentSession());
    if (open) setTimeout(() => field.current?.focus(), 200);
  }, [open, sessionId, sessionLoaded, dispatch]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages, toolLabel, open]);

  useEffect(() => {
    const el = field.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [input]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && dispatch(closeAgent());
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, dispatch]);

  // A one-time hello bubble after a little while on the site.
  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem("cbk_nudge") === "1";
    } catch {
      /* ignore */
    }
    if (seen) return undefined;
    const t = setTimeout(() => setNudge(true), 9000);
    return () => clearTimeout(t);
  }, []);

  const dismissNudge = () => {
    setNudge(false);
    try {
      sessionStorage.setItem("cbk_nudge", "1");
    } catch {
      /* ignore */
    }
  };

  const send = (text) => {
    const msg = text.trim();
    if (!msg || streaming) return;
    dispatch(sendAgentMessage(msg));
    setInput("");
  };

  if (pathname.startsWith("/admin")) return null;

  return (
    <>
      <div className="fixed bottom-4 right-4 z-[65] flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
        <AnimatePresence>
          {nudge && !open && (
            <motion.div initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10 }} className="relative max-w-[240px] rounded-2xl rounded-br-md bg-cream p-4 pr-8 text-sm text-cocoa-700 shadow-lift">
              <button onClick={dismissNudge} className="absolute right-2 top-2 p-1 text-cocoa-400" aria-label="Dismiss">
                <HiXMark className="h-3.5 w-3.5" />
              </button>
              <p>
                Assalam o Alaikum! I'm <strong className="font-medium">Cherry</strong> 🍒 Need help choosing a cake or a date?
              </p>
              <button
                onClick={() => {
                  dismissNudge();
                  dispatch(toggleAgent());
                }}
                className="mt-2 text-xs font-medium text-rose-600"
              >
                Chat with me →
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        {!open && config && (
          <a href={`https://wa.me/${config.brand.whatsapp}`} target="_blank" rel="noreferrer" className="flex h-11 w-11 items-center justify-center rounded-full bg-[#25D366] text-xl text-white shadow-lift transition hover:scale-105" aria-label="Chat on WhatsApp">
            <FaWhatsapp />
          </a>
        )}
        <button
          onClick={() => {
            dismissNudge();
            dispatch(toggleAgent());
          }}
          className={cls("group flex items-center gap-2 rounded-full bg-cocoa-800 py-2 pl-2 text-cream shadow-lift transition hover:bg-cocoa-900", open ? "pr-2" : "pr-5")}
          aria-label={open ? "Close Cherry" : "Chat with Cherry, our cake assistant"}
          aria-expanded={open}
        >
          {open ? (
            <span className="flex h-10 w-10 items-center justify-center">
              <HiXMark className="h-5 w-5" />
            </span>
          ) : (
            <>
              <CherryAvatar className="h-10 w-10" />
              <span className="text-sm">Ask Cherry</span>
            </>
          )}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-2 bottom-20 top-20 z-[64] flex flex-col overflow-hidden rounded-[28px] border border-cocoa-800/[.06] bg-cream shadow-[0_30px_80px_-20px_rgba(53,38,33,.45)] sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[640px] sm:max-h-[calc(100vh-130px)] sm:w-[400px]"
            role="dialog"
            aria-label="Chat with Cherry"
          >
            <header className="flex items-center gap-3 border-b border-cocoa-800/[.07] bg-gradient-to-r from-blush-100 to-cream px-4 py-3">
              <CherryAvatar className="h-10 w-10" />
              <div className="min-w-0 flex-1">
                <p className="font-display text-xl leading-none text-cocoa-800">Cherry</p>
                <p className="mt-1 flex items-center gap-1.5 text-[11px] text-cocoa-500">
                  <span className={cls("h-1.5 w-1.5 rounded-full", enabled ? "bg-[#2f855a]" : "bg-cocoa-300")} />
                  {enabled ? "Cake assistant · English, اردو, Roman Urdu" : "Offline right now"}
                </p>
              </div>
              {messages.length > 0 && (
                <button onClick={() => dispatch(resetAgentChat())} className="rounded-full p-2 text-cocoa-500 hover:bg-blush-200/60" aria-label="Start a new chat" title="New chat">
                  <HiArrowPath className="h-4 w-4" />
                </button>
              )}
              <button onClick={() => dispatch(closeAgent())} className="rounded-full p-2 text-cocoa-500 hover:bg-blush-200/60" aria-label="Close chat">
                <HiXMark className="h-5 w-5" />
              </button>
            </header>

            {enabled === false ? (
              <OfflinePanel config={config} />
            ) : (
              <>
                <div ref={scroller} className="flex-1 space-y-4 overflow-y-auto px-4 py-5" aria-live="polite">
                  {messages.length === 0 && (
                    <div className="space-y-4">
                      <div className="flex gap-2.5">
                        <CherryAvatar className="h-8 w-8" />
                        <div className="rounded-2xl rounded-tl-md bg-white px-4 py-3 text-sm text-cocoa-700 shadow-soft">
                          <p>
                            Assalam o Alaikum{user ? `, ${user.name.split(" ")[0]}` : ""}! I'm Cherry 🍒
                          </p>
                          <p className="mt-1.5">I can suggest cakes, price a custom design, check open dates and place your order. Aap Urdu mein bhi baat kar sakte hain.</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pl-10">
                        {SUGGESTIONS.map((s) => (
                          <button key={s} onClick={() => send(s)} className="chip bg-white text-[11.5px] hover:border-rose-300">
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {messages.map((m, idx) =>
                    m.role === "user" ? (
                      <div key={m.id} className="flex justify-end">
                        <p className={cls("max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tr-md px-4 py-2.5 text-sm", m.action ? "border border-cocoa-800/15 text-cocoa-600" : "bg-cocoa-800 text-cream")}>{m.text}</p>
                      </div>
                    ) : (
                      <div key={m.id} className="flex gap-2.5">
                        <CherryAvatar className="h-8 w-8" />
                        <div className="min-w-0 flex-1 space-y-2.5">
                          {(m.text || m.status === "streaming") && (
                            <div className={cls("inline-block max-w-full rounded-2xl rounded-tl-md px-4 py-2.5 text-sm leading-relaxed shadow-soft", m.error ? "bg-rose-500/10 text-rose-700" : "bg-white text-cocoa-700")}>
                              {m.text ? <Markdown text={m.text} /> : <Typing />}
                              {m.status === "streaming" && m.text && toolLabel && <p className="mt-1 text-[11px] italic text-cocoa-400">{toolLabel}…</p>}
                            </div>
                          )}
                          {m.status === "streaming" && !m.text && toolLabel && (
                            <p className="flex items-center gap-1.5 text-[11px] text-cocoa-400">
                              <HiOutlineSparkles className="text-rose-400 motion-safe:animate-pulse" /> {toolLabel}…
                            </p>
                          )}
                          <MessageCards cards={m.cards} isLast={idx === messages.length - 1} />
                        </div>
                      </div>
                    )
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    send(input);
                  }}
                  className="border-t border-cocoa-800/[.07] bg-white/60 p-3"
                >
                  <div className="flex items-end gap-2 rounded-3xl border border-cocoa-800/10 bg-white px-3 py-2 transition focus-within:border-rose-300 focus-within:ring-4 focus-within:ring-rose-400/10">
                    <textarea
                      ref={field}
                      rows={1}
                      value={input}
                      maxLength={1000}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          send(input);
                        }
                      }}
                      placeholder="Ask about cakes, dates, prices…"
                      className="max-h-[120px] min-h-[36px] flex-1 resize-none bg-transparent py-2 text-sm text-cocoa-800 placeholder:text-cocoa-300 focus:outline-none"
                      aria-label="Message Cherry"
                    />
                    {streaming ? (
                      <button type="button" onClick={stopAgentReply} className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cocoa-800 text-cream" aria-label="Stop">
                        <HiStop className="h-4 w-4" />
                      </button>
                    ) : (
                      <button disabled={!input.trim()} className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-500 text-white transition disabled:bg-cocoa-200" aria-label="Send">
                        <HiPaperAirplane className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1.5 text-center text-[10px] text-cocoa-400">Cherry can make mistakes. Orders are always confirmed before they're placed.</p>
                </form>
              </>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
