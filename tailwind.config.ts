import type { Config } from "tailwindcss";

/*
 * All colours resolve to the CSS variables declared in src/app/globals.css
 * (the single source of truth), using <alpha-value> templates so Tailwind's
 * opacity modifiers (bg-primary/10 etc.) work. No raw hex values anywhere else.
 */
function withAlpha(cssVar: string): string {
  return `rgb(var(${cssVar}) / <alpha-value>)`;
}

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: withAlpha("--brand-navy-rgb"),
        "on-primary": "#ffffff",
        secondary: withAlpha("--surface-rgb"),
        "on-secondary": withAlpha("--brand-navy-rgb"),
        accent: withAlpha("--brand-gold-rgb"),
        "accent-ink": "#7a5a19",
        surface: withAlpha("--surface-rgb"),
        background: withAlpha("--bg-page-rgb"),
        foreground: withAlpha("--brand-navy-rgb"),
        card: withAlpha("--surface-rgb"),
        "card-foreground": withAlpha("--brand-navy-rgb"),
        muted: withAlpha("--muted-rgb"),
        "muted-foreground": withAlpha("--text-muted-rgb"),
        border: withAlpha("--border-rgb"),
        ring: withAlpha("--brand-gold-rgb"),
        warning: withAlpha("--warning-rgb"),
        "warning-bg": withAlpha("--warning-bg-rgb"),
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(15, 31, 61, 0.05)",
      },
    },
  },
  plugins: [],
};
export default config;
