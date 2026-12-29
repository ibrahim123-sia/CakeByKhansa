import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { HiOutlineShoppingBag, HiOutlineUser, HiBars3, HiXMark, HiArrowRight, HiChevronDown } from "react-icons/hi2";
import { FaWhatsapp, FaInstagram } from "react-icons/fa6";
import { Logo } from "../ui";
import { openCart } from "../../store/slices";
import { useConfig, useScrolled, useScrollLock } from "../../hooks";
import { cls } from "../../lib/format";

const NAV = [
  { to: "/menu", label: "Menu", mega: true },
  { to: "/gallery", label: "Gallery" },
  { to: "/classes", label: "Classes" },
  { to: "/about", label: "Our story" },
];

const MENU_PREVIEW = [
  { to: "/menu?category=signature", label: "Signature cakes", img: "/images/cakes/vintage-bow.webp" },
  { to: "/menu?category=bento", label: "Bento cakes", img: "/images/cakes/be-mine-bento.webp" },
  { to: "/menu?category=theme", label: "Theme cakes", img: "/images/cakes/unicorn-dream-theme.webp" },
  { to: "/menu?category=celebration", label: "Nikkah & celebrations", img: "/images/cakes/bride-to-be-gold.webp" },
  { to: "/menu?category=cupcakes", label: "Cupcakes", img: "/images/cakes/rose-swirl-cupcakes.webp" },
  { to: "/menu?category=brownies", label: "Brownies & tubs", img: "/images/cakes/brownie-gift-box.webp" },
];

