import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#05060a",
        abyss: "#0a0d14",
        panel: "#0e121c",
        edge: "#1a2130",
        line: "#232c40",
        neon: "#b6f34c",
        cyanx: "#4ce3f3",
        vio: "#8b7cf6",
        amber: "#f3c44c",
        danger: "#f36c4c",
        mute: "#8b94a7",
        faint: "#5b6478",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "Consolas", "monospace"],
      },
      boxShadow: {
        glow: "0 0 24px rgba(182, 243, 76, 0.15)",
        card: "0 8px 30px rgba(0, 0, 0, 0.35)",
        pop: "0 12px 40px rgba(0, 0, 0, 0.5)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-400px 0" },
          "100%": { backgroundPosition: "400px 0" },
        },
        "pulse-dot": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.35" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s ease both",
        shimmer: "shimmer 2.2s linear infinite",
        "pulse-dot": "pulse-dot 1.6s ease-in-out infinite",
        marquee: "marquee 30s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
