import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#0D9488",
        "on-primary": "#000000",
        secondary: "#14B8A6",
        accent: "#EA580C",
        "on-accent": "#000000",
        background: "#F0FDFA",
        foreground: "#134E4A",
        card: "#FFFFFF",
        "card-foreground": "#134E4A",
        muted: "#E8F1F4",
        "muted-foreground": "#475569",
        border: "#99F6E4",
        destructive: "#DC2626",
        "on-destructive": "#FFFFFF",
        ring: "#0D9488",
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        sm: "0 1px 2px rgba(0,0,0,0.05)",
        md: "0 4px 6px rgba(0,0,0,0.1)",
        lg: "0 10px 15px rgba(0,0,0,0.1)",
        xl: "0 20px 25px rgba(0,0,0,0.15)",
      },
    },
  },
  plugins: [],
};
export default config;
