/**
 * NativeWind runs on Tailwind v3, so config lives here rather than in CSS like next-web's Tailwind v4.
 * Tailwind loads TypeScript here, so the colours come straight from the same file Paper's theme uses.
 */
const { brandColors } = require("./src/theme/colors.ts");

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  // "class" rather than the default "media": on web NativeWind throws if anything toggles the colour scheme otherwise.
  darkMode: "class",
  theme: {
    extend: {
      colors: brandColors,
    },
  },
};
