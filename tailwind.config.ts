import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: "#007BFF",
          secondary: "#0056B3",
          deep: "#003B73",
          navy: "#002244",
          bright: "#3399FF",
          sky: "#66B2FF",
          light: "#E6F2FF",
        },
        background: {
          DEFAULT: "#FFFFFF",
          secondary: "#F0F7FF",
        },
        foreground: {
          DEFAULT: "#102A43",
          muted: "#64748B",
        },
        border: {
          DEFAULT: "#D6E4F0",
        },
        success: "#27865B",
      },
    },
  },
  plugins: [],
};

export default config;
