import Link from "next/link";
import { LandingNav } from "@/components/layout/LandingNav";

export const metadata = { title: "Verity — your real story, tailored to every job" };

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

export default function Landing() {
  return (
    <div>
      <LandingNav />
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
      <section className="py-12 md:py-20 md:grid md:grid-cols-[1.1fr_1fr] md:gap-12 items-start">
        <div className="max-w-xl">
          <h1 className="text-3xl md:text-4xl font-bold leading-tight text-foreground">
            Your real story, tailored to every job.
          </h1>
          <p className="mt-5 text-lg text-muted-foreground">
            Tell your story once. Verity tailors it to each job ad — every
            bullet traceable to something you actually did — and keeps track of
            every application.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-4">
            <Link href="/demo" className="btn-primary text-center">
              Try the demo
            </Link>
            <Link href="/signup" className="btn-secondary text-center">
              Create my profile
            </Link>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            The demo uses a sample profile — no signup, no personal data.
          </p>
        </div>

        {/* The paper: the deliverable itself is the hero object */}
        <div className="mt-12 md:mt-0">
          <div
            className="card-surface shadow-lg p-6 sm:p-8"
            aria-label="Example tailored CV with source references"
          >
            <div className="border-b border-border pb-4">
              <p className="font-bold text-foreground">Nurul Iman binti Ahmad</p>
              <p className="text-sm text-muted-foreground mt-1">
                Backend Engineer (Graduate Programme) — PayNex Sdn Bhd
              </p>
            </div>
            <ul className="mt-4 space-y-4">
              {previewBullets.map((b, i) => (
                <li
                  key={i}
                  className="rise border-l-4 border-primary pl-4"
                  style={{ animationDelay: `${i * 150}ms` }}
                >
                  <p className="text-base text-foreground">{b.text}</p>
                  <p className="mt-2 text-sm font-semibold text-primary">
                    {b.source}
                  </p>
                </li>
              ))}
            </ul>
            <div className="mt-6 border-t border-border pt-4">
              <div className="border-l-4 border-dashed border-warning pl-4">
                <p className="text-sm text-foreground">
                  <span className="font-semibold text-warning">Missing:</span>{" "}
                  message queues (RabbitMQ, Kafka) — not in your profile
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="pb-16 max-w-xl">
        <h2 className="text-xl font-bold text-foreground">Why it&rsquo;s different</h2>
        <p className="mt-3 text-base text-muted-foreground">
          Other AI CV tools invent skills and you find out in the interview.
          Verity only rewrites what your profile can prove, and tells you
          plainly what the job wants that you don&rsquo;t have yet.
        </p>
      </section>
      </div>
    </div>
  );
}
