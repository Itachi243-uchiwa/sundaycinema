/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#16151a",
        surface: "#1d1c22",
        "surface-2": "#25232b",
        line: "#34323c",
        paper: "#ece7da",
        "paper-dim": "#9c978a",
        red: {
          DEFAULT: "#E83F3F",
          dim: "#5c2222",
          glow: "rgba(232,63,63,0.45)",
        },
        slate: "#6b7c93",
        ochre: "#b8884c",
        seat: "#3a3742",
      },
      fontFamily: {
        display: ["var(--font-grotesk)", "sans-serif"],
        body: ["var(--font-plex)", "sans-serif"],
        mono: ["var(--font-plex-mono)", "monospace"],
      },
      borderRadius: {
        sm: "4px",
        md: "8px",
      },
    },
  },
  plugins: [],
};
