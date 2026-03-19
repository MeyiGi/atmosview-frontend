import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["Syne", "sans-serif"],
        body: ["Outfit", "sans-serif"],
        mono: ["DM Mono", "monospace"],
      },
      colors: {
        canvas: "#060B14",
        surface: {
          DEFAULT: "#0D1626",
          raised: "#111D30",
          hover: "#162338",
        },
        border: {
          DEFAULT: "#1A2940",
          bright: "#243852",
          glow: "#2A4870",
        },
        ink: {
          DEFAULT: "#F0F6FF",
          muted: "#8BA4C0",
          dim: "#4A6580",
        },
      },
      animation: {
        "fade-in": "fade-in 0.4s ease-out forwards",
        "fade-in-scale": "fade-in-scale 0.35s ease-out forwards",
        "pulse-glow": "pulse-glow 2.4s ease-in-out infinite",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in-scale": {
          from: { opacity: "0", transform: "scale(0.97)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "pulse-glow": {
          "0%, 100%": { boxShadow: "0 0 8px rgba(56,189,248,0.25)" },
          "50%": { boxShadow: "0 0 20px rgba(56,189,248,0.55)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
