import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#1769C2", // blueprint primary blue
          bright: "#247DE8",
          deep: "#12579f",
          dark: "#0e4a8a",
          pale: "#F3F7FC", // blueprint light
          soft: "#edf4ff",
          line: "#e7edf5",
        },
        ink: "#14243A", // blueprint navy
        navy: "#14243A", // blueprint navy
        muted: "#68758a",
      },
      fontFamily: {
        sans: ["var(--font-dm-sans)", "'DM Sans'", "Arial", "sans-serif"],
        display: ["var(--font-manrope)", "Manrope", "'DM Sans'", "Arial", "sans-serif"],
      },
      maxWidth: {
        store: "1280px",
      },
      boxShadow: {
        card: "0 12px 28px rgba(26, 63, 112, 0.07)",
        primary: "0 5px 14px rgba(36, 125, 232, 0.17)",
        lift: "0 16px 34px rgba(26, 63, 112, 0.12)",
        soft: "0 2px 12px rgba(23, 63, 112, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
