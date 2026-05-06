/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        mono: ["'IBM Plex Mono'", "monospace"],
        sans: ["'DM Sans'", "sans-serif"],
      },
      colors: {
        stellar: {
          50: "#f0fafa",
          100: "#d0f4f4",
          200: "#a3e9e9",
          300: "#5dd4d4",
          400: "#2ab9b9",
          500: "#149c9c",
          600: "#0e7c7c",
          700: "#0d6363",
          800: "#0e5050",
          900: "#0f4343",
        },
        space: {
          900: "#040b14",
          800: "#071525",
          700: "#0c2240",
          600: "#12305a",
        },
      },
      animation: {
        pulse_slow: "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "fade-in": "fadeIn 0.4s ease forwards",
        "slide-up": "slideUp 0.35s ease forwards",
      },
      keyframes: {
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp: { from: { opacity: 0, transform: "translateY(12px)" }, to: { opacity: 1, transform: "translateY(0)" } },
      },
    },
  },
  plugins: [],
};
