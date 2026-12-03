"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  ListChecks,
  Menu,
  User,
  X,
} from "lucide-react";
import { SessionUser } from "@/lib/auth-shared";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SettingsMenu } from "@/components/layout/SettingsMenu";

// Anonymous visitors may only see /demo; everything else sends them to log in,
// and signed-in users who haven't finished onboarding go there first.
const PUBLIC_APP_ROUTES = ["/demo"];

const USER_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, match: ["/dashboard"] },
  { href: "/tracker", label: "Tracker", icon: ListChecks, match: ["/tracker", "/applications"] },
  { href: "/profile", label: "Profile", icon: User, match: ["/profile"] },
] as const;

function NavLink({
  href,
  label,
  Icon,
  active,
  collapsed,
  indicatorId,
}: {
  href: string;
  label: string;
  Icon: typeof User;
  active: boolean;
  collapsed: boolean;
  indicatorId: string;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      title={collapsed ? label : undefined}
      className={`focus-ring relative flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 font-semibold transition-colors duration-150 touch-manipulation ${
        active ? "text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
      } ${collapsed ? "justify-center" : ""}`}
    >
      {active && (
        // One highlight that slides between items instead of blinking on and off
        <motion.span
          layoutId={indicatorId}
          className="absolute inset-0 rounded-lg bg-foreground/[0.07] shadow-[inset_3px_0_0_rgb(var(--accent-rgb))]"
          transition={{ type: "spring", stiffness: 500, damping: 40 }}
          aria-hidden="true"
        />
      )}
      <Icon size={20} aria-hidden="true" className="relative shrink-0" />
      {collapsed ? <span className="sr-only">{label}</span> : <span className="relative truncate">{label}</span>}
    </Link>
  );
}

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
    if (session === null && !isPublic) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    if (session && !session.onboarded && !isPublic) router.replace("/onboarding");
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
      window.localStorage.setItem("verity-sidebar", c ? "0" : "1");
      return !c;
    });
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    window.location.href = "/";
  }

  const sidebar = (isCollapsed: boolean, where: "desktop" | "mobile") => (
    <>
      <nav aria-label="Main" className="flex-1 space-y-1 px-3 py-4">
        {session &&
          USER_NAV.map((item) => (
            <NavLink
              key={item.href}
              href={item.href}
              label={item.label}
              Icon={item.icon}
              active={item.match.some((m) => pathname.startsWith(m))}
              collapsed={isCollapsed}
              indicatorId={`nav-${where}`}
            />
          ))}
        {isAdmin && (
          <NavLink
            href="/health"
            label="Health"
            Icon={Activity}
            active={pathname.startsWith("/health")}
            collapsed={isCollapsed}
            indicatorId={`nav-${where}`}
          />
        )}
        {session === null && !isCollapsed && (
          <div className="rounded-xl border border-border bg-background p-4">
            <p className="text-sm font-semibold text-foreground">Like what you see?</p>
            <p className="mt-1 text-sm text-muted-foreground">Sign up to tailor your own resume.</p>
            <Link href="/signup" className="btn-primary mt-3 w-full !py-2">
              Create my profile
            </Link>
          </div>
        )}
      </nav>

      <div className={`flex gap-1 border-t border-border px-3 py-3 ${isCollapsed ? "flex-col items-center" : "items-center"}`}>
        {session ? (
          <>
            <SettingsMenu
              collapsed={isCollapsed}
              active={pathname.startsWith("/settings")}
              onLogout={logout}
              placement={isCollapsed ? "right" : "top"}
            />
            <ThemeToggle />
          </>
        ) : session === null ? (
          <Link
            href={`/login?next=${encodeURIComponent(pathname)}`}
            className="focus-ring flex min-h-[44px] flex-1 items-center gap-3 rounded-lg px-3 font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <User size={20} aria-hidden="true" />
            {!isCollapsed && "Log in"}
          </Link>
        ) : null}
      </div>
    </>
  );

  // Don't flash a protected page before the redirect.
  const blocked = !isPublic && (!session || !session.onboarded);

  return (
    <div className="flex min-h-screen flex-1">
      {/* Desktop sidebar */}
      <aside
        className={`group sticky top-0 z-30 hidden h-screen shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200 md:flex ${
          collapsed ? "w-[72px]" : "w-64"
        }`}
        aria-label="Sidebar"
      >
        <div className={`flex h-16 items-center border-b border-border ${collapsed ? "justify-center" : "px-4"}`}>
          <Link href={session ? "/dashboard" : "/"} aria-label="Verity home" className="focus-ring rounded-md">
            <Logo wordmark={!collapsed} size={26} />
          </Link>
        </div>
        {/* Edge handle: same spot open or collapsed, so the nav never shifts */}
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="focus-ring absolute -right-3 top-5 z-10 grid h-6 w-6 cursor-pointer place-items-center rounded-full border border-border bg-surface text-muted-foreground shadow-sm opacity-0 transition-opacity duration-150 hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
        >
          {collapsed ? <ChevronRight size={14} aria-hidden="true" /> : <ChevronLeft size={14} aria-hidden="true" />}
        </button>
        {sidebar(collapsed, "desktop")}
      </aside>

      {/* Mobile off-canvas drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 overscroll-contain md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <motion.div
            className="absolute inset-0 bg-navy/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          />
          <motion.aside
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-border bg-surface"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <Logo size={24} />
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu" className="btn-ghost !px-2">
                <X size={22} aria-hidden="true" />
              </button>
            </div>
            {sidebar(false, "mobile")}
          </motion.aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-border bg-surface px-4 md:hidden">
          <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open menu" className="btn-ghost !px-2">
            <Menu size={22} aria-hidden="true" />
          </button>
          <Link href={session ? "/dashboard" : "/"} aria-label="Verity home" className="focus-ring rounded-md">
            <Logo size={24} />
          </Link>
          {session ? <ThemeToggle /> : <span className="w-11" aria-hidden="true" />}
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
