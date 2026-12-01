"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Landing-page top bar. Login/signup links return in Phase 3 with auth;
// Phase 2's primary entry is "Tailor my CV".

export function TopNav() {
  const pathname = usePathname();
  const isLanding = pathname === "/";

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

        {isLanding && (
          <Link href="/tailor" className="btn-primary !px-4 !py-2">
            Tailor my CV
          </Link>
        )}
      </div>
    </header>
  );
}
