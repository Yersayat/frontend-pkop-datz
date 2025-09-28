/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{vue,js,ts}"],
  theme: {
    extend: {
      colors: {
        border: "#d0d7de",
        panel: "#ffffff",
        muted: "#6b7280",
        ok: "#067647",
        err: "#d92d20",
        warn: "#b26b00",
        bar: "#3b82f6"
      },
      boxShadow: {
        card: "0 1px 2px rgba(0,0,0,0.05)"
      },
      borderRadius: {
        xl2: "1rem"
      }
    }
  },
  plugins: []
};
