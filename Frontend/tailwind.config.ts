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
        // Names same rakhe hain taaki purane components na tootein, values ab LIGHT hain
        base: {
          950: "#faf9f7", // page background (landing jaisa off-white)
          900: "#ffffff", // cards, sidebar, panels
          850: "#f5f4f1", // inputs, hover surfaces
          800: "#e8e6e1", // borders
          700: "#d6d3cc", // stronger borders, scrollbar
          600: "#b8b4aa",
        },
        // Landing ke logo wala indigo
        signal: {
          400: "#818cf8",
          500: "#6366f1",
          600: "#4f46e5",
        },
      },
      boxShadow: {
        diffuse: "0 24px 48px -16px rgba(24,24,27,0.12)",
        "diffuse-sm": "0 8px 20px -8px rgba(24,24,27,0.15)",
        "inner-edge": "inset 0 1px 0 rgba(255,255,255,0.8)",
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