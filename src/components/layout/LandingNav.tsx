import Link from "next/link";
import { Logo } from "@/components/Logo";

// Top bar for the public pages (landing, login, signup, 404): logo and the two
// routes in. Public pages are always light, so there is no theme toggle here.
export function LandingNav({ showAuth = true }: { showAuth?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="Verity home" className="focus-ring rounded-md">
          <Logo />
        </Link>
        {showAuth && (
          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/login" className="btn-primary press !min-h-[40px] !px-5 !py-2">
              Log in
            </Link>
            <Link href="/signup" className="btn-ghost press !min-h-[40px]">
              Sign up
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
