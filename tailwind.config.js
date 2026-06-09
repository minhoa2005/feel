/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  darkMode: "class",
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: "#6C5CE7",
        "primary-light": "#A29BFE",
        surface: "#FFFFFF",
        "surface-dark": "#1A1A2E",
        muted: "#636E72",
      },
    },
  },
  plugins: [],
};
