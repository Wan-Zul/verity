import Link from "next/link";
import { LandingNav } from "@/components/layout/LandingNav";
import { Logo } from "@/components/Logo";
import { Reveal } from "@/components/motion/Reveal";
import { HeroDevices } from "@/components/landing/HeroDevices";
import { BeforeAfter } from "@/components/landing/BeforeAfter";
import { BentoGrid } from "@/components/landing/BentoGrid";
import { ScrollSteps } from "@/components/landing/ScrollSteps";

export const metadata = { title: "Verity: every line on your resume, backed by something you did" };

// The page has one goal: sign up. Every section ends in the same primary CTA;
// the demo is the quieter secondary route.
const SIGNUP_CTA = "Create my profile";

const steps = [
  {
    title: "Build your profile once",
    body: "Upload your old resume and Verity fills in your profile, or answer a short form and let it write your first resume.",
  },
  {
    title: "Add a job",
    body: "Paste a screenshot of the job ad. Verity reads it, fills in the job details and pulls out what the employer is asking for.",
  },
  {
    title: "Tailor, export and track",
    body: "Download the tailored resume as a PDF and follow every application on your dashboard.",
  },
];

const faqs = [
  {
    q: "Does Verity invent experience?",
    a: "No. It only rewrites what is in your profile, and each bullet shows the profile item it came from. If the job asks for something you don't have, it says so instead of making it up.",
  },
  {
    q: "Where does my data go, and can I delete it?",
    a: "Your profile and applications are stored in your Verity account. When you tailor, the relevant parts are sent to the AI model that writes the draft. You can delete everything from Settings at any time.",
  },
  {
    q: "What if I don't have much experience?",
    a: "Projects, part-time work, clubs and tutoring all count. The experience interview asks follow-up questions to find the specific results you already have.",
  },
  {
    q: "Can I edit the tailored resume?",
    a: "Yes. The tailored resume opens in an editor, and you can change any line before you export it.",
  },
  {
    q: "What file do I get?",
    a: "A single-column PDF that applicant tracking systems can read, with your photo if you add one. One click from the tracker.",
  },
];

function PrimaryCta({ className = "" }: { className?: string }) {
  return (
    <Link href="/signup" className={`btn-primary press w-full sm:w-auto ${className}`}>
      {SIGNUP_CTA}
    </Link>
  );
}

export default function Landing() {
  return (
    <>
      <LandingNav />
      <main id="main" className="flex-1">
        {/* Hero */}
        <div className="relative overflow-hidden">
        <div aria-hidden="true" className="hero-backdrop pointer-events-none absolute inset-0" />
        <section className="relative mx-auto max-w-6xl px-4 pb-20 pt-12 sm:px-6 md:pb-28 md:pt-20 lg:grid lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-10">
          <div className="max-w-xl">
            <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-foreground md:text-5xl">
              Every line on your resume, backed by something you did.
            </h1>
            <p className="mt-5 text-lg text-muted-foreground">
              For students and fresh graduates. Tell your story once, and Verity tailors it to each job
              ad, links every bullet to your real experience, and tracks every application.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
              <PrimaryCta />
              <Link
                href="/demo"
                className="focus-ring inline-flex min-h-[44px] items-center justify-center rounded-lg font-semibold text-foreground underline decoration-accent decoration-2 underline-offset-4 hover:decoration-foreground"
              >
                Try the demo first
              </Link>
            </div>
            <p className="mt-6 text-sm text-muted-foreground">
              The demo needs no account. You can delete your data at any time.
            </p>
          </div>

          {/* The product itself is the hero visual, in 3D device frames */}
          <HeroDevices />
        </section>
        </div>

        {/* Proof: shown by the product itself, nothing invented */}
        <section aria-labelledby="proof" className="border-y border-border bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
            <Reveal>
              <h2 id="proof" className="max-w-2xl text-3xl font-bold tracking-tight text-foreground">
                Same facts. Sharper wording. Nothing made up.
              </h2>
            </Reveal>
            <Reveal delay={0.08} className="mt-10">
              <BeforeAfter />
            </Reveal>
          </div>
        </section>

        <section aria-labelledby="benefits" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
          <h2 id="benefits" className="max-w-2xl text-3xl font-bold tracking-tight text-foreground">
            Apply with a resume you can stand behind
          </h2>
          <BentoGrid />
        </section>

        <section aria-labelledby="how" className="border-t border-border">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
            <h2 id="how" className="text-3xl font-bold tracking-tight text-foreground">
              How it works
            </h2>
            <ScrollSteps steps={steps} />
            <div className="mt-10">
              <PrimaryCta />
            </div>
          </div>
        </section>

        <section aria-labelledby="faq" className="border-t border-border bg-surface">
          <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 md:py-24">
            <h2 id="faq" className="text-3xl font-bold tracking-tight text-foreground">
              Questions
            </h2>
            <div className="mt-8 divide-y divide-border border-y border-border">
              {faqs.map((f) => (
                <details key={f.q} className="group py-2">
                  <summary className="focus-ring flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-4 rounded-md py-2 font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span
                      aria-hidden="true"
                      className="text-xl leading-none text-muted-foreground transition-transform duration-200 group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="pb-4 pr-8 text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-navy dark:bg-surface">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-16 sm:px-6 md:flex-row md:items-center md:justify-between md:py-20">
            <h2 className="max-w-xl text-3xl font-bold tracking-tight text-white dark:text-foreground">
              Build your profile once. Use it for every job.
            </h2>
            <Link
              href="/signup"
              className="focus-ring press inline-flex min-h-[48px] w-full items-center justify-center rounded-lg bg-accent px-7 py-3 font-semibold text-navy transition-opacity duration-200 hover:opacity-90 sm:w-auto"
            >
              {SIGNUP_CTA}
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
          <Logo size={22} />
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <Link href="/login" className="focus-ring rounded text-muted-foreground hover:text-foreground">
              Log in
            </Link>
            <Link href="/demo" className="focus-ring rounded text-muted-foreground hover:text-foreground">
              Demo
            </Link>
            <Link href="/settings" className="focus-ring rounded text-muted-foreground hover:text-foreground">
              Delete my data
            </Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
