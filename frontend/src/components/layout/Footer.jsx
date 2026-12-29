import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { FaWhatsapp, FaInstagram, FaTiktok } from "react-icons/fa6";
import { HiOutlineMapPin, HiOutlineClock, HiOutlineEnvelope, HiArrowRight } from "react-icons/hi2";
import { Logo, Scallop, Spinner } from "../ui";
import { useConfig } from "../../hooks";
import api, { errorMessage } from "../../lib/api";

const COLUMNS = [
  {
    title: "Shop",
    links: [
      ["/menu", "Full menu"],
      ["/menu?category=bento", "Bento cakes"],
      ["/menu?category=theme", "Theme cakes"],
      ["/menu?category=cupcakes", "Cupcakes"],
      ["/menu?category=brownies", "Brownies"],
      ["/menu?category=gifts", "Gift boxes"],
    ],
  },
  {
    title: "Studio",
    links: [
      ["/custom-cake", "Design your cake"],
      ["/gallery", "Gallery"],
      ["/classes", "Baking classes"],
      ["/about", "Our story"],
      ["/contact", "Corporate orders"],
    ],
  },
  {
    title: "Help",
    links: [
      ["/track", "Track your order"],
      ["/faq", "FAQs"],
      ["/policies", "Delivery & policies"],
      ["/contact", "Contact us"],
      ["/account", "My account"],
    ],
  },
];

export default function Footer() {
  const config = useConfig();
  const brand = config?.brand;
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  const subscribe = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post("/store/subscribe", { email });
      toast.success(data.message);
      setEmail("");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <footer className="relative mt-16 bg-cocoa-800 text-cream/75 sm:mt-24">
      <Scallop color="#352621" flip className="absolute -top-5 left-0" />
      <div className="container-page grid gap-10 pb-10 pt-14 sm:gap-12 sm:pt-16 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Logo light />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-cream/60">
            {brand?.tagline || "Custom cakes, cupcakes & desserts — baked at home, made to remember."}
          </p>
          <form onSubmit={subscribe} className="mt-7 max-w-sm">
            <label htmlFor="newsletter" className="text-xs font-medium uppercase tracking-[.2em] text-gold-300">
              Seasonal menus & Eid pre-orders
            </label>
            <div className="mt-3 flex rounded-full border border-cream/15 bg-cream/5 p-1 focus-within:border-gold-300/60">
              <input id="newsletter" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email" className="min-w-0 flex-1 bg-transparent px-4 text-sm text-cream placeholder:text-cream/35 focus:outline-none" />
              <button disabled={busy} className="flex h-10 w-10 items-center justify-center rounded-full bg-gold-400 text-cocoa-900 transition hover:bg-gold-300" aria-label="Subscribe">
                {busy ? <Spinner /> : <HiArrowRight />}
              </button>
            </div>
          </form>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-5">
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="font-sans text-xs font-medium uppercase tracking-[.2em] text-gold-300">{col.title}</h3>
              <ul className="mt-3 space-y-0.5 text-sm">
                {col.links.map(([to, label]) => (
                  <li key={label}>
                    <Link to={to} className="inline-block py-1.5 text-cream/70 hover:text-cream">
                      <span className="link-underline">{label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="space-y-4 text-sm lg:col-span-3">
          <h3 className="font-sans text-xs font-medium uppercase tracking-[.2em] text-gold-300">Say hello</h3>
          {brand && (
            <>
              <p className="flex gap-3">
                <HiOutlineMapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" /> Home studio, {brand.area}, {brand.city}
              </p>
              <p className="flex gap-3">
                <HiOutlineClock className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" /> {brand.hours}
              </p>
              <a href={`mailto:${brand.email}`} className="flex min-w-0 gap-3 break-all hover:text-cream">
                <HiOutlineEnvelope className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" /> {brand.email}
              </a>
              <div className="flex gap-2 pt-2">
                <a href={`https://wa.me/${brand.whatsapp}`} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/15 transition hover:border-gold-300 hover:text-gold-300">
                  <FaWhatsapp />
                </a>
                <a href={`https://instagram.com/${brand.instagram}`} target="_blank" rel="noreferrer" aria-label="Instagram" className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/15 transition hover:border-gold-300 hover:text-gold-300">
                  <FaInstagram />
                </a>
                <a href={`https://tiktok.com/@${brand.tiktok}`} target="_blank" rel="noreferrer" aria-label="TikTok" className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/15 transition hover:border-gold-300 hover:text-gold-300">
                  <FaTiktok />
                </a>
              </div>
            </>
          )}
        </div>
      </div>
      <div className="container-page">
        <div className="hairline opacity-30" />
        <div className="flex flex-col items-center justify-between gap-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-6 text-center text-xs text-cream/45 sm:flex-row sm:pb-6 sm:text-left">
          <p>© {new Date().getFullYear()} Cake By Khansa. Baked with love in Karachi.</p>
          <p>100% halal · No gelatin · No alcohol · Eggless on request</p>
        </div>
      </div>
    </footer>
  );
}
