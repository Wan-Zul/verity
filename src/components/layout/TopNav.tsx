"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { href: "/tailored", label: "Tailored" },
  { href: "/profile", label: "Profile" },
  { href: "/tracker", label: "Tracker" },
];

export function TopNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isLanding = pathname === "/";

  return (
    <header className="bg-card border-b border-border sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="flex items-center gap-2 font-bold text-lg text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3" y="4" width="13" height="16" rx="2" stroke="var(--brand-navy)" strokeWidth="2" />
            <path d="M8 9h3M8 13h3M8 17h2" stroke="var(--brand-navy)" strokeWidth="2" strokeLinecap="round" />
            <path d="M16 8l2.5 2.5L22 7" stroke="var(--brand-gold)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Verity
        </Link>

        {isLanding && (
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="px-4 py-2 rounded-lg font-semibold text-base text-primary transition-colors duration-200 cursor-pointer hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="hidden sm:inline-flex btn-primary !px-4 !py-2 font-semibold rounded-lg px-4 py-2 text-base transition-opacity duration-200 cursor-pointer hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Sign up
            </Link>
          </div>
        )}

        {!isLanding && (
          <>
            <nav className="hidden md:flex items-center gap-1" aria-label="Main">
              {links.map((l) => {
                const active = pathname.startsWith(l.href);
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    aria-current={active ? "page" : undefined}
                    className={`px-4 py-2 rounded-lg font-semibold text-base transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      active ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted"
                    }`}
                  >
                    {l.label}
                  </Link>
                );
              })}
            </nav>
            <button
              type="button"
              className="md:hidden p-2 rounded-lg hover:bg-muted cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-expanded={open}
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((v) => !v)}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                {open ? (
                  <path d="M6 6l12 12M18 6L6 18" stroke="var(--brand-navy)" strokeWidth="2" strokeLinecap="round" />
                ) : (
                  <path d="M4 7h16M4 12h16M4 17h16" stroke="var(--brand-navy)" strokeWidth="2" strokeLinecap="round" />
                )}
              </svg>
            </button>
          </>
        )}
      </div>
      {open && !isLanding && (
        <nav className="md:hidden border-t border-border bg-card px-4 py-2" aria-label="Mobile">
          {links.map((l) => {
            const active = pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`block px-4 py-3 rounded-lg font-semibold text-base cursor-pointer ${
                  active ? "bg-primary/10 text-primary" : "text-foreground"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
