import { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import { LandingNav } from "@/components/layout/LandingNav";

// Shared frame for login and signup: the public top bar, then one centred card.
export function AuthFrame({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <>
      <LandingNav showAuth={false} />
      <main id="main" className="flex-1 px-4 py-12 sm:px-6 md:py-20">
        <div className="mx-auto max-w-md">
          <div className="card-surface p-6 sm:p-8">
            <h1 className="text-2xl font-bold text-foreground">{title}</h1>
            <p className="mt-2 text-muted-foreground">{intro}</p>
            {children}
          </div>
          <p className="mt-6 flex items-start gap-2 text-sm text-muted-foreground">
            <ShieldCheck size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-accent-ink" />
            Verity never invents experience, and you can delete all your data from Settings at any time.
          </p>
        </div>
      </main>
    </>
  );
}
