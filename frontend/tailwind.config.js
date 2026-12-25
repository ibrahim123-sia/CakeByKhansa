/** @type {import('tailwindcss').Config} */
// Palette taken from Khansa's logo: blush background, rose script, gold
// ring and cocoa lettering.
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        cream: { DEFAULT: "#FBF6F0", 50: "#FFFDFA", 100: "#F8F0E6", 200: "#F1E4D5" },
        blush: { 50: "#FDF6F5", 100: "#F9E8E6", 200: "#F3D6D3", 300: "#E9BAB7", 400: "#DC9A9A" },
        rose: { 300: "#D98CA0", 400: "#C66B84", 500: "#B4506A", 600: "#9A3F58", 700: "#7D3247", 800: "#5E2536" },
        gold: { 200: "#F0E0BB", 300: "#E3C98F", 400: "#D2AD67", 500: "#BF9550", 600: "#9E7839" },
        cocoa: { 200: "#CFC2B9", 300: "#A99488", 400: "#8C766A", 500: "#6E5A4F", 600: "#57453C", 700: "#46362F", 800: "#352621", 900: "#251A16" },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', "Georgia", "serif"],
        sans: ["Poppins", "system-ui", "sans-serif"],
        script: ['"Pinyon Script"', "cursive"],
      },
      fontSize: {
        "display-xl": ["clamp(3rem, 7.5vw, 6.5rem)", { lineHeight: "0.95", letterSpacing: "-0.02em" }],
        "display-lg": ["clamp(2.4rem, 5vw, 4.25rem)", { lineHeight: "1", letterSpacing: "-0.015em" }],
        "display-md": ["clamp(1.9rem, 3.4vw, 3rem)", { lineHeight: "1.05", letterSpacing: "-0.01em" }],
      },
      letterSpacing: { brand: "0.32em" },
      boxShadow: {
        soft: "0 1px 2px rgba(53,38,33,.04), 0 8px 24px -12px rgba(53,38,33,.18)",
        lift: "0 2px 4px rgba(53,38,33,.05), 0 24px 48px -20px rgba(53,38,33,.28)",
        ring: "0 0 0 1px rgba(191,149,80,.35)",
      },
      borderRadius: { arch: "999px 999px 24px 24px" },
      keyframes: {
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        floaty: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-10px)" } },
        "dot-pulse": { "0%,80%,100%": { opacity: ".25", transform: "scale(.8)" }, "40%": { opacity: "1", transform: "scale(1)" } },
        shimmer: { from: { backgroundPosition: "-200% 0" }, to: { backgroundPosition: "200% 0" } },
        "spin-slow": { to: { transform: "rotate(360deg)" } },
      },
      animation: {
        marquee: "marquee 38s linear infinite",
        floaty: "floaty 6s ease-in-out infinite",
        "dot-pulse": "dot-pulse 1.2s ease-in-out infinite",
        shimmer: "shimmer 1.6s linear infinite",
        "spin-slow": "spin-slow 40s linear infinite",
      },
    },
  },
  plugins: [],
};
