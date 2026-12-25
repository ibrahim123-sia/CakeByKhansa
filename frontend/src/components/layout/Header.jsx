import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import { HiOutlineShoppingBag, HiOutlineUser, HiBars3, HiXMark, HiArrowRight } from "react-icons/hi2";
import { FaWhatsapp, FaInstagram } from "react-icons/fa6";
import { Logo } from "../ui";
import { openCart } from "../../store/slices";
import { useConfig, useScrolled } from "../../hooks";
import { cls } from "../../lib/format";

const NAV = [
  { to: "/menu", label: "Menu" },
  { to: "/custom-cake", label: "Design your cake" },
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

  useEffect(() => {
    document.body.style.overflow = mobile ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobile]);

  return (
    <header className={cls("sticky top-0 z-50 transition-[background-color,box-shadow,backdrop-filter] duration-500", overHero ? "bg-transparent" : "bg-cream/85 shadow-[0_1px_0_rgba(53,38,33,.06)] backdrop-blur-xl")}>
      <div className="container-page flex h-[var(--header-h)] items-center justify-between gap-4">
        <Logo compact={scrolled} />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main" onMouseLeave={() => setMega(false)}>
          {NAV.map((item) => (
            <div key={item.to} onMouseEnter={() => setMega(item.to === "/menu")} className="relative">
              <NavLink
                to={item.to}
                className={({ isActive }) => cls("relative rounded-full px-4 py-2 text-[13px] tracking-wide transition-colors", isActive ? "text-rose-600" : "text-cocoa-700 hover:text-rose-600")}
              >
                {({ isActive }) => (
                  <>
                    {item.label}
                    {isActive && <motion.span layoutId="nav-dot" className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-rose-500" />}
                  </>
                )}
              </NavLink>
            </div>
          ))}
          <AnimatePresence>
            {mega && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.25 }}
                className="absolute left-1/2 top-[calc(var(--header-h)-8px)] w-[760px] -translate-x-1/2 rounded-[28px] border border-cocoa-800/5 bg-cream/95 p-5 shadow-lift backdrop-blur-xl"
              >
                <div className="grid grid-cols-3 gap-3">
                  {MENU_PREVIEW.map((m) => (
                    <Link key={m.to} to={m.to} className="group flex items-center gap-3 rounded-2xl p-2 transition hover:bg-blush-100/70">
                      <img src={m.img} alt="" className="h-14 w-14 rounded-xl object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
                      <span className="text-sm text-cocoa-700 group-hover:text-rose-600">{m.label}</span>
                    </Link>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between rounded-2xl bg-blush-100/70 px-5 py-3 text-sm">
                  <span className="text-cocoa-600">Have something special in mind?</span>
                  <Link to="/custom-cake" className="inline-flex items-center gap-1.5 font-medium text-rose-600">
                    Design a custom cake <HiArrowRight />
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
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
            Order now
          </Link>
          <button onClick={() => setMobile(true)} className="rounded-full p-2.5 text-cocoa-800 hover:bg-blush-100 lg:hidden" aria-label="Open menu" aria-expanded={mobile}>
            <HiBars3 className="h-6 w-6" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobile && (
          <motion.div className="fixed inset-0 z-[60] flex flex-col bg-cream lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <div className="container-page flex h-[var(--header-h)] items-center justify-between">
              <Logo compact />
              <button onClick={() => setMobile(false)} className="rounded-full p-2.5 hover:bg-blush-100" aria-label="Close menu">
                <HiXMark className="h-6 w-6" />
              </button>
            </div>
            <nav className="container-page flex flex-1 flex-col justify-center gap-1 pb-10" aria-label="Mobile">
              {[{ to: "/", label: "Home" }, ...NAV, { to: "/track", label: "Track order" }, { to: user ? "/account" : "/login", label: user ? "My account" : "Sign in" }].map((item, i) => (
                <motion.div key={item.to} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i, duration: 0.4 }}>
                  <NavLink to={item.to} className={({ isActive }) => cls("block py-2 font-display text-4xl", isActive ? "text-rose-500" : "text-cocoa-800")}>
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
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
