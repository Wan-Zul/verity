"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, CircleAlert, Pencil, Loader2 } from "lucide-react";

interface ExtractedJob {
  company: string | null;
  role: string | null;
  location: string | null;
  deadline: string | null;
  requirements: string[];
}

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

interface TailorResponse {
  job: ExtractedJob;
  pastedFallback?: boolean;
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
  matched: {
    label: "Matched",
    cls: "bg-primary/10 text-primary",
    icon: Check,
  },
  rephrased: {
    label: "Rephrased",
    cls: "bg-accent/15 text-accent-ink",
    icon: Pencil,
  },
  missing: {
    label: "Missing",
    cls: "bg-warning-bg text-warning",
    icon: CircleAlert,
  },
} as const;

function TailorInner() {
  const params = useSearchParams();
  const isDemo = params.get("demo") === "1";
  const [cvText, setCvText] = useState("");
  const [adText, setAdText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TailorResponse | null>(null);
  const [gapAnswers, setGapAnswers] = useState<Record<string, string>>({});
  const [savingApp, setSavingApp] = useState(false);
  const [appSaved, setAppSaved] = useState(false);
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setLoggedIn(Boolean(d.user)))
      .catch(() => setLoggedIn(false));
    if (isDemo) {
      // AC7: demo mode — sample profile + sample ad, no signup.
      setLoading(true);
      fetch("/api/demo/tailor", { method: "POST" })
        .then((r) => r.json())
        .then((data) => {
          if (data.error) throw new Error(data.error);
          setResult(data);
          setAdText(data.job ? "Sample job ad (demo)" : "");
        })
        .catch((e) =>
          setError(e instanceof Error ? e.message : "The demo couldn't run right now.")
        )
        .finally(() => setLoading(false));
    }
  }, [isDemo]);

  async function saveAsApplication() {
    if (!result?.job) return;
    setSavingApp(true);
    setError(null);
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: result.job.company ?? "Unknown company",
          role: result.job.role ?? "Untitled role",
          status: "Saved",
          deadline: result.job.deadline ?? null,
          notes: result.gaps
            .filter((g) => g.status === "missing")
            .slice(0, 3)
            .map((g) => `Gap: ${g.requirement}`)
            .join("; ")
            .slice(0, 500),
          jobRawText: adText.slice(0, 20_000),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't save the application.");
      setAppSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setSavingApp(false);
    }
  }

  async function tailor(saveAnswers = false) {
    if (!adText.trim()) {
      setError("Paste the job ad first.");
      return;
    }
    const answers = Object.entries(gapAnswers)
      .filter(([req, ans]) => req && ans.trim())
      .map(([requirement, answer]) => ({ requirement, answer: answer.trim() }));
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adText,
          cvText: cvText.trim() || undefined,
          gapAnswers: answers,
          saveGapAnswers: saveAnswers,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setResult(data);
      if (saveAnswers) setGapAnswers({});
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "The AI service is unreachable. Try again in a minute."
      );
    } finally {
      setLoading(false);
    }
  }

  const itemLabel = (ids: string[]) =>
    ids.map((id) => result?.profileItems.find((p) => p.id === id)).filter(Boolean).map((p) => `${p!.id}: ${p!.title}${p!.org ? `, ${p!.org}` : ""}`).join("; ");

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl md:text-[28px] font-bold text-foreground">
        Tailor my CV
      </h1>
      <p className="mt-2 text-muted-foreground max-w-xl">
        {loggedIn === false
          ? "Log in to use your saved profile, or paste your CV text below with the job ad."
          : "Every bullet in the result traces back to your saved profile — nothing invented."}
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-warning bg-warning-bg px-4 py-3 text-foreground"
        >
          {error}
        </div>
      )}

      {!result && !isDemo && (
        <section className="mt-6 grid lg:grid-cols-2 gap-6 items-start">
          {loggedIn === false && (
          <div className="card-surface p-6">
            <label htmlFor="cv" className="block font-semibold text-foreground mb-2">
              Your CV text (optional when logged in)
            </label>
            <textarea
              id="cv"
              name="cv"
              autoComplete="off"
              spellCheck={false}
              className="field-input min-h-72 touch-manipulation"
              placeholder="Paste your CV as plain text — experience, education, projects, skills…"
              value={cvText}
              onChange={(e) => setCvText(e.target.value)}
            />
          </div>
          )}
          <div className="card-surface p-6">
            <label htmlFor="ad" className="block font-semibold text-foreground mb-2">
              Job ad
            </label>
            <textarea
              id="ad"
              name="ad"
              autoComplete="off"
              className="field-input min-h-72 touch-manipulation"
              placeholder="Paste the full job ad…"
              value={adText}
              onChange={(e) => setAdText(e.target.value)}
            />
          </div>
          <div className="lg:col-span-2">
            <button
              type="button"
              className="btn-primary"
              onClick={() => tailor(false)}
              disabled={loading}
            >
              {loading ? "Tailoring…" : "Tailor my CV"}
            </button>
            {loading && (
              <p className="mt-3 text-sm text-muted-foreground" aria-live="polite">
                Reading your profile against the ad. This usually takes under a
                minute.
              </p>
            )}
          </div>
        </section>
      )}

      {result && (
        <div className="mt-6 grid lg:grid-cols-[1fr_400px] gap-6 items-start">
          {/* CV output */}
          <section aria-label="Tailored CV" className="card-surface shadow-soft p-6 sm:p-8">
            <div className="border-b border-border pb-4">
              <h2 className="text-lg font-bold text-foreground">{result.cv.headline}</h2>
              <p className="text-sm text-muted-foreground mt-1">
                {result.job.role ?? "Role"} — {result.job.company ?? "Company not stated"}
                {result.job.deadline ? ` · apply by ${result.job.deadline}` : ""}
              </p>
            </div>
            <p className="mt-4 text-foreground">{result.cv.summary}</p>
            <ul className="mt-4 space-y-4">
              {result.cv.bullets.map((b, i) => (
                <li
                  key={i}
                  className="rise border-l-4 border-primary pl-4"
                  style={{ animationDelay: `${i * 120}ms` }}
                >
                  <p className="text-foreground">{b.text}</p>
                  <p className="mt-1 text-sm font-semibold text-primary">
                    Sources: {itemLabel(b.sourceIds)}
                  </p>
                </li>
              ))}
            </ul>
            {result.cv.droppedBullets.length > 0 && (
              <div className="mt-6 border-t border-border pt-4">
                <h3 className="font-bold text-foreground text-sm">
                  Checked and left out ({result.cv.droppedBullets.length})
                </h3>
                <ul className="mt-2 space-y-2">
                  {result.cv.droppedBullets.map((b, i) => (
                    <li key={i} className="border-l-4 border-warning pl-4">
                      <p className="text-sm text-muted-foreground line-through decoration-warning/60">
                        {b.text}
                      </p>
                      <p className="text-xs text-warning font-semibold">{b.reason}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {result.cv.skills.length > 0 && (
              <div className="mt-6 border-t border-border pt-4 flex flex-wrap gap-2">
                {result.cv.skills.map((s) => (
                  <span key={s} className="chip chip-navy">{s}</span>
                ))}
              </div>
            )}
            <div className="mt-6 flex flex-col sm:flex-row gap-4">
              <button
                type="button"
                className="btn-secondary !px-4 !py-2"
                onClick={() => setResult(null)}
              >
                Start over
              </button>
              <form
                action="/api/export"
                method="post"
                target="_blank"
                className="contents"
              >
                <input type="hidden" name="payload" value={result ? JSON.stringify({
                  headline: result.cv.headline,
                  summary: result.cv.summary,
                  bullets: result.cv.bullets,
                  skills: result.cv.skills,
                  jobRole: result.job.role ?? "",
                  jobCompany: result.job.company ?? "",
                }) : ""} />
                <button type="submit" className="btn-primary !px-4 !py-2">
                  Export as PDF
                </button>
              </form>
              {!isDemo && (
                <button
                  type="button"
                  className="btn-primary !px-4 !py-2 inline-flex items-center gap-2"
                  onClick={saveAsApplication}
                  disabled={savingApp || appSaved}
                >
                  {savingApp ? (
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Check size={16} aria-hidden="true" />
                  )}
                  {appSaved ? "Saved to tracker" : "Save as application"}
                </button>
              )}
            </div>
          </section>

          {/* Gap panel */}
          <aside aria-label="Gap panel" className="card-surface p-6 lg:sticky lg:top-20">
            <h2 className="text-lg font-bold text-foreground">Gap panel</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {result.gaps.filter((g) => g.status !== "missing").length} of{" "}
              {result.gaps.length} requirements covered by your profile.
            </p>
            <ul className="mt-4 space-y-3">
              {result.gaps.map((g, i) => {
                const meta = gapMeta[g.status];
                const Icon = meta.icon;
                return (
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
                        <span className={`chip ${meta.cls} shrink-0`}>
                          <Icon size={14} aria-hidden="true" />
                          {meta.label}
                        </span>
                      </div>
                      {g.sourceIds.length > 0 && (
                        <p className="mt-2 text-xs font-semibold text-primary">
                          {itemLabel(g.sourceIds)}
                        </p>
                      )}
                      {g.status === "missing" && (
                        <>
                          <p className="mt-2 text-xs text-warning font-semibold">
                            Not added to your CV — the profile doesn&rsquo;t show this.
                          </p>
                          <label
                            htmlFor={`gap-${i}`}
                            className="block text-sm font-semibold text-foreground mt-3"
                          >
                            Do you have this? Tell us about it.
                          </label>
                          <textarea
                            id={`gap-${i}`}
                            name={`gap-${i}`}
                            autoComplete="off"
                            className="field-input mt-2 min-h-20 text-base touch-manipulation"
                            placeholder="e.g. I used RabbitMQ in my internship to…"
                            value={gapAnswers[g.requirement] ?? ""}
                            onChange={(e) =>
                              setGapAnswers((a) => ({ ...a, [g.requirement]: e.target.value }))
                            }
                          />
                          <p className="mt-2 text-xs text-muted-foreground">
                            Skip it and it stays listed as missing — nothing is invented.
                          </p>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            {Object.values(gapAnswers).some((a) => a?.trim()) && (
              <button
                type="button"
                className="btn-primary w-full mt-4"
                onClick={() => tailor(true)}
                disabled={loading}
              >
                {loading ? "Regenerating…" : "Save my answers & regenerate"}
              </button>
            )}
            <button
              type="button"
              className="btn-secondary w-full mt-3"
              onClick={() => tailor(false)}
              disabled={loading}
            >
              {loading ? "Regenerating…" : "Regenerate"}
            </button>
            <p className="mt-4 text-xs text-muted-foreground">
              AI provider: {result.ai.source}
              {result.ai.fallbackUsed ? " (fallback)" : ""} · {result.ai.latencyMs}ms
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}

export default function TailorPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 text-muted-foreground">Loading…</div>
      }
    >
      <TailorInner />
    </Suspense>
  );
}
