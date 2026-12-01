/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    screens: {
      xs: "560px",
      sm: "600px",
      md: "700px",
      lg: "900px",
      xl: "1024px",
      "max-xs": { max: "559px" },
      "max-sm": { max: "599px" },
      "max-md": { max: "699px" },
      "max-lg": { max: "899px" },
      "max-xl": { max: "1023px" },
    },
    extend: {
      colors: {
        gold: "rgb(var(--gold) / <alpha-value>)",
        "gold-dark": "rgb(var(--gold-dark) / <alpha-value>)",
        "gold-light": "rgb(var(--gold-light) / <alpha-value>)",
        navy: "rgb(var(--navy) / <alpha-value>)",
        "navy-2": "rgb(var(--navy-2) / <alpha-value>)",
        "navy-deep": "rgb(var(--navy-deep) / <alpha-value>)",
        ink: "#1c2333",
        "ink-soft": "#5c6470",
        cream: "rgb(var(--cream) / <alpha-value>)",
        border: "#e7e2d6",
        danger: "#d64545",
        success: "#2e8b57",
      },
      borderRadius: {
        s: "calc(10px * var(--r))",
        m: "calc(16px * var(--r))",
        l: "calc(24px * var(--r))",
        xl: "calc(12px * var(--r))",
        "2xl": "calc(16px * var(--r))",
        "3xl": "calc(24px * var(--r))",
      },
      boxShadow: {
        s: "var(--shadow-s)",
        m: "var(--shadow-m)",
        l: "var(--shadow-l)",
      },
      maxWidth: {
        container: "var(--container)",
      },
      fontFamily: {
        body: ["var(--ff-body)", "Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        heading: ["var(--ff-heading)", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};
