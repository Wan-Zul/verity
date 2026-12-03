"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowLeft, CalendarClock, Download, ExternalLink, Mail, MapPin, Pencil, Phone, Sparkles, Trash2 } from "lucide-react";
import { Loading, Skeleton } from "@/components/Skeleton";
import { ResumeSheet } from "@/components/resume/ResumeSheet";
import { APPLICATION_STATUSES, StatusChip } from "@/lib/status";
import type { ResumeDoc } from "@/lib/resume-doc";

interface Job {
  id: string;
  role: string;
  company: string;
  status: string;
  companyEmail: string | null;
  companyPhone: string | null;
  companyAddress: string | null;
  location: string | null;
  jobUrl: string | null;
  deadline: string | null;
  notes: string;
  jobRawText: string | null;
  hasResume: boolean;
  tailoredAt: string | null;
  tailoredCv: { gaps?: { requirement: string; status: "matched" | "rephrased" | "missing" }[] } | null;
  reminders: string[];
}

interface PrepQ {
  question: string;
  freeAnswer?: string;
  answer?: { situation: string; task: string; action: string; result: string; source_ids: string[] };
}

const TABS = [
  ["resume", "Resume"],
  ["letter", "Cover letter"],
  ["prep", "Interview prep"],
  ["ad", "Job ad"],
] as const;
type Tab = (typeof TABS)[number][0];

const GAP = {
  matched: { label: "Matched", cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
  rephrased: { label: "Rephrased", cls: "bg-accent/15 text-accent-ink" },
  missing: { label: "Missing", cls: "bg-warning-bg text-warning" },
} as const;

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init && { ...init, headers: { "Content-Type": "application/json" } });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error ?? "Something went wrong. Try again.");
  return d;
}

