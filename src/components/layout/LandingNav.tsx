"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";

// Top bar for the public pages (landing, login, signup, 404). Deliberately
// minimal: logo, theme, and one route into the app.
export function LandingNav({ showAuth = true }: { showAuth?: boolean }) {
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    if (!showAuth) return;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setLoggedIn(Boolean(d?.user)))
      .catch(() => {});
  }, [showAuth]);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="Verity home" className="focus-ring rounded-md">
          <Logo />
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle className="hidden sm:inline-flex" />
          {showAuth &&
            (loggedIn ? (
              <Link href="/tracker" className="btn-primary !min-h-[40px] !px-4 !py-2">
                Open app
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn-ghost !min-h-[40px]">
                  Log in
                </Link>
                <Link href="/signup" className="btn-primary !min-h-[40px] !px-4 !py-2">
                  Sign up
                </Link>
              </>
            ))}
        </div>
      </div>
    </header>
  );
}
