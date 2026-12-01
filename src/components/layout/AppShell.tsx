"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Scissors,
  User,
  KanbanSquare,
  FileText,
  Settings,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
} from "lucide-react";
import { SessionUser } from "@/lib/auth-shared";

// Full sidebar: Tailor (honesty slice), Tailored (document editor),
// Profile, Tracker + Settings/Logout at the bottom (auth upgrade in Phase 3).

const NAV = [
  { href: "/tailor", label: "Tailor", icon: Scissors },
  { href: "/tailored", label: "Tailored", icon: FileText },
  { href: "/profile", label: "Profile", icon: User },
  { href: "/tracker", label: "Tracker", icon: KanbanSquare },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [session, setSession] = useState<SessionUser | null>(null);

  useEffect(() => {
    setCollapsed(window.localStorage.getItem("verity-sidebar") === "1");
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setSession(d.user))
      .catch(() => setSession(null));
  }, []);

  function toggleCollapsed() {
    setCollapsed((c) => {
      const next = !c;
      window.localStorage.setItem("verity-sidebar", next ? "1" : "0");
      return next;
    });
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setSession(null);
    router.push("/");
  }

  const width = collapsed ? "w-16" : "w-60";

  const navList = (onNavigate?: () => void) => (
    <nav aria-label="Main" className="flex-1 px-2 py-4 space-y-1">
      {NAV.map((item) => {
        const active = pathname.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            title={collapsed ? item.label : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 font-semibold text-base transition-colors duration-200 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              active
                ? "bg-primary/10 text-primary"
                : "text-foreground hover:bg-muted"
            } ${collapsed ? "justify-center" : ""}`}
          >
            <Icon size={20} strokeWidth={2} aria-hidden="true" className="shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
      <Link
        href="/health"
        onClick={onNavigate}
        aria-current={pathname.startsWith("/health") ? "page" : undefined}
        title={collapsed ? "Health" : undefined}
        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 font-semibold text-base transition-colors duration-200 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          pathname.startsWith("/health")
            ? "bg-primary/10 text-primary"
            : "text-foreground hover:bg-muted"
        } ${collapsed ? "justify-center" : ""}`}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
          <path d="M3 12h4l2 5 4-10 2 5h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {!collapsed && <span className="truncate">Health</span>}
      </Link>
    </nav>
  );

  const bottomList = (
    <div className="px-2 py-4 space-y-1 border-t border-border">
      <button
        type="button"
        title={collapsed ? "Settings" : undefined}
        onClick={() => router.push("/settings")}
        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 w-full font-semibold text-base text-foreground transition-colors duration-200 cursor-pointer touch-manipulation hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          collapsed ? "justify-center" : ""
        }`}
      >
        <Settings size={20} strokeWidth={2} aria-hidden="true" className="shrink-0" />
        {!collapsed && <span className="truncate">Settings</span>}
      </button>
      {session && (
        <button
          type="button"
          title={collapsed ? "Log out" : undefined}
          onClick={logout}
          className={`flex items-center gap-3 rounded-lg px-3 py-2.5 w-full font-semibold text-base text-foreground transition-colors duration-200 cursor-pointer touch-manipulation hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            collapsed ? "justify-center" : ""
          }`}
        >
          <LogOut size={20} strokeWidth={2} aria-hidden="true" className="shrink-0" />
          {!collapsed && <span className="truncate">Log out</span>}
        </button>
      )}
    </div>
  );

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside
        className={`hidden md:flex flex-col ${width} bg-surface border-r border-border shrink-0 transition-[width] duration-200`}
        aria-label="Sidebar"
      >
        <div
          className={`h-16 flex items-center border-b border-border ${
            collapsed ? "justify-center" : "justify-between px-4"
          }`}
        >
          <Link
            href="/"
            className="flex items-center gap-2 font-bold text-lg text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
          >
            <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true">
              <rect width="32" height="32" rx="6" fill="var(--brand-navy)" />
              <path d="M8 10l6 12 6-12" stroke="var(--brand-gold)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="24" cy="10" r="2.5" fill="var(--brand-gold)" />
            </svg>
            {!collapsed && <span>Verity</span>}
          </Link>
          {!collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Collapse sidebar"
              className="p-1.5 rounded-lg hover:bg-muted cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <PanelLeftClose size={18} aria-hidden="true" />
            </button>
          )}
        </div>
        {navList()}
        <div className="flex-1" />
        <div className="px-2 pb-2">
          {collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Expand sidebar"
              className="w-full flex justify-center p-1.5 rounded-lg hover:bg-muted cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <PanelLeftOpen size={18} aria-hidden="true" />
            </button>
          )}
        </div>
        {bottomList}
      </aside>

      {/* Mobile off-canvas drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Menu">
          <div
            className="absolute inset-0 bg-foreground/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="absolute inset-y-0 left-0 w-64 bg-surface border-r border-border flex flex-col">
            <div className="h-16 flex items-center justify-between px-4 border-b border-border">
              <span className="font-bold text-lg text-foreground">Verity</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="p-2 rounded-lg hover:bg-muted cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X size={22} aria-hidden="true" />
              </button>
            </div>
            {navList(() => setMobileOpen(false))}
            <div className="flex-1" />
            {bottomList}
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile top bar */}
        <div className="md:hidden h-16 bg-surface border-b border-border flex items-center justify-between px-4 sticky top-0 z-40">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="p-2 rounded-lg hover:bg-muted cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Menu size={22} aria-hidden="true" />
          </button>
          <Link href="/" className="font-bold text-lg text-foreground">
            Verity
          </Link>
          <span className="w-9" aria-hidden="true" />
        </div>
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
