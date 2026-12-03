"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { THEME_KEY, isPublicPath, savedDark } from "@/lib/theme";

// Keeps <html class="dark"> right on client-side navigation and when the toggle changes.
export function ThemeSync() {
  const pathname = usePathname();
  useEffect(() => {
    const apply = () => document.documentElement.classList.toggle("dark", savedDark() && !isPublicPath(pathname));
    apply();
    window.addEventListener(THEME_KEY, apply);
    return () => window.removeEventListener(THEME_KEY, apply);
  }, [pathname]);
  return null;
}
