import Link from "next/link";
import { FileCheck2 } from "lucide-react";
import { LandingNav } from "@/components/layout/LandingNav";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";

export const metadata = { title: "Verity: every line on your resume, backed by something you did" };

// The page has one goal: sign up. Every section ends in the same primary CTA;
// the demo is the quieter secondary route.
const SIGNUP_CTA = "Create my profile";

const previewBullets = [
  {
    text: "Built 14 REST endpoints in Node.js for an internal reconciliation tool, cutting manual matching work from 3 hours to 20 minutes daily",
    source: "Backend Developer Intern, FinTech Solutions",
  },
  {
    text: "Wrote 96 integration tests with pytest, raising the service's pipeline pass rate from 78% to 99%",
    source: "Backend Developer Intern, FinTech Solutions",
  },
  {
    text: "Tutored 30+ first-year students weekly in Java and data structures; 87% of regular attendees passed with credit",
    source: "Peer Tutor, UM Programming Club",
  },
];

const benefits = [
  {
    title: "Get interviews without bluffing",
    body: "Every tailored bullet links back to something in your profile, so you can defend each line when the interviewer asks.",
  },
  {
    title: "Know what's missing before they ask",
    body: "Verity lists the job's requirements your profile can't prove yet, in plain words, so you can prepare an honest answer.",
  },
  {
    title: "Never lose track of an application",
    body: "Each job keeps its tailored resume, cover letter and interview prep, with a follow-up reminder a week after you apply.",
  },
];

const steps = [
  {
    title: "Build your profile once",
    body: "Paste your old CV or add your experience. A short interview helps turn vague lines into specific ones.",
  },
  {
    title: "Add a job",
    body: "Paste the job ad or a link. Verity pulls out what the employer is really asking for.",
  },
  {
    title: "Tailor, export and track",
    body: "Review the tailored resume, edit anything, save it as a PDF, and track the application.",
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
    a: "A clean, print-ready resume with selectable text. Choose “Save as PDF” in the print dialog to get the file.",
  },
];

function PrimaryCta({ className = "" }: { className?: string }) {
  return (
    <Link href="/signup" className={`btn-primary w-full sm:w-auto ${className}`}>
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
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 md:pb-24 md:pt-20 lg:grid lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-14">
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

          {/* The deliverable itself is the hero visual: a sheet of paper in both themes */}
          <figure className="mt-12 lg:mt-0">
            <div className="paper rounded-md border border-border bg-surface p-6 shadow-paper sm:p-8">
              <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
                <div>
                  <p className="font-bold text-foreground">Nurul Iman binti Ahmad</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Backend Engineer (Graduate Programme), PayNex Sdn Bhd
                  </p>
                </div>
                <span className="chip chip-muted shrink-0">Sample</span>
              </div>
              <ul className="mt-4 space-y-4">
                {previewBullets.map((b) => (
                  <li key={b.text} className="border-l-[3px] border-foreground pl-4">
                    <p className="text-foreground">{b.text}</p>
                    <p className="source-line">
                      <FileCheck2 size={14} aria-hidden="true" /> From: {b.source}
                    </p>
                  </li>
                ))}
              </ul>
              <div className="mt-6 rounded-lg border border-dashed border-warning/70 bg-warning-bg px-4 py-3">
                <p className="text-sm text-foreground">
                  <span className="font-semibold text-warning">Missing:</span> message queues (RabbitMQ,
                  Kafka). Not in your profile, so Verity won&rsquo;t claim it.
                </p>
              </div>
            </div>
            <figcaption className="mt-3 text-sm text-muted-foreground">
              A sample tailored resume. Each bullet shows where it came from.
            </figcaption>
          </figure>
        </section>

        {/* Proof: shown by the product itself, nothing invented */}
        <section aria-labelledby="proof" className="border-y border-border bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
            <h2 id="proof" className="max-w-2xl text-3xl font-bold tracking-tight text-foreground">
              Same facts. Sharper wording. Nothing made up.
            </h2>
            <div className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">
              <div>
                <p className="text-sm font-semibold text-muted-foreground">You write in your profile</p>
                <p className="mt-3 text-foreground">
                  Backend intern at FinTech Solutions. Wrote the Node.js endpoints for the reconciliation
                  tool (14 of them). Ops went from about 3 hours of manual matching to 20 minutes a day.
                </p>
              </div>
              <div className="border-l-[3px] border-foreground pl-4">
                <p className="text-sm font-semibold text-muted-foreground">Verity puts on your resume</p>
                <p className="mt-3 text-foreground">
                  Built 14 REST endpoints in Node.js for an internal reconciliation tool, cutting manual
                  matching work from 3 hours to 20 minutes daily.
                </p>
                <p className="source-line">
                  <FileCheck2 size={14} aria-hidden="true" /> From: Backend Developer Intern
                </p>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="benefits" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
          <h2 id="benefits" className="max-w-2xl text-3xl font-bold tracking-tight text-foreground">
            Apply with a resume you can stand behind
          </h2>
          <div className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-3">
            {benefits.map(({ title, body }) => (
              <div key={title} className="border-t border-border pt-5">
                <h3 className="text-lg font-semibold text-foreground">{title}</h3>
                <p className="mt-2 text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="how" className="border-t border-border">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
            <h2 id="how" className="text-3xl font-bold tracking-tight text-foreground">
              How it works
            </h2>
            <ol className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-3">
              {steps.map((s, i) => (
                <li key={s.title}>
                  <h3 className="text-lg font-semibold text-foreground">
                    <span className="tabular text-muted-foreground">{i + 1}.</span> {s.title}
                  </h3>
                  <p className="mt-2 text-muted-foreground">{s.body}</p>
                </li>
              ))}
            </ol>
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
              className="focus-ring inline-flex min-h-[48px] w-full items-center justify-center rounded-lg bg-accent px-7 py-3 font-semibold text-navy transition-opacity duration-200 hover:opacity-90 sm:w-auto"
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
            <ThemeToggle />
          </nav>
        </div>
      </footer>
    </>
  );
}