export default function JobViewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [doc, setDoc] = useState<ResumeDoc | null>(null);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("resume");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [letter, setLetter] = useState<string | null>(null);
  const [prep, setPrep] = useState<PrepQ[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    call<{ application: Job; resumeDoc: ResumeDoc | null; hasPhoto: boolean }>("/api/applications?id=" + id)
      .then((d) => {
        setJob(d.application);
        setDoc(d.resumeDoc);
        setHasPhoto(d.hasPhoto);
      })
      .catch((e) => setLoadError(e.message));
    call<{ letter: string | null }>("/api/cover-letter?applicationId=" + id)
      .then((d) => setLetter(d.letter))
      .catch(() => {});
    call<{ questions: PrepQ[] }>("/api/interview-prep?applicationId=" + id)
      .then((d) => setPrep(d.questions))
      .catch(() => {});
  }, [id]);

  async function run(key: string, fn: () => Promise<void>) {
    setBusy(key);
    setError(null);
    setSaved(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(null);
    }
  }

  const changeStatus = (status: string) =>
    run("status", async () => {
      const d = await call<{ application: Job }>("/api/applications?id=" + id, { method: "PATCH", body: JSON.stringify({ status }) });
      setJob((j) => j && { ...j, status: d.application.status });
    });

  const remove = () =>
    run("delete", async () => {
      await call("/api/applications?id=" + id, { method: "DELETE" });
      router.push("/tracker");
    });

  const body = (extra: object) => JSON.stringify({ applicationId: id, ...extra });

  if (loadError) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <p role="alert" className="rounded-lg bg-warning-bg px-4 py-3 font-semibold text-warning">
          {loadError}
        </p>
        <Link href="/tracker" className="btn-secondary mt-4">
          Back to tracker
        </Link>
      </div>
    );
  }

  if (!job) {
    return (
      <Loading label="job" className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="mt-3 h-8 w-72" />
        <Skeleton className="mt-2 h-5 w-48" />
        <Skeleton className="mt-8 h-10 w-80" />
        <Skeleton className="mt-6 h-[560px] !rounded-xl" />
      </Loading>
    );
  }

  const gaps = job.tailoredCv?.gaps ?? [];
  const contact = [
    job.companyEmail && { Icon: Mail, text: job.companyEmail, href: `mailto:${job.companyEmail}` },
    job.companyPhone && { Icon: Phone, text: job.companyPhone, href: `tel:${job.companyPhone.replace(/\s/g, "")}` },
    (job.companyAddress || job.location) && { Icon: MapPin, text: job.companyAddress || job.location },
    job.deadline && { Icon: CalendarClock, text: `Apply by ${job.deadline}` },
    job.jobUrl && { Icon: ExternalLink, text: "Job link", href: job.jobUrl },
  ].filter(Boolean) as { Icon: typeof Mail; text: string; href?: string }[];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link href="/tracker" className="focus-ring inline-flex items-center gap-1.5 rounded text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft size={16} aria-hidden="true" /> Back to tracker
      </Link>

      <header className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{job.role}</h1>
            <StatusChip status={job.status} />
          </div>
          <p className="mt-1 text-lg text-muted-foreground">{job.company}</p>
          {contact.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
              {contact.map(({ Icon, text, href }) => (
                <li key={text} className="inline-flex items-center gap-1.5">
                  <Icon size={14} aria-hidden="true" />
                  {href ? (
                    <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="focus-ring rounded hover:text-foreground hover:underline">
                      {text}
                    </a>
                  ) : (
                    text
                  )}
                </li>
              ))}
            </ul>
          )}
          {job.reminders.map((r) => (
            <p key={r} className="mt-2 text-sm font-semibold text-warning">
              {r}
            </p>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Status" className="field-input !w-auto !py-2" value={job.status} disabled={busy === "status"} onChange={(e) => changeStatus(e.target.value)}>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <Link href={`/applications/new?edit=${id}`} className="btn-secondary !px-4">
            <Pencil size={16} aria-hidden="true" /> Edit
          </Link>
          {confirmDelete ? (
            <>
              <button type="button" onClick={remove} disabled={busy === "delete"} className="focus-ring inline-flex min-h-[44px] items-center rounded-lg bg-warning px-4 font-semibold text-background cursor-pointer">
                Delete job
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)} className="btn-ghost">
                Keep
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} className="btn-ghost !px-3 hover:!text-warning" aria-label="Delete job">
              <Trash2 size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      <div role="tablist" aria-label="Job tools" className="relative mt-8 inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`focus-ring relative min-h-[40px] rounded-md px-4 py-2 font-semibold transition-colors cursor-pointer ${
              tab === key ? "text-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab === key && <motion.span layoutId="job-tab" className="absolute inset-0 rounded-md bg-surface shadow-soft" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
            <span className="relative">{label}</span>
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-warning-bg px-4 py-3 text-sm font-semibold text-warning">
          {error}
        </p>
      )}

      <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="mt-6" role="tabpanel">
        {tab === "resume" &&
          (doc ? (
            <div className="grid items-start gap-6 lg:grid-cols-[1fr_300px]">
              <ResumeSheet doc={doc} photoUrl={hasPhoto ? "/api/profile/photo" : null} />
              <aside className="space-y-4 lg:sticky lg:top-6">
                <a href={`/api/resume/pdf?applicationId=${id}`} className="btn-primary press w-full">
                  <Download size={18} aria-hidden="true" /> Download PDF
                </a>
                <Link href={`/applications/new?edit=${id}`} className="btn-secondary w-full">
                  <Sparkles size={16} aria-hidden="true" /> Tailor again
                </Link>
                {job.tailoredAt && <p className="text-xs text-muted-foreground">Tailored {new Date(job.tailoredAt).toLocaleString("en-MY")}</p>}
                {gaps.length > 0 && (
                  <section className="card-surface p-5" aria-labelledby="gaps-h">
                    <h2 id="gaps-h" className="font-semibold text-foreground">
                      Requirements
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {gaps.filter((g) => g.status !== "missing").length} of {gaps.length} covered by your profile.
                    </p>
                    <ul className="mt-3 space-y-2">
                      {gaps.map((g) => (
                        <li key={g.requirement} className="flex items-start justify-between gap-2 text-sm">
                          <span className="text-foreground">{g.requirement}</span>
                          <span className={`chip shrink-0 !px-2 !py-0.5 !text-xs ${GAP[g.status].cls}`}>{GAP[g.status].label}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </aside>
            </div>
          ) : (
            <div className="card-surface flex flex-col items-center px-6 py-14 text-center">
              <Sparkles size={28} className="text-accent" aria-hidden="true" />
              <h2 className="mt-3 font-semibold text-foreground">No tailored resume yet</h2>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">Let the AI tailor your master resume to this job. Then download it as a PDF.</p>
              <Link href={`/applications/new?edit=${id}`} className="btn-primary press mt-5">
                <Sparkles size={16} aria-hidden="true" /> Tailor with AI
              </Link>
            </div>
          ))}

        {tab === "letter" && (
          <section className="card-surface p-6" aria-label="Cover letter">
            <p className="text-sm text-muted-foreground">Written only from your profile and this job&rsquo;s details. Edit it before you send it.</p>
            {letter === null ? (
              <button
                type="button"
                className="btn-primary mt-4"
                disabled={busy !== null}
                onClick={() => run("letter", async () => setLetter((await call<{ text: string }>("/api/cover-letter", { method: "POST", body: body({}) })).text))}
              >
                {busy === "letter" ? "Writing…" : "Write my cover letter"}
              </button>
            ) : (
              <>
                <textarea aria-label="Cover letter text" className="field-input mt-4 min-h-80" value={letter} onChange={(e) => setLetter(e.target.value)} />
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={busy !== null}
                    onClick={() =>
                      run("letter-save", async () => {
                        await call("/api/cover-letter", { method: "PUT", body: body({ text: letter }) });
                        setSaved("letter");
                      })
                    }
                  >
                    {busy === "letter-save" ? "Saving…" : saved === "letter" ? "Saved" : "Save letter"}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={busy !== null}
                    onClick={() =>
                      window.confirm("Rewrite the letter? Your edits will be replaced.") &&
                      run("letter", async () => setLetter((await call<{ text: string }>("/api/cover-letter", { method: "POST", body: body({}) })).text))
                    }
                  >
                    {busy === "letter" ? "Writing…" : "Rewrite"}
                  </button>
                </div>
              </>
            )}
          </section>
        )}

        {tab === "prep" && (
          <section className="card-surface p-6" aria-label="Interview prep">
            <p className="text-sm text-muted-foreground">Likely questions, with STAR answers drafted from your real experience.</p>
            {prep.length === 0 ? (
              <button
                type="button"
                className="btn-primary mt-4"
                disabled={busy !== null}
                onClick={() => run("prep", async () => setPrep((await call<{ questions: PrepQ[] }>("/api/interview-prep", { method: "POST", body: body({}) })).questions ?? []))}
              >
                {busy === "prep" ? "Preparing…" : "Prepare interview questions"}
              </button>
            ) : (
              <>
                <ol className="mt-4 space-y-6">
                  {prep.map((q, i) => (
                    <li key={i} className="border-l-4 border-primary pl-4">
                      <p className="font-semibold text-foreground">{q.question}</p>
                      {q.answer && (
                        <dl className="mt-2 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                          {(["situation", "task", "action", "result"] as const).map((k) => (
                            <div key={k}>
                              <dt className="font-semibold capitalize text-foreground">{k}</dt>
                              <dd className="text-muted-foreground">{q.answer![k]}</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                      <textarea
                        aria-label={`Your answer to: ${q.question}`}
                        placeholder="Your own answer"
                        className="field-input mt-3 min-h-20"
                        value={q.freeAnswer ?? ""}
                        onChange={(e) => setPrep((qs) => qs.map((x, xi) => (xi === i ? { ...x, freeAnswer: e.target.value } : x)))}
                      />
                    </li>
                  ))}
                </ol>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={busy !== null}
                    onClick={() =>
                      run("prep-save", async () => {
                        await call("/api/interview-prep", { method: "PUT", body: body({ questions: prep }) });
                        setSaved("prep");
                      })
                    }
                  >
                    {busy === "prep-save" ? "Saving…" : saved === "prep" ? "Saved" : "Save my answers"}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={busy !== null}
                    onClick={() =>
                      window.confirm("Regenerate the questions? Your answers will be replaced.") &&
                      run("prep", async () => setPrep((await call<{ questions: PrepQ[] }>("/api/interview-prep", { method: "POST", body: body({}) })).questions ?? []))
                    }
                  >
                    Regenerate
                  </button>
                </div>
              </>
            )}
          </section>
        )}

        {tab === "ad" && (
          <section className="card-surface p-6" aria-label="Job ad">
            {job.jobRawText ? (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">{job.jobRawText}</p>
            ) : (
              <p className="text-sm text-muted-foreground">No job ad saved. Edit the job to paste a screenshot or the ad text.</p>
            )}
            {job.notes && (
              <>
                <h2 className="mt-6 font-semibold text-foreground">Notes</h2>
                <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{job.notes}</p>
              </>
            )}
          </section>
        )}
      </motion.div>
    </div>
  );
}
