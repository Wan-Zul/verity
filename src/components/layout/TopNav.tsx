"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Landing top bar: Log in + Sign up at the top right (per user request).
// App pages use the AppShell sidebar instead.

export function TopNav() {
  const pathname = usePathname();
  const isLanding = pathname === "/";

  if (!isLanding) {
    return (
      <header className="bg-surface border-b border-border sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2 font-bold text-lg text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
          >
            <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <rect width="32" height="32" rx="6" fill="var(--brand-navy)" />
              <path d="M8 10l6 12 6-12" stroke="var(--brand-gold)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="24" cy="10" r="2.5" fill="var(--brand-gold)" />
            </svg>
            Verity
          </Link>
          <Link href="/tailor" className="btn-primary !px-4 !py-2">
            Tailor my CV
          </Link>
        </div>
      </header>
    );
  }

  return (
    <header className="bg-surface border-b border-border sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="flex items-center gap-2 font-bold text-lg text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
        >
          <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <rect width="32" height="32" rx="6" fill="var(--brand-navy)" />
            <path d="M8 10l6 12 6-12" stroke="var(--brand-gold)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="24" cy="10" r="2.5" fill="var(--brand-gold)" />
          </svg>
          Verity
        </Link>

        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="px-4 py-2 rounded-lg font-semibold text-base text-primary transition-colors duration-200 cursor-pointer hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="hidden sm:inline-flex btn-primary !px-4 !py-2"
          >
            Sign up
          </Link>
        </div>
      </div>
    </header>
  );
}
