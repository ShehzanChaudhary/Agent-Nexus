import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Outfit", "system-ui", "sans-serif"],
        sans: ["Outfit", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      colors: {
        base: {
          950: "#0a0a0c",
          900: "#111114",
          850: "#16161a",
          800: "#1c1c21",
          700: "#26262d",
          600: "#3a3a43",
        },
        signal: {
          400: "#5b8cff",
          500: "#3d6bf0",
          600: "#2e54c9",
        },
      },
      boxShadow: {
        diffuse: "0 30px 60px -20px rgba(0,0,0,0.55)",
        "diffuse-sm": "0 12px 30px -10px rgba(0,0,0,0.45)",
        "inner-edge": "inset 0 1px 0 rgba(255,255,255,0.06)",
      },
      borderRadius: {
        "3xl": "1.75rem",
        "4xl": "2.25rem",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-6px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        float: "float 5s ease-in-out infinite",
        shimmer: "shimmer 2.4s linear infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
