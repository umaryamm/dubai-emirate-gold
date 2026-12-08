import type { Config } from "tailwindcss";

// Client's colour scheme: emerald + gold on cream/white
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        emerald: {
          DEFAULT: "#063D2B",
          deep: "#042A1E",
          line: "#0F5A40",
          soft: "#E9E1C9",
        },
        gold: {
          DEFAULT: "#C9A23F",
          light: "#E2C26A",
          text: "#8C6A12",
          heading: "#A9852C",
          metal: "#D4AF37",
        },
        cream: "#FBF8F1",
        sand: "#E8DDBF",
        ink: "#1B2A22",
        muted: "#55625A",
        night: "#17130D",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        serif: ["var(--font-playfair)", "Georgia", "serif"],
        brand: ["var(--font-cinzel)", "serif"],
      },
      maxWidth: { site: "1200px" },
    },
  },
  plugins: [],
};

export default config;
