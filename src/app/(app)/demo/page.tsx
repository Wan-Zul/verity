"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileCheck2, Loader2 } from "lucide-react";

// AC7 demo mode: a first-time visitor reaches a tailored CV result with no
// signup and no personal data (built-in sample profile + sample job ad).
// Reached from the landing page's "Try the demo" — 2 clicks total.

interface GapItem {
  requirement: string;
  status: "matched" | "rephrased" | "missing";
  sourceIds: string[];
}

interface Bullet {
  text: string;
  sourceIds: string[];
  section: "experience" | "education";
}

interface DroppedBullet {
  text: string;
  sourceIds: string[];
  reason: string;
}

interface DemoResponse {
  job: { company: string | null; role: string | null; deadline: string | null };
  profileItems: { id: string; title: string; org: string }[];
  cv: {
    headline: string;
    summary: string;
    bullets: Bullet[];
    droppedBullets: DroppedBullet[];
    skills: string[];
  };
  gaps: GapItem[];
  ai: { source: string; latencyMs: number; fallbackUsed: boolean };
}

const gapMeta = {
  matched: { label: "Matched", cls: "bg-primary/10 text-primary" },
  rephrased: { label: "Rephrased", cls: "bg-accent/15 text-accent-ink" },
  missing: { label: "Missing", cls: "bg-warning-bg text-warning" },
} as const;

export default function DemoPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DemoResponse | null>(null);

  useEffect(() => {
    fetch("/api/demo/tailor", { method: "POST" })
      .then((r) => r.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setResult(data);
      })
      .catch((e) =>
        setError(e instanceof Error ? e.message : "The demo couldn't run right now.")
      )
      .finally(() => setLoading(false));
  }, []);

  const itemLabel = (ids: string[]) =>
    ids
      .map((id) => result?.profileItems.find((p) => p.id === id))
      .filter(Boolean)
      .map((p) => `${p!.title}${p!.org ? `, ${p!.org}` : ""}`)
      .join("; ");

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Demo</h1>
          <p className="mt-2 text-muted-foreground max-w-xl">
            A sample profile, tailored for a sample job. This is exactly what
            Verity does with your real profile — every bullet traceable,
            nothing invented.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-4">
          <Link href="/signup" className="btn-primary text-center">
            Create my profile
          </Link>
        </div>
      </div>

      {loading && (
        <p className="mt-8 text-muted-foreground inline-flex items-center gap-2" aria-live="polite">
          <Loader2 size={18} className="animate-spin" aria-hidden="true" />
          Tailoring the sample resume… usually under a minute.
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-warning bg-warning-bg px-4 py-3 text-foreground"
        >
          {error} Nothing you entered is stored — this demo uses built-in sample data.
        </div>
      )}

      {result && (
        <div className="mt-6 grid lg:grid-cols-[1fr_380px] gap-6 items-start">
          <section aria-label="Sample tailored resume" className="paper rounded-md border border-border bg-surface p-6 shadow-paper sm:p-8">
            <div className="border-b border-border pb-4">
              <h2 className="text-lg font-bold text-foreground">{result.cv.headline}</h2>
              <p className="text-sm text-muted-foreground mt-1">
                {result.job.role} — {result.job.company}
                {result.job.deadline ? `, apply by ${result.job.deadline}` : ""}
              </p>
            </div>
            <p className="mt-4 text-foreground">{result.cv.summary}</p>
            <ul className="mt-4 space-y-4">
              {result.cv.bullets.map((b, i) => (
                <li key={i} className="border-l-[3px] border-foreground pl-4">
                  <p className="text-foreground">{b.text}</p>
                  <p className="source-line">
                    <FileCheck2 size={14} aria-hidden="true" /> From: {itemLabel(b.sourceIds)}
                  </p>
                </li>
              ))}
            </ul>
            {result.cv.skills.length > 0 && (
              <div className="mt-6 border-t border-border pt-4 flex flex-wrap gap-2">
                {result.cv.skills.map((s) => (
                  <span key={s} className="chip chip-navy">{s}</span>
                ))}
              </div>
            )}
          </section>

          <aside aria-label="Gap panel" className="card-surface p-6 lg:sticky lg:top-20">
            <h2 className="text-lg font-bold text-foreground">Gap panel</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {result.gaps.filter((g) => g.status !== "missing").length} of {result.gaps.length} requirements covered by the sample profile.
            </p>
            <ul className="mt-4 space-y-3">
              {result.gaps.map((g, i) => (
                <li key={i}>
                  <div
                    className={`rounded-lg px-4 py-3 ${
                      g.status === "missing"
                        ? "border border-dashed border-warning/60 bg-warning-bg"
                        : "bg-muted"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm text-foreground flex-1">{g.requirement}</p>
                      <span className={`chip ${gapMeta[g.status].cls} shrink-0`}>
                        {gapMeta[g.status].label}
                      </span>
                    </div>
                    {g.sourceIds.length > 0 && (
                      <p className="mt-2 text-sm font-semibold text-primary">
                        {itemLabel(g.sourceIds)}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-muted-foreground">
              Drafted by {result.ai.source}
              {result.ai.fallbackUsed ? " (backup model)" : ""} in {(result.ai.latencyMs / 1000).toFixed(1)} s.
            </p>
          </aside>
        </div>
      )}

      {result && (
        <section className="mt-10 flex flex-col gap-4 rounded-xl bg-navy p-6 text-white sm:flex-row sm:items-center sm:justify-between dark:bg-surface dark:text-foreground">
          <div>
            <h2 className="text-xl font-bold">Now do this with your real experience</h2>
            <p className="mt-1 text-white/75 dark:text-muted-foreground">Build your profile once and tailor it to every job you apply for.</p>
          </div>
          <Link href="/signup" className="focus-ring inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg bg-accent px-6 py-3 font-semibold text-navy hover:opacity-90">
            Create my profile
          </Link>
        </section>
      )}
    </div>
  );
}
