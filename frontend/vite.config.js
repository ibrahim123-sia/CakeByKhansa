import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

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
