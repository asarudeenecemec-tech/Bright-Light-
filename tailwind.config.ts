import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          50: "#f3f6fb",
          100: "#e5ebf5",
          200: "#c9d6e9",
          300: "#9db5d5",
          400: "#6a8fbc",
          500: "#4770a0",
          600: "#355985",
          700: "#2c476c",
          800: "#1f3250",
          900: "#14233b",
          950: "#0b1628",
        },
        ember: {
          50: "#fff7ed",
          100: "#ffedd5",
          200: "#fed7aa",
          300: "#fdba74",
          400: "#fb923c",
          500: "#f97316",
          600: "#ea580c",
          700: "#c2410c",
          800: "#9a3412",
          900: "#7c2d12",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(11,22,40,.04), 0 12px 32px -12px rgba(11,22,40,.16)",
        lift: "0 24px 60px -24px rgba(11,22,40,.35)",
      },
    },
  },
  plugins: [],
};

export default config;
