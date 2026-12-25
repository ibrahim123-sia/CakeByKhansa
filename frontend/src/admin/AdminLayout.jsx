import { Suspense, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AnimatePresence, motion } from "framer-motion";
import {
  HiOutlineSquares2X2,
  HiOutlineClipboardDocumentList,
  HiOutlineCalendarDays,
  HiOutlineCake,
  HiOutlineCog6Tooth,
  HiOutlineUsers,
  HiOutlineStar,
  HiOutlineInboxStack,
  HiOutlineArrowTopRightOnSquare,
  HiOutlineArrowRightOnRectangle,
  HiBars3,
  HiXMark,
} from "react-icons/hi2";
import { CakeMark, Logo } from "../components/ui";
import { logout } from "../store/slices";
import { clearAgentLocal } from "../store/agentSlice";
import { cls } from "../lib/format";

const NAV = [
  { to: "/admin", label: "Dashboard", icon: HiOutlineSquares2X2, end: true },
  { to: "/admin/orders", label: "Orders", icon: HiOutlineClipboardDocumentList },
  { to: "/admin/schedule", label: "Kitchen calendar", icon: HiOutlineCalendarDays },
  { to: "/admin/menu", label: "Menu", icon: HiOutlineCake },
  { to: "/admin/customers", label: "Customers", icon: HiOutlineUsers },
  { to: "/admin/reviews", label: "Reviews", icon: HiOutlineStar },
  { to: "/admin/enquiries", label: "Enquiries", icon: HiOutlineInboxStack },
  { to: "/admin/settings", label: "Settings", icon: HiOutlineCog6Tooth },
];

function NavList({ onNavigate }) {
  return (
    <nav className="flex flex-col gap-1" aria-label="Admin">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cls("group flex items-center gap-3 rounded-2xl px-4 py-2.5 text-[13px] transition-colors", isActive ? "bg-cocoa-800 text-cream shadow-soft" : "text-cocoa-600 hover:bg-blush-100/80 hover:text-cocoa-900")
          }
        >
          <Icon className="h-[18px] w-[18px] shrink-0" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export default function AdminLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const user = useSelector((s) => s.auth.user);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  useEffect(() => {
    document.title = "Studio · Cake By Khansa";
  }, []);

  const signOut = () => {
    dispatch(logout());
    dispatch(clearAgentLocal());
    navigate("/");
  };

  const footer = (
    <div className="space-y-1 border-t border-cocoa-800/[.07] pt-4">
      <Link to="/" className="flex items-center gap-3 rounded-2xl px-4 py-2.5 text-[13px] text-cocoa-600 hover:bg-blush-100/80">
        <HiOutlineArrowTopRightOnSquare className="h-[18px] w-[18px]" /> View store
      </Link>
      <button onClick={signOut} className="flex w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-[13px] text-cocoa-600 hover:bg-blush-100/80">
        <HiOutlineArrowRightOnRectangle className="h-[18px] w-[18px]" /> Sign out
      </button>
      {user && (
        <div className="mt-3 flex items-center gap-3 rounded-2xl bg-blush-50 px-4 py-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-500 font-display text-lg text-white">{user.name?.[0] || "K"}</span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-cocoa-800">{user.name}</p>
            <p className="truncate text-[11px] text-cocoa-400">{user.email}</p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-cream print:bg-white">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-cocoa-800/[.06] bg-cream-50/80 px-4 py-6 backdrop-blur lg:flex print:hidden">
        <div className="px-2">
          <Logo compact />
          <p className="mt-1 pl-12 text-[10px] font-medium uppercase tracking-[.3em] text-gold-500">Studio</p>
        </div>
        <div className="mt-8 flex-1 overflow-y-auto">
          <NavList />
        </div>
        {footer}
      </aside>

      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-cocoa-800/[.06] bg-cream/90 px-4 backdrop-blur-xl lg:hidden print:hidden">
        <Logo compact />
        <button onClick={() => setOpen(true)} className="rounded-full p-2.5 hover:bg-blush-100" aria-label="Open admin menu" aria-expanded={open}>
          <HiBars3 className="h-6 w-6" />
        </button>
      </header>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-cocoa-900/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 left-0 flex w-72 flex-col bg-cream px-4 py-5 shadow-lift"
            >
              <div className="flex items-center justify-between px-2">
                <Logo compact />
                <button onClick={() => setOpen(false)} className="rounded-full p-2 hover:bg-blush-100" aria-label="Close admin menu">
                  <HiXMark className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-6 flex-1 overflow-y-auto">
                <NavList onNavigate={() => setOpen(false)} />
              </div>
              {footer}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <main className="lg:pl-64 print:pl-0">
        <div className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6 sm:py-10 lg:px-10 print:p-0">
          <Suspense
            fallback={
              <div className="flex min-h-[50vh] items-center justify-center" role="status" aria-label="Loading">
                <CakeMark className="h-12 w-12 motion-safe:animate-floaty" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
