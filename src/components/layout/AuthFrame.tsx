import { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import { LandingNav } from "@/components/layout/LandingNav";

// Shared frame for login and signup: the public top bar, then the auth card.
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <LandingNav showAuth={false} />
      <main id="main" className="flex-1 px-4 py-12 sm:px-6 md:py-20">
        <div className="mx-auto max-w-md">
          {children}
          <p className="mt-6 flex items-start gap-2 text-sm text-muted-foreground">
            <ShieldCheck size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-accent-ink" />
            Verity never invents experience, and you can delete all your data from Settings at any time.
          </p>
        </div>
      </main>
    </>
  );
}
