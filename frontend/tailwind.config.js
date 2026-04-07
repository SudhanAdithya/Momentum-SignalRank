/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        slateBrand: "#0f172a",
        sand: "#f8fafc",
        accent: "#1d4ed8",
        success: "#0f766e",
        warning: "#c2410c",
      },
      boxShadow: {
        panel: "0 20px 45px -25px rgba(15, 23, 42, 0.35)",
      },
    },
  },
  plugins: [],
};

