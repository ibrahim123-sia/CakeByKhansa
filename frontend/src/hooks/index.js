import { useEffect, useState } from "react";
import { useSelector } from "react-redux";

const SITE = "Cake By Khansa";
// Query parameters that make a different page; everything else (sort, search)
// shares the canonical URL of the page without it.
const CANONICAL_PARAMS = ["category"];

function setMeta(attr, key, value) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", value);
}

function setCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

// Per-page title, description, canonical URL, share tags and structured data.
export function useSeo({ title, description, image, noindex = false, jsonLd } = {}) {
  const ld = jsonLd ? JSON.stringify(jsonLd) : "";
  useEffect(() => {
    const origin = window.location.origin;
    const fullTitle = title ? `${title} · ${SITE}` : `${SITE} · Custom Cakes, Cupcakes & Desserts in Karachi`;
    document.title = fullTitle;

    const params = new URLSearchParams(window.location.search);
    const kept = new URLSearchParams(CANONICAL_PARAMS.filter((k) => params.get(k)).map((k) => [k, params.get(k)]));
    const canonical = `${origin}${window.location.pathname}${kept.toString() ? `?${kept}` : ""}`;
    setCanonical(canonical);

    const img = image ? (/^https?:/.test(image) ? image : `${origin}${image}`) : `${origin}/og-image.jpg`;
    if (description) {
      setMeta("name", "description", description);
      setMeta("property", "og:description", description);
      setMeta("name", "twitter:description", description);
    }
    setMeta("property", "og:title", fullTitle);
    setMeta("name", "twitter:title", fullTitle);
    setMeta("property", "og:url", canonical);
    setMeta("property", "og:image", img);
    setMeta("name", "twitter:image", img);
    setMeta("name", "robots", noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large");

    // Server-rendered cake pages already carry their data; drop it on navigation.
    document.head.querySelectorAll("script[data-page-ld], #ld-product, #ld-breadcrumbs").forEach((el) => el.remove());
    if (ld) {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.dataset.pageLd = "true";
      script.textContent = ld.replace(/</g, "\u003c");
      document.head.appendChild(script);
    }
  }, [title, description, image, noindex, ld]);
}

export const useConfig = () => useSelector((s) => s.config.data);

export function useScrolled(offset = 24) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > offset);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [offset]);
  return scrolled;
}

// Locks page scroll while an overlay is open. iOS Safari ignores overflow on
// <body> alone, so <html> is locked too, and a counter keeps nested overlays
// (a lightbox over the menu, say) from unlocking the page early.
let locks = 0;
export function useScrollLock(active) {
  useEffect(() => {
    if (!active) return undefined;
    const root = document.documentElement;
    if (locks++ === 0) {
      // Keep the layout from shifting where a desktop scrollbar disappears.
      const gap = window.innerWidth - root.clientWidth;
      root.style.overflow = "hidden";
      document.body.style.overflow = "hidden";
      if (gap > 0) document.body.style.paddingRight = `${gap}px`;
    }
    return () => {
      if (--locks === 0) {
        root.style.overflow = "";
        document.body.style.overflow = "";
        document.body.style.paddingRight = "";
      }
    };
  }, [active]);
}

export function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
