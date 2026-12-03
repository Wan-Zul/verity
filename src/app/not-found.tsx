import Link from "next/link";
import { LandingNav } from "@/components/layout/LandingNav";

export default function NotFound() {
  return (
    <>
      <LandingNav />
      <main id="main" className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center px-4 py-20 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">We couldn&rsquo;t find that page.</h1>
        <p className="mt-3 text-muted-foreground">The link may be old, or the page may have moved.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/dashboard" className="btn-primary">
            Go to my tracker
          </Link>
          <Link href="/" className="btn-secondary">
            Back to home
          </Link>
        </div>
      </main>
    </>
  );
}
