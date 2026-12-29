import { useState } from "react";
import { useLocation, useOutlet } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { HiXMark } from "react-icons/hi2";
import Header from "./Header";
import Footer from "./Footer";
import CartDrawer from "./CartDrawer";
import ChatWidget from "../agent/ChatWidget";
import { useConfig } from "../../hooks";

function AnnouncementBar() {
  const config = useConfig();
  const [hidden, setHidden] = useState(() => {
    try {
      return sessionStorage.getItem("cbk_announce") === "x";
    } catch {
      return false;
    }
  });
  const a = config?.announcement;
  if (!a?.enabled || !a.text || hidden) return null;
  return (
    <div className="relative bg-cocoa-800 px-10 py-2 text-center text-[11px] tracking-wide text-cream/85 sm:text-[11.5px]">
      <span className="mr-2 hidden text-gold-300 sm:inline">✦</span>
      {a.text}
      <button
        onClick={() => {
          setHidden(true);
          try {
            sessionStorage.setItem("cbk_announce", "x");
          } catch {
            /* ignore */
          }
        }}
        className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full p-2 text-cream/60 hover:text-cream"
        aria-label="Dismiss announcement"
      >
        <HiXMark className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

// While a page fades out, <Outlet /> would already render the next route
// inside it, flashing the new page twice. Each page keeps the outlet it
// mounted with.
function FrozenOutlet() {
  const outlet = useOutlet();
  const [frozen] = useState(outlet);
  return frozen;
}

export default function Layout() {
  const { pathname, search } = useLocation();
  const reduce = useReducedMotion();

  // The old page fades out first; scrolling before that finishes made it
  // jump to its own top for a moment, so the new page starts at the top.
  const toTop = () => window.scrollTo({ top: 0, behavior: "instant" });

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-cocoa-800 focus:px-4 focus:py-2 focus:text-cream">
        Skip to content
      </a>
      <AnnouncementBar />
      <Header />
      <AnimatePresence mode="wait" onExitComplete={toTop}>
        <motion.main
          id="main"
          key={pathname + (pathname === "/menu" ? "" : search)}
          className="flex-1"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, transition: { duration: 0.2 } }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <FrozenOutlet />
        </motion.main>
      </AnimatePresence>
      <Footer />
      <CartDrawer />
      <ChatWidget />
    </div>
  );
}
