import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: "#FFFBF5",
        surface: "#FFFFFF",
        ink: "#18181B",
        festive: {
          red: "#D93848",
          "red-dark": "#B42333",
          green: "#0F5132",
          "green-light": "#198754",
          gold: "#E5A93B",
          "gold-soft": "#FDF3DC",
        },
      },
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
        display: ["var(--font-fraunces)", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 4px 24px -6px rgba(24, 24, 27, 0.08), 0 1px 3px rgba(24, 24, 27, 0.05)",
        "card-hover": "0 12px 32px -8px rgba(217, 56, 72, 0.16), 0 2px 6px rgba(24, 24, 27, 0.06)",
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
        float: "float 3.5s ease-in-out infinite",
        shimmer: "shimmer 2.2s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
