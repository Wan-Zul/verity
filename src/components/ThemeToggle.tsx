"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Moon, Sun } from "lucide-react";
import { THEME_KEY, savedDark } from "@/lib/theme";

// A single light/dark switch: the knob slides across the track and its icon
// turns from sun to moon, so the change reads as one gesture.
export function ThemeToggle({ withLabel = false, className = "" }: { withLabel?: boolean; className?: string }) {
  const [dark, setDark] = useState<boolean | null>(null);

  useEffect(() => {
    const read = () => setDark(savedDark());
    read();
    window.addEventListener(THEME_KEY, read);
    return () => window.removeEventListener(THEME_KEY, read);
  }, []);

  function toggle() {
    window.localStorage.setItem(THEME_KEY, dark ? "light" : "dark");
    window.dispatchEvent(new Event(THEME_KEY));
  }

  const on = dark === true;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Dark theme"
      onClick={toggle}
      title={on ? "Switch to light theme" : "Switch to dark theme"}
      className={`focus-ring group inline-flex min-h-[44px] items-center gap-3 rounded-full cursor-pointer touch-manipulation ${className}`}
    >
      <span
        aria-hidden="true"
        className={`relative inline-flex h-8 w-[52px] shrink-0 items-center rounded-full border transition-colors duration-300 ${
          on ? "border-accent/40 bg-navy" : "border-border bg-sky-100"
        }`}
      >
        {/* stars fade in on the night side */}
        <span className={`absolute left-2 top-1.5 h-1 w-1 rounded-full bg-white transition-opacity duration-300 ${on ? "opacity-80" : "opacity-0"}`} />
        <span className={`absolute left-4 top-4 h-0.5 w-0.5 rounded-full bg-white transition-opacity duration-300 delay-75 ${on ? "opacity-70" : "opacity-0"}`} />
        <motion.span
          className="absolute top-[3px] flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-md"
          initial={false}
          animate={{ left: on ? 23 : 3 }}
          transition={{ type: "spring", stiffness: 500, damping: 32 }}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {dark !== null && (
              <motion.span
                key={on ? "moon" : "sun"}
                className="flex items-center justify-center"
                initial={{ rotate: -120, scale: 0.3, opacity: 0 }}
                animate={{ rotate: 0, scale: 1, opacity: 1 }}
                exit={{ rotate: 120, scale: 0.3, opacity: 0, transition: { duration: 0.15 } }}
                transition={{ type: "spring", stiffness: 380, damping: 20 }}
              >
                {on ? <Moon size={14} className="text-navy" fill="currentColor" /> : <Sun size={14} className="text-amber-500" />}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.span>
      </span>
      {withLabel && <span className="font-semibold text-foreground">{on ? "Dark theme" : "Light theme"}</span>}
    </button>
  );
}
