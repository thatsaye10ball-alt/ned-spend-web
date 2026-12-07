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
          DEFAULT: "#247DE8",
          deep: "#1a5fb8",
          dark: "#1459b8",
          pale: "#f3f7ff",
          soft: "#edf4ff",
          line: "#e7edf5",
        },
        ink: "#17243a",
        muted: "#68758a",
      },
      fontFamily: {
        sans: ["'DM Sans'", "Arial", "sans-serif"],
        display: ["Manrope", "'DM Sans'", "Arial", "sans-serif"],
      },
      maxWidth: {
        store: "1240px",
      },
      boxShadow: {
        card: "0 12px 28px rgba(26, 63, 112, 0.07)",
        primary: "0 5px 14px rgba(36, 125, 232, 0.17)",
      },
    },
  },
  plugins: [],
};

export default config;
