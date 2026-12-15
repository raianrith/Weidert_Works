import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#112721",
        paper: "#F7F4F3",
        card: "#FFFFFF",
        line: "#D9E0DC",
        brand: "#FF6700",
        copper: "#C2410C",
        moss: "#1F6B56",
        muted: "#5C6763",
        gold: "#CCA92C",
        bronze: "#A86A40",
      },
      fontFamily: {
        sans: ["var(--font-outfit)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-fraunces)", "ui-serif", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 1px 0 rgba(17, 39, 33, 0.05), 0 16px 40px rgba(17, 39, 33, 0.08)",
      },
      transitionTimingFunction: {
        out: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
