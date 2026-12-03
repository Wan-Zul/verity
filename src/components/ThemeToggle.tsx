"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

type Theme = "light" | "dark" | "system";
const KEY = "verity-theme";
const OPTIONS: { value: Theme; label: string; Icon: typeof Sun }[] = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
];

function apply(theme: Theme) {
  const dark =
    theme === "dark" ||
    (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

// Light / Dark / System. The inline script in app/layout.tsx applies the saved
// choice before paint; this keeps it in sync afterwards.
export function ThemeToggle({ showLabels = false, className = "" }: { showLabels?: boolean; className?: string }) {
  // null until localStorage is read, so we never re-apply a wrong theme on mount
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    const read = () => {
      const saved = window.localStorage.getItem(KEY);
      setTheme(saved === "light" || saved === "dark" ? saved : "system");
    };
    read();
    // keep several toggles on one page (sidebar + Settings) in step
    window.addEventListener(KEY, read);
    return () => window.removeEventListener(KEY, read);
  }, []);

  useEffect(() => {
    if (!theme) return;
    apply(theme);
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => apply("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [theme]);

  function choose(next: Theme) {
    window.localStorage.setItem(KEY, next);
    window.dispatchEvent(new Event(KEY));
  }

  return (
    <div
      role="group"
      aria-label="Colour theme"
      className={`inline-flex items-center gap-0.5 rounded-lg border border-border bg-surface p-0.5 ${className}`}
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = theme === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => choose(value)}
            aria-pressed={active}
            title={label}
            aria-label={showLabels ? undefined : `${label} theme`}
            className={`focus-ring inline-flex min-h-[36px] min-w-[36px] items-center justify-center gap-1.5 rounded-md px-2 text-sm font-semibold transition-colors duration-200 cursor-pointer ${
              active ? "bg-foreground/10 text-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon size={16} aria-hidden="true" />
            {showLabels && <span>{label}</span>}
          </button>
        );
      })}
    </div>
  );
}
