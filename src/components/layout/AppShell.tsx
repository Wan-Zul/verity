"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  User,
  KanbanSquare,
  Settings,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  Plus,
  X,
} from "lucide-react";
import { SessionUser } from "@/lib/auth-shared";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";

// Signed-in users: New application, Tracker, Profile (+ Health for admins).
// Anonymous visitors may only see /demo; everything else sends them to log in.
const PUBLIC_APP_ROUTES = ["/demo"];

const USER_NAV = [
  { href: "/tracker", label: "Tracker", icon: KanbanSquare, match: ["/tracker", "/applications"] },
  { href: "/profile", label: "Profile", icon: User, match: ["/profile"] },
] as const;

const itemClass = (active: boolean, collapsed: boolean) =>
  `focus-ring flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 font-semibold transition-colors duration-200 cursor-pointer touch-manipulation ${
    active
      ? "bg-foreground/[0.07] text-foreground shadow-[inset_3px_0_0_rgb(var(--accent-rgb))]"
      : "text-muted-foreground hover:bg-muted hover:text-foreground"
  } ${collapsed ? "justify-center" : ""}`;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  // undefined = still checking, null = anonymous
  const [session, setSession] = useState<SessionUser | null | undefined>(undefined);
  const isAdmin = session?.role === "admin";
  const isPublic = PUBLIC_APP_ROUTES.some((r) => pathname.startsWith(r));

  useEffect(() => {
    setCollapsed(window.localStorage.getItem("verity-sidebar") === "1");
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setSession(d.user ?? null))
      .catch(() => setSession(null));
  }, []);

  useEffect(() => {
    if (session === null && !isPublic) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [session, isPublic, pathname, router]);

  useEffect(() => setMobileOpen(false), [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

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

  const sidebar = (isCollapsed: boolean) => (
    <>
      <div className="px-3 pt-4">
        {session ? (
          <Link
            href="/applications/new"
            title={isCollapsed ? "New application" : undefined}
            className={`btn-primary w-full !px-3 ${isCollapsed ? "" : "justify-start"}`}
          >
            <Plus size={18} aria-hidden="true" className="shrink-0" />
            {!isCollapsed && <span>New application</span>}
            {isCollapsed && <span className="sr-only">New application</span>}
          </Link>
        ) : session === null && !isCollapsed ? (
          <div className="rounded-xl border border-border bg-background p-4">
            <p className="text-sm font-semibold text-foreground">Like what you see?</p>
            <p className="mt-1 text-sm text-muted-foreground">Sign up to tailor your own resume.</p>
            <Link href="/signup" className="btn-primary mt-3 w-full !py-2">
              Create my profile
            </Link>
          </div>
        ) : null}
      </div>

      <nav aria-label="Main" className="flex-1 space-y-1 px-3 py-4">
        {session &&
          USER_NAV.map((item) => {
            const active = item.match.some((m) => pathname.startsWith(m));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                title={isCollapsed ? item.label : undefined}
                className={itemClass(active, isCollapsed)}
              >
                <Icon size={20} aria-hidden="true" className="shrink-0" />
                {isCollapsed ? <span className="sr-only">{item.label}</span> : <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        {isAdmin && (
          <Link
            href="/health"
            aria-current={pathname.startsWith("/health") ? "page" : undefined}
            title={isCollapsed ? "Health" : undefined}
            className={itemClass(pathname.startsWith("/health"), isCollapsed)}
          >
            <Activity size={20} aria-hidden="true" className="shrink-0" />
            {isCollapsed ? <span className="sr-only">Health</span> : <span className="truncate">Health</span>}
          </Link>
        )}
      </nav>

      <div className="space-y-1 border-t border-border px-3 py-4">
        {!isCollapsed && <ThemeToggle className="mb-2 w-full justify-between" />}
        {session && (
          <Link
            href="/settings"
            aria-current={pathname.startsWith("/settings") ? "page" : undefined}
            title={isCollapsed ? "Settings" : undefined}
            className={itemClass(pathname.startsWith("/settings"), isCollapsed)}
          >
            <Settings size={20} aria-hidden="true" className="shrink-0" />
            {isCollapsed ? <span className="sr-only">Settings</span> : <span className="truncate">Settings</span>}
          </Link>
        )}
        {session ? (
          <button type="button" title={isCollapsed ? "Log out" : undefined} onClick={logout} className={`${itemClass(false, isCollapsed)} w-full`}>
            <LogOut size={20} aria-hidden="true" className="shrink-0" />
            {isCollapsed ? <span className="sr-only">Log out</span> : <span className="truncate">Log out</span>}
          </button>
        ) : session === null ? (
          <Link href={`/login?next=${encodeURIComponent(pathname)}`} className={itemClass(false, isCollapsed)}>
            <User size={20} aria-hidden="true" className="shrink-0" />
            {isCollapsed ? <span className="sr-only">Log in</span> : <span className="truncate">Log in</span>}
          </Link>
        ) : null}
      </div>
    </>
  );

  // Don't flash a protected page to an anonymous visitor before the redirect.
  const blocked = !isPublic && !session;

  return (
    <div className="flex min-h-screen flex-1">
      {/* Desktop sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200 md:flex ${
          collapsed ? "w-[72px]" : "w-64"
        }`}
        aria-label="Sidebar"
      >
        <div className={`flex h-16 items-center border-b border-border ${collapsed ? "justify-center" : "justify-between px-4"}`}>
          <Link href="/" aria-label="Verity home" className="focus-ring rounded-md">
            <Logo wordmark={!collapsed} size={26} />
          </Link>
          {!collapsed && (
            <button type="button" onClick={toggleCollapsed} aria-label="Collapse sidebar" className="btn-ghost !min-h-[36px] !px-2">
              <PanelLeftClose size={18} aria-hidden="true" />
            </button>
          )}
        </div>
        {sidebar(collapsed)}
        {collapsed && (
          <div className="px-3 pb-3">
            <button type="button" onClick={toggleCollapsed} aria-label="Expand sidebar" className="btn-ghost w-full !px-2">
              <PanelLeftOpen size={18} aria-hidden="true" />
            </button>
          </div>
        )}
      </aside>

      {/* Mobile off-canvas drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 overscroll-contain md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setMobileOpen(false)} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-border bg-surface">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <Logo size={24} />
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu" className="btn-ghost !px-2">
                <X size={22} aria-hidden="true" />
              </button>
            </div>
            {sidebar(false)}
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-border bg-surface px-4 md:hidden">
          <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open menu" className="btn-ghost !px-2">
            <Menu size={22} aria-hidden="true" />
          </button>
          <Link href="/" aria-label="Verity home" className="focus-ring rounded-md">
            <Logo size={24} />
          </Link>
          {session ? (
            <Link href="/applications/new" aria-label="New application" className="btn-ghost !px-2">
              <Plus size={22} aria-hidden="true" />
            </Link>
          ) : (
            <span className="w-11" aria-hidden="true" />
          )}
        </div>
        <main id="main" className="min-w-0 flex-1">
          {blocked ? (
            <p className="px-6 py-16 text-center text-muted-foreground" role="status">
              Loading…
            </p>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