export default function Header() {
  const dispatch = useDispatch();
  const config = useConfig();
  const { pathname } = useLocation();
  const scrolled = useScrolled(12);
  const count = useSelector((s) => s.cart.data.itemCount);
  const user = useSelector((s) => s.auth.user);
  const [mobile, setMobile] = useState(false);
  const [mega, setMega] = useState(false);
  const overHero = pathname === "/" && !scrolled;

  useEffect(() => {
    setMobile(false);
    setMega(false);
  }, [pathname]);

  useScrollLock(mobile);

  useEffect(() => {
    if (!mobile) return undefined;
    const onKey = (e) => e.key === "Escape" && setMobile(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobile]);

  return (
    <header className={cls("sticky top-0 z-50 transition-[background-color,box-shadow,backdrop-filter] duration-500", overHero ? "bg-transparent" : "bg-cream/85 shadow-[0_1px_0_rgba(53,38,33,.06)] backdrop-blur-xl")}>
      <div className="container-page flex h-[var(--header-h)] items-center justify-between gap-4">
        <Logo compact={scrolled} />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV.map((item) => (
            <div
              key={item.to}
              className="relative"
              onMouseEnter={() => item.mega && setMega(true)}
              onMouseLeave={() => item.mega && setMega(false)}
              onFocus={() => item.mega && setMega(true)}
              onBlur={(e) => item.mega && !e.currentTarget.contains(e.relatedTarget) && setMega(false)}
              onKeyDown={(e) => e.key === "Escape" && setMega(false)}
            >
              <NavLink
                to={item.to}
                aria-expanded={item.mega ? mega : undefined}
                className={({ isActive }) => cls("relative inline-flex items-center gap-1 rounded-full px-4 py-2 text-[13px] tracking-wide transition-colors", isActive ? "text-rose-600" : "text-cocoa-700 hover:text-rose-600")}
              >
                {({ isActive }) => (
                  <>
                    {item.label}
                    {item.mega && <HiChevronDown className={cls("h-3 w-3 transition-transform duration-300", mega && "rotate-180")} />}
                    {isActive && <motion.span layoutId="nav-dot" className="absolute inset-x-0 -bottom-0.5 mx-auto h-1 w-1 rounded-full bg-rose-500" />}
                  </>
                )}
              </NavLink>
              {item.mega && (
                <AnimatePresence>
                  {mega && (
                    // The plain wrapper does the positioning (framer-motion owns the
                    // transform of the animated panel) and its top padding bridges
                    // the gap so the panel doesn't close on the way down.
                    <div className="absolute left-0 top-full z-50 pt-3">
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8 }}
                        transition={{ duration: 0.2 }}
                        className="w-[600px] rounded-3xl border border-cocoa-800/10 bg-cream p-4 shadow-lift"
                      >
                        <div className="grid grid-cols-2 gap-1">
                          {MENU_PREVIEW.map((m) => (
                            <Link key={m.to} to={m.to} className="group flex items-center gap-3 rounded-2xl p-2 transition hover:bg-blush-100/70">
                              <img src={m.img} alt="" className="h-12 w-12 rounded-xl object-cover" loading="lazy" />
                              <span className="text-sm text-cocoa-700 group-hover:text-rose-600">{m.label}</span>
                            </Link>
                          ))}
                        </div>
                        <Link to="/menu" className="mt-3 flex items-center justify-between rounded-2xl bg-blush-100/70 px-4 py-3 text-sm font-medium text-cocoa-800 hover:text-rose-600">
                          See the full menu <HiArrowRight />
                        </Link>
                      </motion.div>
                    </div>
                  )}
                </AnimatePresence>
              )}
            </div>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <Link to={user ? (user.role === "admin" ? "/admin" : "/account") : "/login"} className="hidden rounded-full p-2.5 text-cocoa-700 transition hover:bg-blush-100 sm:inline-flex" aria-label={user ? "Your account" : "Sign in"}>
            <HiOutlineUser className="h-[22px] w-[22px]" />
          </Link>
          <button onClick={() => dispatch(openCart())} className="relative rounded-full p-2.5 text-cocoa-700 transition hover:bg-blush-100" aria-label={`Your box, ${count} item${count === 1 ? "" : "s"}`}>
            <HiOutlineShoppingBag className="h-[22px] w-[22px]" />
            <AnimatePresence>
              {count > 0 && (
                <motion.span key={count} initial={{ scale: 0.4 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-medium text-white">
                  {count}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
          <Link to="/custom-cake" className="btn-primary btn-sm ml-2 hidden md:inline-flex">
            Design your cake
          </Link>
          <button onClick={() => setMobile(true)} className="rounded-full p-2.5 text-cocoa-800 hover:bg-blush-100 lg:hidden" aria-label="Open menu" aria-expanded={mobile}>
            <HiBars3 className="h-6 w-6" />
          </button>
        </div>
      </div>

      {/* Portalled: the header's backdrop blur would otherwise become the
          containing block of this fixed overlay and clip it to the header. */}
      {createPortal(
        <AnimatePresence>
          {mobile && (
            <motion.div className="fixed inset-0 z-[80] flex flex-col bg-cream pb-[env(safe-area-inset-bottom)] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
              <div className="container-page flex h-[var(--header-h)] shrink-0 items-center justify-between">
                <Logo compact />
                <button onClick={() => setMobile(false)} className="rounded-full p-2.5 hover:bg-blush-100" aria-label="Close menu">
                  <HiXMark className="h-6 w-6" />
                </button>
              </div>
              <nav className="container-page flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain py-6" aria-label="Mobile">
                <div className="my-auto">
                  {[{ to: "/", label: "Home" }, NAV[0], { to: "/custom-cake", label: "Design your cake" }, ...NAV.slice(1), { to: "/track", label: "Track order" }, { to: user ? "/account" : "/login", label: user ? "My account" : "Sign in" }].map((item, i) => (
                    <motion.div key={item.to} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i, duration: 0.4 }}>
                      <NavLink to={item.to} onClick={() => setMobile(false)} className={({ isActive }) => cls("block py-1.5 font-display text-[2rem] leading-tight sm:text-4xl", isActive ? "text-rose-500" : "text-cocoa-800")}>
                        {item.label}
                      </NavLink>
                    </motion.div>
                  ))}
                  {config && (
                    <div className="mt-8 flex gap-3">
                      <a href={`https://wa.me/${config.brand.whatsapp}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm">
                        <FaWhatsapp /> WhatsApp
                      </a>
                      <a href={`https://instagram.com/${config.brand.instagram}`} target="_blank" rel="noreferrer" className="btn-outline btn-sm">
                        <FaInstagram /> Instagram
                      </a>
                    </div>
                  )}
                </div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </header>
  );
}
