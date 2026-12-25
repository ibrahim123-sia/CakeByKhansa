import { useEffect, useState } from "react";
import { useSelector } from "react-redux";

const SITE = "Cake By Khansa";

// Per-page title, description and canonical link.
export function useSeo({ title, description, image, noindex = false } = {}) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : `${SITE} · Custom Cakes, Cupcakes & Desserts in Karachi`;
    const set = (selector, attr, value) => {
      let el = document.head.querySelector(selector);
      if (!el) {
        el = document.createElement("meta");
        const [, key, name] = selector.match(/\[(\w+)="([^"]+)"\]/);
        el.setAttribute(key, name);
        document.head.appendChild(el);
      }
      el.setAttribute(attr, value);
    };
    if (description) {
      set('meta[name="description"]', "content", description);
      set('meta[property="og:description"]', "content", description);
    }
    set('meta[property="og:title"]', "content", document.title);
    if (image) set('meta[property="og:image"]', "content", image);
    set('meta[name="robots"]', "content", noindex ? "noindex" : "index,follow");
  }, [title, description, image, noindex]);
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

export function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
