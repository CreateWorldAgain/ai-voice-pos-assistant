/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#FBFAF6",
        page: "#EDE8DC",
        ink: "#1C1B19",
        "ink-soft": "#5B564C",
        register: {
          DEFAULT: "#0F6B4C",
          dark: "#0B4F39",
          light: "#E4F1EC",
        },
        ai: {
          DEFAULT: "#5B4FDB",
          dark: "#4238B0",
          light: "#EBE9FB",
        },
        amber: {
          DEFAULT: "#E8A33D",
          dark: "#C97F1F",
        },
        void: {
          DEFAULT: "#B3432D",
        },
        hairline: "#D8D3C6",
      },
      fontFamily: {
        mono: ["'Space Mono'", "ui-monospace", "monospace"],
        sans: ["'Inter'", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        paper: "0 1px 2px rgba(28,27,25,0.06), 0 8px 24px rgba(28,27,25,0.10)",
      },
      keyframes: {
        "pulse-ring": {
          "0%": { transform: "scale(0.9)", opacity: "0.7" },
          "70%": { transform: "scale(1.6)", opacity: "0" },
          "100%": { transform: "scale(1.6)", opacity: "0" },
        },
      },
      animation: {
        "pulse-ring": "pulse-ring 1.6s cubic-bezier(0.2,0.6,0.4,1) infinite",
      },
    },
  },
  plugins: [],
};
