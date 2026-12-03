"use client";

import { ClipboardEvent, DragEvent, FormEvent, ReactNode, Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Check, Download, ImagePlus, Loader2, Sparkles, Wand2 } from "lucide-react";
import { Loading, Skeleton } from "@/components/Skeleton";
import { ResumeSheet } from "@/components/resume/ResumeSheet";
import type { ResumeDoc } from "@/lib/resume-doc";
import { APPLICATION_STATUSES } from "@/lib/status";

// Add or edit one tracked job. The user pastes the ad text (or, as a fallback,
// a screenshot read on this device with OCR), the AI fills the empty fields,
// and the AI can tailor the master resume to the ad before saving.

// A resume-shaped placeholder whose lines appear one by one while the AI writes.
// Widths are percentages; "b" rows get a bullet dot, "h" rows are section headings.
const BUILD_ROWS: [kind: "name" | "h" | "t" | "b", width: number][] = [
  ["name", 58], ["t", 72],
  ["h", 34], ["t", 96], ["t", 92], ["t", 64],
  ["h", 22], ["t", 88], ["t", 70],
  ["h", 40], ["t", 80], ["b", 90], ["b", 84], ["b", 66],
  ["t", 74], ["b", 88], ["b", 60],
];

function ResumeBuilding() {
  const still = useReducedMotion();
  return (
    <Loading label="your tailored resume" className="mt-4">
      <div className="rounded-lg border border-border bg-background p-4 shadow-sm">
        {BUILD_ROWS.map(([kind, w], i) => (
          <motion.div
            key={i}
            className={`flex items-center gap-2 ${kind === "h" ? "mt-3 border-b border-border pb-1" : "mt-1.5"} ${i === 0 ? "!mt-0" : ""}`}
            initial={still ? false : { opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: still ? 0 : i * 0.14, duration: 0.25 }}
          >
            {kind === "b" && <span className="h-1 w-1 shrink-0 rounded-full bg-muted-foreground/40" />}
            <span className="block" style={{ width: `${w}%` }}>
              <Skeleton className={kind === "name" ? "h-3.5" : kind === "h" ? "h-2.5 !bg-foreground/15" : "h-2"} />
            </span>
          </motion.div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Writing your resume from your profile… this can take up to a minute.</p>
    </Loading>
  );
}

interface Form {
  role: string;
  company: string;
  status: string;
  deadline: string;
  location: string;
  companyEmail: string;
  companyPhone: string;
  companyAddress: string;
  jobUrl: string;
  jobRawText: string;
  notes: string;
}

const EMPTY: Form = {
  role: "",
  company: "",
  status: "Saved",
  deadline: "",
  location: "",
  companyEmail: "",
  companyPhone: "",
  companyAddress: "",
  jobUrl: "",
  jobRawText: "",
  notes: "",
};

interface TailorResult {
  cv: { headline: string; bullets: unknown[]; skills: string[] };
  gaps: { requirement: string; status: "matched" | "rephrased" | "missing" }[];
}

type Busy = null | "ocr" | "fill" | "tailor" | "save";

/** Button whose label morphs between idle, working and done. */
function MorphButton({
  state,
  onClick,
  type = "button",
  className,
  disabled,
  idle,
  working,
  done,
}: {
  state: "idle" | "working" | "done";
  onClick?: () => void;
  type?: "button" | "submit";
  className: string;
  disabled?: boolean;
  idle: ReactNode;
  working: string;
  done: string;
}) {
  return (
    <motion.button layout type={type} onClick={onClick} disabled={disabled || state === "working"} className={className} transition={{ layout: { duration: 0.2 } }}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={state}
          className="inline-flex items-center gap-2"
          initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
          transition={{ duration: 0.18 }}
        >
          {state === "working" ? (
            <>
              <Loader2 size={18} className="animate-spin" aria-hidden="true" /> {working}
            </>
          ) : state === "done" ? (
            <>
              <Check size={18} aria-hidden="true" /> {done}
            </>
          ) : (
            idle
          )}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

function Field({ id, label, children, hint }: { id: string; label: string; children: ReactNode; hint?: string }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-foreground">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function JobFormInner() {
  const router = useRouter();
  const editId = useSearchParams().get("edit");
  const [id, setId] = useState<string | null>(editId);
  const [form, setForm] = useState<Form>(EMPTY);
  const [loaded, setLoaded] = useState(!editId);
  const [busy, setBusy] = useState<Busy>(null);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [tailored, setTailored] = useState<TailorResult | null>(null);
  const [hadResume, setHadResume] = useState(false);
  const [resume, setResume] = useState<{ doc: ResumeDoc; hasPhoto: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editId) return;
    fetch("/api/applications?id=" + editId)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(({ application: a, resumeDoc, hasPhoto }) => {
        if (resumeDoc) setResume({ doc: resumeDoc, hasPhoto });
        setForm({
          role: a.role,
          company: a.company,
          status: a.status,
          deadline: a.deadline ?? "",
          location: a.location ?? "",
          companyEmail: a.companyEmail ?? "",
          companyPhone: a.companyPhone ?? "",
          companyAddress: a.companyAddress ?? "",
          jobUrl: a.jobUrl ?? "",
          jobRawText: a.jobRawText ?? "",
          notes: a.notes ?? "",
        });
        setHadResume(a.hasResume);
        setLoaded(true);
      })
      .catch(() => {
        setError("Couldn't load that job. It may have been deleted.");
        setLoaded(true);
      });
  }, [editId]);

  const set = (k: keyof Form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // ---------------------------------------------------------------- AI autofill
  async function autofill(text: string) {
    setBusy("fill");
    setNote("Filling the form from the ad…");
    try {
      const res = await fetch("/api/import-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Couldn't read the ad.");
      // Only fill what the user hasn't typed themselves.
      const pick = (cur: string, v: unknown) => (cur.trim() ? cur : typeof v === "string" ? v : cur);
      setForm((f) => ({
        ...f,
        role: pick(f.role, d.role),
        company: pick(f.company, d.company),
        location: pick(f.location, d.location),
        companyEmail: pick(f.companyEmail, d.companyEmail),
        companyPhone: pick(f.companyPhone, d.companyPhone),
        companyAddress: pick(f.companyAddress, d.companyAddress),
        deadline: f.deadline || (/^\d{4}-\d{2}-\d{2}/.test(d.deadline ?? "") ? d.deadline.slice(0, 10) : ""),
      }));
      setNote("Filled from the ad. Check each field — anything not in the ad was left blank.");
    } catch (e) {
      setNote(null);
      setError(e instanceof Error ? e.message : "Couldn't read the ad.");
    } finally {
      setBusy(null);
    }
  }

  // Screenshots are read on this device; only the recognised text is kept.
  async function readScreenshots(files: File[]) {
    const images = files.filter((f) => f.type.startsWith("image/"));
    if (images.length === 0) return;
    setError(null);
    setBusy("ocr");
    setNote("Getting the text reader ready…");
    let worker: Awaited<ReturnType<(typeof import("tesseract.js"))["createWorker"]>> | null = null;
    let text = "";
    try {
      const { createWorker } = await import("tesseract.js");
      worker = await createWorker("eng");
      const parts: string[] = [];
      for (let i = 0; i < images.length; i++) {
        setNote(`Reading screenshot ${i + 1} of ${images.length}…`);
        const { data } = await worker.recognize(images[i]);
        if (data.text.trim()) parts.push(data.text.trim());
      }
      text = parts.join("\n\n");
      if (!text) throw new Error();
    } catch {
      setNote(null);
      setError("Couldn't read that screenshot. Try a sharper one, or paste the ad text instead.");
      setBusy(null);
      return;
    } finally {
      await worker?.terminate();
    }
    const all = form.jobRawText.trim() ? `${form.jobRawText.trim()}\n\n${text}` : text;
    setForm((f) => ({ ...f, jobRawText: all }));
    await autofill(all);
  }

  function onPaste(e: ClipboardEvent) {
    const files = Array.from(e.clipboardData.files);
    if (files.some((f) => f.type.startsWith("image/"))) {
      e.preventDefault();
      readScreenshots(files);
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    readScreenshots(Array.from(e.dataTransfer.files));
  }

  // ------------------------------------------------------------------- saving
  async function persist(): Promise<string> {
    if (!form.role.trim()) throw new Error("Enter the job position.");
    if (!form.company.trim()) throw new Error("Enter the company name.");
    const body = {
      ...form,
      deadline: form.deadline || null,
      jobRawText: form.jobRawText.trim() || null,
      notes: form.notes.trim(),
    };
    const res = await fetch(id ? "/api/applications?id=" + id : "/api/applications", {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = await res.json();
    if (!res.ok) throw new Error(d.error ?? "Couldn't save the job.");
    setId(d.application.id);
    return d.application.id;
  }

  async function tailor() {
    setError(null);
    setNeedsProfile(false);
    if (!form.jobRawText.trim()) {
      setError("Paste the job ad text first, so the AI knows what to tailor to.");
      return;
    }
    setBusy("tailor");
    setNote("Tailoring your resume to this job. This can take up to a minute…");
    try {
      const appId = await persist();
      const res = await fetch("/api/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId: appId, adText: form.jobRawText.trim() }),
      });
      const d = await res.json();
      if (res.status === 422 && /profile/i.test(d.error ?? "")) setNeedsProfile(true);
      if (!res.ok) throw new Error(d.error ?? "The AI couldn't tailor your resume. Try again.");
      setTailored(d);
      setNote(null);
      // Show the finished resume on this page; if this fails the summary card still shows.
      const full = await fetch("/api/applications?id=" + appId).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (full?.resumeDoc) setResume({ doc: full.resumeDoc, hasPhoto: full.hasPhoto });
    } catch (e) {
      setNote(null);
      setError(e instanceof Error ? e.message : "The AI couldn't tailor your resume. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy("save");
    try {
      await persist();
      router.push("/tracker");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the job.");
      setBusy(null);
    }
  }

  if (!loaded) {
    return (
      <Loading label="job" className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="mt-3 h-8 w-64" />
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
          <Skeleton className="h-[520px] !rounded-xl" />
          <Skeleton className="h-72 !rounded-xl" />
        </div>
      </Loading>
    );
  }

  const covered = tailored ? tailored.gaps.filter((g) => g.status !== "missing").length : 0;
  const working = busy !== null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6" onPaste={onPaste}>
      <Link href="/tracker" className="focus-ring inline-flex items-center gap-1.5 rounded text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft size={16} aria-hidden="true" /> Back to tracker
      </Link>
      <h1 className="mt-3 text-2xl font-bold text-foreground sm:text-3xl">{editId ? "Edit job" : "Add job"}</h1>
      <p className="mt-1 text-muted-foreground">Paste the job ad and the AI fills in what it can find.</p>

      <form onSubmit={onSubmit} className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_360px]" noValidate>
        <div className="space-y-6">
          {/* The job ad: pasted text first, a screenshot only when the ad can't be copied */}
          <section
            aria-labelledby="ad-h"
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={`card-surface relative overflow-hidden p-6 transition-colors duration-200 ${dragging ? "!border-accent bg-accent/10" : ""}`}
          >
            {(busy === "ocr" || busy === "fill") && <span className="skeleton absolute inset-0 !rounded-none opacity-60" aria-hidden="true" />}
            <div className="relative">
              <label id="ad-h" htmlFor="jobRawText" className="font-semibold text-foreground">
                Paste the job ad
              </label>
              <p className="mt-1 text-sm text-muted-foreground">Copy the whole ad from the job site. The AI fills in the details below.</p>
              <textarea
                id="jobRawText"
                name="jobRawText"
                className="field-input mt-3 min-h-40"
                value={form.jobRawText}
                onChange={set("jobRawText")}
                onPaste={(e) => {
                  // A fresh, full ad: fill the fields straight away.
                  const pasted = e.clipboardData.getData("text");
                  if (!form.jobRawText.trim() && pasted.trim().length > 200 && !working) {
                    setError(null);
                    autofill(pasted);
                  }
                }}
                placeholder="Copy the whole ad from the job site and paste it here…"
              />
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                <button
                  type="button"
                  className="btn-secondary !min-h-[40px] !py-2 text-sm"
                  disabled={working || !form.jobRawText.trim()}
                  onClick={() => {
                    setError(null);
                    autofill(form.jobRawText);
                  }}
                >
                  <Wand2 size={16} aria-hidden="true" /> Fill in the details
                </button>
                <button
                  type="button"
                  className="focus-ring inline-flex items-center gap-1.5 rounded text-sm font-semibold text-muted-foreground hover:text-foreground disabled:opacity-50"
                  disabled={working}
                  onClick={() => fileRef.current?.click()}
                >
                  <ImagePlus size={16} aria-hidden="true" /> Ad is an image? Upload a screenshot
                </button>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                tabIndex={-1}
                aria-hidden="true"
                onChange={(e) => {
                  readScreenshots(Array.from(e.target.files ?? []));
                  e.target.value = "";
                }}
              />
              <p className="mt-2 text-xs text-muted-foreground">You can also drop or paste screenshots here. They&rsquo;re read on your device; only the text is saved.</p>
            </div>
          </section>

          <section className="card-surface space-y-5 p-6" aria-labelledby="job-details">
            <h2 id="job-details" className="font-semibold text-foreground">
              Job details
            </h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="role" label="Job position *">
                <input id="role" name="role" required autoComplete="off" className="field-input" value={form.role} onChange={set("role")} placeholder="e.g. Process Engineer" />
              </Field>
              <Field id="company" label="Company name *">
                <input id="company" name="company" required autoComplete="organization" className="field-input" value={form.company} onChange={set("company")} />
              </Field>
              <Field id="companyEmail" label="Company email">
                <input id="companyEmail" name="companyEmail" type="email" autoComplete="off" className="field-input" value={form.companyEmail} onChange={set("companyEmail")} placeholder="hr@company.com" />
              </Field>
              <Field id="companyPhone" label="Phone number">
                <input id="companyPhone" name="companyPhone" type="tel" autoComplete="off" className="field-input" value={form.companyPhone} onChange={set("companyPhone")} />
              </Field>
            </div>
            <Field id="companyAddress" label="Address">
              <input id="companyAddress" name="companyAddress" autoComplete="off" className="field-input" value={form.companyAddress} onChange={set("companyAddress")} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-3">
              <Field id="status" label="Status">
                <select id="status" name="status" className="field-input" value={form.status} onChange={set("status")}>
                  {APPLICATION_STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <Field id="deadline" label="Apply by">
                <input id="deadline" name="deadline" type="date" className="field-input" value={form.deadline} onChange={set("deadline")} />
              </Field>
              <Field id="location" label="Location">
                <input id="location" name="location" autoComplete="off" className="field-input" value={form.location} onChange={set("location")} />
              </Field>
            </div>
            <Field id="jobUrl" label="Job link">
              <input id="jobUrl" name="jobUrl" type="url" autoComplete="off" className="field-input" value={form.jobUrl} onChange={set("jobUrl")} placeholder="https://" />
            </Field>
            <Field id="notes" label="Notes">
              <textarea id="notes" name="notes" className="field-input min-h-24" value={form.notes} onChange={set("notes")} />
            </Field>
          </section>
        </div>

        {/* Side panel: AI tailoring + save */}
        {/* Not sticky once the resume is shown: it's taller than the screen */}
        <aside className={`space-y-4 ${resume ? "" : "lg:sticky lg:top-6"}`}>
          <section className="card-surface p-6" aria-labelledby="tailor-h">
            <h2 id="tailor-h" className="flex items-center gap-2 font-semibold text-foreground">
              <Sparkles size={18} className="text-accent" aria-hidden="true" /> Tailor my resume
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              The AI rewrites your master resume for this position, using only what&rsquo;s in your profile.
            </p>
            <MorphButton
              state={busy === "tailor" ? "working" : tailored ? "done" : "idle"}
              onClick={tailor}
              disabled={working}
              className="btn-primary mt-4 w-full"
              idle={<>{hadResume ? "Tailor again" : "Tailor with AI"}</>}
              working="Tailoring…"
              done="Tailored"
            />
            <AnimatePresence mode="wait">
              {busy === "tailor" && (
                <motion.div key="building" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                  <ResumeBuilding />
                </motion.div>
              )}
              {tailored && busy !== "tailor" && (
                <motion.div key="result" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="overflow-hidden">
                  <div className="mt-4 rounded-lg bg-muted p-4 text-sm">
                    <p className="font-semibold text-foreground">{tailored.cv.headline}</p>
                    <p className="mt-1 text-muted-foreground">
                      {tailored.cv.bullets.length} bullet{tailored.cv.bullets.length === 1 ? "" : "s"} · covers {covered} of {tailored.gaps.length} requirements
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            {hadResume && !tailored && !resume && <p className="mt-3 text-sm text-muted-foreground">This job already has a tailored resume.</p>}
          </section>

          {note && busy !== "tailor" && (
            <p className="flex items-start gap-2 rounded-lg bg-accent/10 px-4 py-3 text-sm text-foreground" aria-live="polite">
              {working && <Loader2 size={16} className="mt-0.5 shrink-0 animate-spin" aria-hidden="true" />}
              {note}
            </p>
          )}
          {error && (
            <div role="alert" className="rounded-lg bg-warning-bg px-4 py-3 text-sm font-semibold text-warning">
              <p>{error}</p>
              {needsProfile && (
                <Link href="/profile" className="btn-primary mt-3 !min-h-[36px] !py-1.5">
                  Finish my profile
                </Link>
              )}
            </div>
          )}

          <div className="flex gap-3">
            <MorphButton
              type="submit"
              state={busy === "save" ? "working" : "idle"}
              disabled={working}
              className="btn-primary flex-1"
              idle={<>Save job</>}
              working="Saving…"
              done="Saved"
            />
            <Link href="/tracker" className="btn-secondary">
              Cancel
            </Link>
          </div>
          <AnimatePresence>
            {resume && id && busy !== "tailor" && (
              <motion.section key="resume" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} aria-labelledby="resume-h">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h2 id="resume-h" className="text-sm font-semibold text-foreground">
                    Your tailored resume
                  </h2>
                  <div className="flex items-center gap-3 text-sm font-semibold">
                    <a href={`/api/resume/pdf?applicationId=${id}`} className="focus-ring inline-flex items-center gap-1 rounded text-primary hover:underline">
                      <Download size={14} aria-hidden="true" /> PDF
                    </a>
                    <Link href={`/applications/${id}`} className="focus-ring rounded text-muted-foreground hover:text-foreground hover:underline">
                      Full view
                    </Link>
                  </div>
                </div>
                <div className="max-h-[calc(100vh-6rem)] overflow-y-auto overscroll-contain rounded-md">
                  <ResumeSheet doc={resume.doc} photoUrl={resume.hasPhoto ? "/api/profile/photo" : null} className="!p-5 text-[12px]" />
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </aside>
      </form>
    </div>
  );
}

export default function JobFormPage() {
  return (
    <Suspense fallback={null}>
      <JobFormInner />
    </Suspense>
  );
}
