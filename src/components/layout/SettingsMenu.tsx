"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ChevronUp, LogOut, Settings, SlidersHorizontal } from "lucide-react";

// Settings opens a small menu: the Settings page and Log out.
// Keyboard: Enter/Space/ArrowUp opens, arrows move, Esc closes and returns focus.
export function SettingsMenu({
  collapsed,
  active,
  onLogout,
  placement,
}: {
  collapsed: boolean;
  active: boolean;
  onLogout: () => void;
  placement: "top" | "right";
}) {
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const items = () => Array.from(wrap.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? []);

  useEffect(() => {
    if (!open) return;
    items()[0]?.focus();
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  function onMenuKey(e: React.KeyboardEvent) {
    const list = items();
    const i = list.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      button.current?.focus();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = (i + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length;
      list[next]?.focus();
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  }

  const position =
    placement === "top" ? "bottom-full left-0 mb-2 w-56 origin-bottom-left" : "left-full bottom-0 ml-2 w-56 origin-bottom-left";

  return (
    <div ref={wrap} className={`relative ${collapsed ? "" : "flex-1"}`}>
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        title={collapsed ? "Settings" : undefined}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={`focus-ring flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 py-2 font-semibold transition-colors duration-150 cursor-pointer touch-manipulation ${
          active || open ? "bg-foreground/[0.07] text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
        } ${collapsed ? "justify-center" : ""}`}
      >
        <Settings size={20} aria-hidden="true" className="shrink-0" />
        {collapsed ? (
          <span className="sr-only">Settings</span>
        ) : (
          <>
            <span className="flex-1 truncate text-left">Settings</span>
            <motion.span animate={{ rotate: open ? 0 : 180 }} transition={{ duration: 0.2 }} aria-hidden="true">
              <ChevronUp size={16} />
            </motion.span>
          </>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            role="menu"
            aria-label="Settings"
            onKeyDown={onMenuKey}
            className={`absolute z-50 rounded-xl border border-border bg-surface p-1.5 shadow-paper ${position}`}
            initial={{ opacity: 0, scale: 0.96, y: placement === "top" ? 6 : 0 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] } }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.12, ease: "easeIn" } }}
          >
            <Link
              href="/settings"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="focus-ring flex min-h-[44px] items-center gap-3 rounded-lg px-3 font-semibold text-foreground outline-none hover:bg-muted focus-visible:bg-muted"
            >
              <SlidersHorizontal size={18} aria-hidden="true" className="text-muted-foreground" />
              Account settings
            </Link>
            <div className="my-1 h-px bg-border" role="separator" />
            <button
              type="button"
              role="menuitem"
              disabled={loggingOut}
              onClick={() => {
                setLoggingOut(true);
                onLogout();
              }}
              className="focus-ring flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3 font-semibold text-foreground outline-none hover:bg-muted focus-visible:bg-muted cursor-pointer disabled:opacity-60"
            >
              <LogOut size={18} aria-hidden="true" className="text-muted-foreground" />
              {loggingOut ? "Logging out…" : "Log out"}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
