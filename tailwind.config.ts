import type { Config } from "tailwindcss";

/*
 * All colours resolve to the CSS variables declared in src/app/globals.css
 * (the single source of truth, light in :root and dark in .dark), using
 * <alpha-value> templates so opacity modifiers (bg-primary/10) work.
 * Spec: design-system/verity/MASTER.md. No raw hex values here.
 */
function withAlpha(cssVar: string): string {
  return `rgb(var(${cssVar}) / <alpha-value>)`;
}

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: withAlpha("--navy-rgb"),
        primary: withAlpha("--primary-rgb"),
        "on-primary": withAlpha("--on-primary-rgb"),
        secondary: withAlpha("--surface-rgb"),
        "on-secondary": withAlpha("--fg-rgb"),
        accent: withAlpha("--accent-rgb"),
        "accent-ink": withAlpha("--accent-ink-rgb"),
        surface: withAlpha("--surface-rgb"),
        background: withAlpha("--page-rgb"),
        foreground: withAlpha("--fg-rgb"),
        card: withAlpha("--surface-rgb"),
        "card-foreground": withAlpha("--fg-rgb"),
        muted: withAlpha("--muted-rgb"),
        "muted-foreground": withAlpha("--fg-muted-rgb"),
        border: withAlpha("--border-rgb"),
        ring: withAlpha("--ring-rgb"),
        warning: withAlpha("--warning-rgb"),
        "warning-bg": withAlpha("--warning-bg-rgb"),
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 1px 2px rgb(var(--shadow-rgb) / 0.06)",
        paper: "0 1px 2px rgb(var(--shadow-rgb) / 0.06), 0 12px 32px rgb(var(--shadow-rgb) / 0.10)",
      },
    },
  },
  plugins: [],
};
export default config;
