import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Absolute URLs in index.html (share images, structured data) need the public
// origin; SITE_URL is set on Vercel and can point at a custom domain later.
process.env.VITE_SITE_URL ||= (process.env.SITE_URL || "https://cake-by-khansa.vercel.app").replace(/\/$/, "");

// In development the API runs on :9000; /api and /uploads are proxied so the
// storefront can use relative URLs everywhere.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": { target: process.env.VITE_API_PROXY || "http://localhost:9000", changeOrigin: true },
      "/uploads": { target: process.env.VITE_API_PROXY || "http://localhost:9000", changeOrigin: true },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: { react: ["react", "react-dom", "react-router-dom"], motion: ["framer-motion"] },
      },
    },
  },
});
