"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Link2, Loader2, Check, Bell, ArrowLeft, FileCheck2, ImagePlus } from "lucide-react";

// The unified application flow:
//   Step 1 — job details (form + import from link)
//   Step 2 — create: saved to Postgres as Pending (resume not sent yet)
//   Step 3 — tailor the resume for this job (honesty pipeline + export)

type Step = "details" | "created" | "tailor";

type Status = "Saved" | "Pending" | "Applied" | "Assessment" | "Interview" | "Offer" | "Rejected";

const STATUS_OPTIONS: Status[] = [
  "Saved",
  "Pending",
  "Applied",
  "Assessment",
  "Interview",
  "Offer",
  "Rejected",
];
void STATUS_OPTIONS;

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

function NewApplicationInner() {
  const router = useRouter();
  const params = useSearchParams();
  const jobIdParam = params.get("job"); // tracker "Tailor resume" -> open step 3 directly

  const [step, setStep] = useState<Step>(jobIdParam ? "tailor" : "details");
  const [appId, setAppId] = useState<string | null>(jobIdParam);
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Import drawer (step 1)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [jobUrl, setJobUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [imported, setImported] = useState(false);

  // Screenshot / pasted-text import (step 1)
  const [ocrStatus, setOcrStatus] = useState<string | null>(null);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [filling, setFilling] = useState(false);
  const [fillStatus, setFillStatus] = useState<string | null>(null);

  // Tailor step (step 3)
  const [adText, setAdText] = useState("");
  const [tailoring, setTailoring] = useState(false);
  const [tailorError, setTailorError] = useState<string | null>(null);
  const [needsProfile, setNeedsProfile] = useState(false);
  const [result, setResult] = useState<TailorResponse | null>(null);
  const [gapAnswers, setGapAnswers] = useState<Record<string, string>>({});
  const [markingApplied, setMarkingApplied] = useState(false);
  const [markedApplied, setMarkedApplied] = useState(false);

  // Step-3 tabs: resume | cover letter | interview prep
  const [tab, setTab] = useState<"resume" | "letter" | "prep">("resume");
  const [letter, setLetter] = useState<string | null>(null);
  const [letterLoading, setLetterLoading] = useState(false);
  const [letterError, setLetterError] = useState<string | null>(null);
  const [letterSaved, setLetterSaved] = useState(false);
  const [prepQuestions, setPrepQuestions] = useState<
    {
      question: string;
      freeAnswer?: string;
      answer?: { situation: string; task: string; action: string; result: string; source_ids: string[] };
    }[]
  >([]);
  const [prepLoading, setPrepLoading] = useState(false);
  const [prepError, setPrepError] = useState<string | null>(null);
  const [prepSaved, setPrepSaved] = useState(false);

  // Tracker entry: load the application for ?job=<id>
  useEffect(() => {
    if (!jobIdParam) return;
    fetch("/api/applications")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        const app = d.applications.find((a: { id: string }) => a.id === jobIdParam);
        if (!app) {
          setStep("details");
          return;
        }
        setCompany(app.company);
        setRole(app.role);
        setDeadline(app.deadline ?? "");
        setNotes(app.notes ?? "");
        setDescription(app.jobRawText ?? "");
        setAdText(app.jobRawText ?? "");
      })
      .catch(() => setStep("details"));
  }, [jobIdParam]);

  async function importFromLink() {
    if (!jobUrl.trim()) {
      setImportError("Paste the job link first.");
      return;
    }
    setImporting(true);
    setImportError(null);
    try {
      const res = await fetch("/api/import-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: jobUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Import failed.");
      applyJobFields(data);
      if (data.requirements?.length) {
        const reqText = data.requirements.map((r: string) => `• ${r}`).join("\n");
        setDescription(reqText);
        setAdText((prev) => prev || reqText);
      }
      setImported(true);
    } catch (e) {
      setImportError(e instanceof Error ? e.message : "Import failed.");
    } finally {
      setImporting(false);
    }
  }

  function applyJobFields(data: { company?: string | null; role?: string | null; deadline?: string | null }) {
    if (data.company) setCompany(data.company);
    if (data.role) setRole(data.role);
    if (data.deadline && /^\d{4}-\d{2}-\d{2}/.test(data.deadline)) {
      setDeadline(data.deadline.slice(0, 10));
    }
  }

  function appendToDescription(text: string) {
    const next = (prev: string) => (prev.trim() ? `${prev.trim()}\n\n${text}` : text);
    setDescription(next);
    setAdText(next);
  }

  // Screenshots are read on the user's device; only the recognised text is kept.
  async function readScreenshots(files: File[]) {
    const images = files.filter((f) => f.type.startsWith("image/"));
    if (images.length === 0) return;
    setOcrError(null);
    setFillStatus(null);
    setOcrStatus("Getting the text reader ready…");
    let worker: Awaited<ReturnType<typeof import("tesseract.js")["createWorker"]>> | null = null;
    try {
      const { createWorker } = await import("tesseract.js");
      worker = await createWorker("eng");
      const parts: string[] = [];
      for (let i = 0; i < images.length; i++) {
        setOcrStatus(`Reading screenshot ${i + 1} of ${images.length}…`);
        const { data } = await worker.recognize(images[i]);
        if (data.text.trim()) parts.push(data.text.trim());
      }
      if (parts.length === 0) throw new Error("no text");
      appendToDescription(parts.join("\n\n"));
      setFillStatus("Screenshot read. Check the text, then fill the form from it.");
    } catch {
      setOcrError("Couldn't read that screenshot. Try a sharper one, or paste the text instead.");
    } finally {
      await worker?.terminate();
      setOcrStatus(null);
    }
  }

  async function fillFromDescription() {
    setFilling(true);
    setOcrError(null);
    setFillStatus(null);
    try {
      const res = await fetch("/api/import-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: description }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't read the description.");
      applyJobFields(data);
      setFillStatus("Filled from the description. Check the fields and edit anything that looks off.");
    } catch (e) {
      setOcrError(e instanceof Error ? e.message : "Couldn't read the description.");
    } finally {
      setFilling(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (company.trim().length < 2) {
      setError("Enter the company name.");
      return;
    }
    if (role.trim().length < 2) {
      setError("Enter the job title.");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: company.trim(),
          role: role.trim(),
          status: "Pending",
          deadline: deadline || null,
          notes: notes.trim(),
          jobRawText: description.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't save the application.");
      setAppId(data.application.id);
      setSaved(true);
      setStep("created");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  async function runTailor(saveAnswers = false) {
    if (!appId) {
      setTailorError("Create the application first.");
      return;
    }
    const answers = Object.entries(gapAnswers)
      .filter(([req, ans]) => req && ans.trim())
      .map(([requirement, answer]) => ({ requirement, answer: answer.trim() }));
    setTailoring(true);
    setTailorError(null);
    setNeedsProfile(false);
    try {
      const res = await fetch("/api/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationId: appId,
          adText: adText.trim() || undefined,
          gapAnswers: answers,
          saveGapAnswers: saveAnswers,
        }),
      });
      const data = await res.json();
      // 422 here means the profile has nothing to tailor from: send them to build it
      if (res.status === 422 && /profile/i.test(data.error ?? "")) setNeedsProfile(true);
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setResult(data);
      if (saveAnswers) setGapAnswers({});
    } catch (e) {
      setTailorError(
        e instanceof Error ? e.message : "The AI service is unreachable. Try again in a minute."
      );
    } finally {
      setTailoring(false);
    }
  }

  async function markApplied() {
    if (!appId) return;
    setMarkingApplied(true);
    try {
      const res = await fetch("/api/applications?id=" + appId, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Applied" }),
      });
      if (!res.ok) throw new Error("Couldn't update the status.");
      setMarkedApplied(true);
    } catch (e) {
      setTailorError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setMarkingApplied(false);
    }
  }

  async function generateLetter() {
    if (!appId) return;
    setLetterLoading(true);
    setLetterError(null);
    try {
      const res = await fetch("/api/cover-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId: appId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't write the letter.");
      setLetter(data.text);
    } catch (e) {
      setLetterError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLetterLoading(false);
    }
  }

  async function saveLetter() {
    if (!appId || letter === null) return;
    setLetterLoading(true);
    try {
      const res = await fetch("/api/cover-letter", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId: appId, text: letter }),
      });
      if (!res.ok) throw new Error("Couldn't save.");
      setLetterSaved(true);
    } catch (e) {
      setLetterError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLetterLoading(false);
    }
  }

  async function generatePrep() {
    if (!appId) return;
    setPrepLoading(true);
    setPrepError(null);
    try {
      const res = await fetch("/api/interview-prep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId: appId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't prepare questions.");
      setPrepQuestions(data.questions ?? []);
    } catch (e) {
      setPrepError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setPrepLoading(false);
    }
  }

  async function savePrep() {
    if (!appId) return;
    setPrepLoading(true);
    try {
      const res = await fetch("/api/interview-prep", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId: appId, questions: prepQuestions }),
      });
      if (!res.ok) throw new Error("Couldn't save.");
      setPrepSaved(true);
    } catch (e) {
      setPrepError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setPrepLoading(false);
    }
  }

  const itemLabel = (ids: string[]) =>
    ids
      .map((id) => result?.profileItems.find((p) => p.id === id))
      .filter(Boolean)
      .map((p) => `${p!.title}${p!.org ? `, ${p!.org}` : ""}`)
      .join("; ");

  void router;

  // ------------------------------------------------------------------ steps
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <Link href="/tracker" className="focus-ring inline-flex items-center gap-1.5 rounded text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft size={16} aria-hidden="true" /> Back to tracker
      </Link>
      <h1 className="text-2xl font-bold text-foreground mt-3">
        {step === "details" ? "Add an application" : `${company || "Your application"}${role ? ` — ${role}` : ""}`}
      </h1>
      <p className="mt-2 text-muted-foreground">
        {step === "details" &&
          "Fill the job in, or import it from a link. Then Verity tailors your resume for it."}
        {step === "created" && "Application saved as Pending — the resume hasn't been sent yet."}
        {step === "tailor" && "Verity adjusts your resume for this job from your saved profile."}
      </p>

      {/* Where you are in the flow */}
      <ol aria-label="Progress" className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
        {(["Job details", "Tailor", "Review and export"] as const).map((label, i) => {
          const current = step === "details" ? 0 : step === "created" || !result ? 1 : 2;
          const state = i < current ? "done" : i === current ? "current" : "todo";
          return (
            <li key={label} className="flex items-center gap-3" aria-current={state === "current" ? "step" : undefined}>
              <span
                className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${
                  state === "done"
                    ? "bg-accent/20 text-accent-ink"
                    : state === "current"
                      ? "bg-primary text-on-primary"
                      : "border border-border text-muted-foreground"
                }`}
              >
                {state === "done" ? <Check size={14} aria-label="Done" /> : i + 1}
              </span>
              <span className={state === "todo" ? "text-muted-foreground" : "font-semibold text-foreground"}>{label}</span>
              {i < 2 && <span aria-hidden="true" className="h-px w-6 bg-border sm:w-10" />}
            </li>
          );
        })}
      </ol>

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-warning bg-warning-bg px-4 py-3 text-foreground">
          {error}
        </p>
      )}

      {/* STEP 1 — job details */}
      {step === "details" && (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3 mt-2">
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              aria-expanded={drawerOpen}
              aria-controls="import-drawer"
              className="btn-secondary !px-4 !py-2.5 inline-flex items-center gap-2 mt-2"
            >
              <Link2 size={16} aria-hidden="true" />
              {drawerOpen ? "Hide link import" : "Import from link"}
            </button>
          </div>

          {drawerOpen && (
            <aside id="import-drawer" className="card-surface p-5 mt-6" aria-label="Import from job link">
              <h2 className="font-bold text-foreground">
                Import from link
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Paste the job post URL. Verity reads the page and fills the form for you.
              </p>
              <label htmlFor="job-url" className="block text-sm font-semibold text-foreground mt-4 mb-2">
                Job link
              </label>
              <input
                id="job-url"
                name="url"
                type="url"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                className="field-input text-sm"
                placeholder="https://careers.example.com/job/"
                value={jobUrl}
                onChange={(e) => setJobUrl(e.target.value)}
              />
              {importError && (
                <p role="alert" className="mt-2 text-sm text-warning font-semibold">
                  {importError}
                </p>
              )}
              {imported && (
                <p role="status" className="mt-2 text-sm text-primary font-semibold">
                  Imported — check the fields and edit anything that looks off.
                </p>
              )}
              <button
                type="button"
                onClick={importFromLink}
                disabled={importing}
                className="btn-secondary !px-4 !py-2.5 mt-3 inline-flex items-center gap-2"
              >
                {importing ? (
                  <>
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                    Reading the page…
                  </>
                ) : (
                  "Fetch job details"
                )}
              </button>
            </aside>
          )}

          <form onSubmit={onSubmit} className="card-surface p-6 mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="company" className="block font-semibold text-foreground mb-2">
                Company
              </label>
              <input
                id="company" name="company" type="text" autoComplete="off" className="field-input"
                placeholder="e.g. PayNex Sdn Bhd" value={company}
                onChange={(e) => setCompany(e.target.value)} required
              />
            </div>
            <div>
              <label htmlFor="role" className="block font-semibold text-foreground mb-2">
                Job title
              </label>
              <input
                id="role" name="role" type="text" autoComplete="off" className="field-input"
                placeholder="e.g. Backend Engineer (Graduate Programme)" value={role}
                onChange={(e) => setRole(e.target.value)} required
              />
            </div>
            <div>
              <label htmlFor="deadline" className="block font-semibold text-foreground mb-2">
                Deadline
              </label>
              <input
                id="deadline" name="deadline" type="date" className="field-input touch-manipulation"
                value={deadline} onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="description" className="block font-semibold text-foreground">
                Job description
              </label>
              <p id="description-help" className="mt-1 mb-2 text-sm text-muted-foreground">
                Paste the text, or paste a screenshot of the ad (Ctrl+V). Screenshots are read on your device.
              </p>
              <textarea
                id="description" name="description" autoComplete="off" className="field-input min-h-40 text-base"
                aria-describedby="description-help"
                placeholder="Paste the job description, or a screenshot of the job ad"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setAdText(e.target.value);
                }}
                onPaste={(e) => {
                  const files = Array.from(e.clipboardData.files);
                  if (files.some((f) => f.type.startsWith("image/"))) {
                    e.preventDefault();
                    readScreenshots(files);
                  }
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const files = Array.from(e.dataTransfer.files);
                  if (files.length) {
                    e.preventDefault();
                    readScreenshots(files);
                  }
                }}
              />
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <label className="btn-secondary !px-4 !py-2.5 cursor-pointer focus-within:ring-2 focus-within:ring-ring">
                  <ImagePlus size={16} aria-hidden="true" />
                  Add screenshots
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    disabled={ocrStatus !== null}
                    onChange={(e) => {
                      readScreenshots(Array.from(e.target.files ?? []));
                      e.target.value = "";
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={fillFromDescription}
                  disabled={filling || ocrStatus !== null || description.trim().length === 0}
                  className="btn-secondary !px-4 !py-2.5"
                >
                  {filling ? (
                    <>
                      <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                      Reading the description…
                    </>
                  ) : (
                    "Fill the form from this description"
                  )}
                </button>
              </div>
              <div aria-live="polite">
                {ocrStatus && (
                  <p className="mt-2 inline-flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                    {ocrStatus}
                  </p>
                )}
                {fillStatus && <p className="mt-2 text-sm font-semibold text-foreground">{fillStatus}</p>}
              </div>
              {ocrError && (
                <p role="alert" className="mt-2 text-sm font-semibold text-warning">
                  {ocrError}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="notes" className="block font-semibold text-foreground mb-2">
                Notes
              </label>
              <input
                id="notes" name="notes" type="text" autoComplete="off" className="field-input"
                placeholder="e.g. Referral from Aina, apply before finals"
                value={notes} onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-4 pt-2">
              <button type="submit" className="btn-primary" disabled={saving || saved}>
                {saving ? "Saving…" : saved ? "Saved" : "Create application"}
              </button>
              <Link href="/tracker" className="btn-secondary text-center">
                Cancel
              </Link>
            </div>
          </form>
        </>
      )}

      {/* STEP 2 — created confirmation */}
      {step === "created" && (
        <section className="card-surface p-6 mt-6" aria-label="Application created">
          <p className="text-foreground font-semibold inline-flex items-center gap-2">
            <Check size={18} className="text-accent-ink" aria-hidden="true" />
            Application saved. Status: Pending (resume not sent yet).
          </p>
          <div className="mt-4 flex flex-col sm:flex-row gap-4">
            <button type="button" className="btn-primary" onClick={() => setStep("tailor")}>
              Tailor the resume for this job
            </button>
            <Link href="/tracker" className="btn-secondary text-center">
              Go to tracker
            </Link>
          </div>
        </section>
      )}

      {/* STEP 3 — tailor (resume / cover letter / interview prep) */}
      {step === "tailor" && (
        <>
        <div role="tablist" aria-label="Application tools" className="mt-6 inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1">
          {([
            ["resume", "Resume"],
            ["letter", "Cover letter"],
            ["prep", "Interview prep"],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`focus-ring min-h-[40px] rounded-md px-4 py-2 text-base font-semibold transition-colors duration-200 cursor-pointer ${
                tab === key ? "bg-surface text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className={tab === "resume" ? "mt-6 grid lg:grid-cols-[1fr_380px] gap-6 items-start" : "hidden"}>
          <section aria-label="Tailored resume">
            {tailorError && (
              <div role="alert" className="mb-4 rounded-lg border border-warning bg-warning-bg px-4 py-3 text-foreground">
                <p>{tailorError}</p>
                {needsProfile && (
                  <Link href="/profile" className="btn-primary mt-3 !py-2">
                    Build my profile first
                  </Link>
                )}
              </div>
            )}

            {!result && (
              <div className="card-surface p-6">
                <label htmlFor="ad" className="block font-semibold text-foreground mb-2">
                  Job ad (used to tailor — filled from this application)
                </label>
                <textarea
                  id="ad" name="ad" autoComplete="off" className="field-input min-h-56 touch-manipulation"
                  placeholder="Paste or edit the job ad / requirements"
                  value={adText} onChange={(e) => setAdText(e.target.value)}
                />
                <button
                  type="button" className="btn-primary mt-4" onClick={() => runTailor(false)} disabled={tailoring}
                >
                  {tailoring ? "Tailoring…" : "Tailor my resume"}
                </button>
                {tailoring && (
                  <p className="mt-3 text-sm text-muted-foreground" aria-live="polite">
                    Reading your profile against this job. This usually takes under a minute.
                  </p>
                )}
              </div>
            )}

            {result && (
              <div className="paper rounded-md border border-border bg-surface p-6 shadow-paper sm:p-8">
                <div className="border-b border-border pb-4">
                  <h2 className="text-lg font-bold text-foreground">{result.cv.headline}</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    {result.job.role ?? role} — {result.job.company ?? company}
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
                {result.cv.droppedBullets.length > 0 && (
                  <div className="mt-6 border-t border-border pt-4">
                    <h3 className="font-bold text-foreground text-sm">
                      Checked and left out ({result.cv.droppedBullets.length})
                    </h3>
                    <ul className="mt-2 space-y-2">
                      {result.cv.droppedBullets.map((b, i) => (
                        <li key={i} className="border-l-4 border-warning pl-4">
                          <p className="text-sm text-muted-foreground">{b.text}</p>
                          <p className="text-sm text-warning font-semibold">{b.reason}</p>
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
                  <form action="/api/export" method="post" target="_blank" className="contents">
                    <input
                      type="hidden" name="payload"
                      value={JSON.stringify({
                        headline: result.cv.headline,
                        summary: result.cv.summary,
                        bullets: result.cv.bullets,
                        skills: result.cv.skills,
                        jobRole: result.job.role ?? role,
                        jobCompany: result.job.company ?? company,
                      })}
                    />
                    <button type="submit" className="btn-primary !px-4 !py-2">
                      Export as PDF
                    </button>
                  </form>
                  {!markedApplied ? (
                    <button
                      type="button"
                      className="btn-secondary !px-4 !py-2 inline-flex items-center gap-2"
                      onClick={markApplied}
                      disabled={markingApplied}
                    >
                      {markingApplied ? (
                        <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                      ) : (
                        <Check size={16} aria-hidden="true" />
                      )}
                      I&rsquo;ve sent it — mark as Applied
                    </button>
                  ) : (
                    <p className="text-primary font-semibold self-center inline-flex items-center gap-2">
                      <Bell size={16} aria-hidden="true" />
                      Applied. We&rsquo;ll remind you to follow up in 7 days.
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Gap panel */}
          {result && (
            <aside aria-label="Gap panel" className="card-surface p-6 lg:sticky lg:top-20">
              <h2 className="text-lg font-bold text-foreground">Gap panel</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {result.gaps.filter((g) => g.status !== "missing").length} of {result.gaps.length} requirements covered by your profile.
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
                      {g.status === "missing" && (
                        <div className="mt-3">
                          <label htmlFor={`gap-${i}`} className="block text-sm font-semibold text-foreground">
                            Do you have this? Tell us about it.
                          </label>
                          <textarea
                            id={`gap-${i}`} name={`gap-${i}`} autoComplete="off"
                            className="field-input mt-2 min-h-20 text-base touch-manipulation"
                            placeholder="e.g. I used RabbitMQ in my internship to"
                            value={gapAnswers[g.requirement] ?? ""}
                            onChange={(e) =>
                              setGapAnswers((a) => ({ ...a, [g.requirement]: e.target.value }))
                            }
                          />
                          <p className="mt-2 text-sm text-muted-foreground">
                            Skip it and it stays listed as missing — nothing is invented.
                          </p>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              {Object.values(gapAnswers).some((a) => a?.trim()) && (
                <button
                  type="button" className="btn-primary w-full mt-4"
                  onClick={() => runTailor(true)} disabled={tailoring}
                >
                  {tailoring ? "Regenerating…" : "Save my answers & regenerate"}
                </button>
              )}
              <button
                type="button" className="btn-secondary w-full mt-3"
                onClick={() => runTailor(false)} disabled={tailoring}
              >
                {tailoring ? "Regenerating…" : "Regenerate"}
              </button>
              <p className="mt-4 text-sm text-muted-foreground">
                Drafted by {result.ai.source}
                {result.ai.fallbackUsed ? " (backup model)" : ""} in {(result.ai.latencyMs / 1000).toFixed(1)} s.
              </p>
            </aside>
          )}
        </div>

        {/* COVER LETTER TAB */}
        <div className={tab === "letter" ? "mt-6" : "hidden"}>
          <section aria-label="Cover letter" className="card-surface p-6">
            <h2 className="text-lg font-bold text-foreground">Cover letter</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Written only from your saved profile and this job&rsquo;s details —
              nothing invented.
            </p>
            {letterError && (
              <p role="alert" className="mt-3 rounded-lg border border-warning bg-warning-bg px-4 py-3 text-foreground text-sm">
                {letterError}
              </p>
            )}
            {letter === null ? (
              <button
                type="button"
                className="btn-primary mt-4 inline-flex items-center gap-2"
                onClick={generateLetter}
                disabled={letterLoading}
              >
                {letterLoading ? "Writing…" : "Write my cover letter"}
              </button>
            ) : (
              <>
                <label htmlFor="letter" className="block font-semibold text-foreground mt-4 mb-2">
                  Edit before saving
                </label>
                <textarea
                  id="letter"
                  name="letter"
                  aria-label="Cover letter text"
                  className="field-input min-h-72 text-base"
                  value={letter}
                  onChange={(e) => { setLetter(e.target.value); setLetterSaved(false); }}
                />
                <div className="mt-4 flex flex-col sm:flex-row gap-4">
                  <button
                    type="button"
                    className="btn-primary inline-flex items-center gap-2"
                    onClick={saveLetter}
                    disabled={letterLoading}
                  >
                    {letterLoading ? "Saving…" : letterSaved ? "Saved" : "Save letter"}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      if (window.confirm("Rewrite the letter? Your edits will be replaced.")) generateLetter();
                    }}
                    disabled={letterLoading}
                  >
                    Rewrite
                  </button>
                </div>
              </>
            )}
          </section>
        </div>

        {/* INTERVIEW PREP TAB */}
        <div className={tab === "prep" ? "mt-6" : "hidden"}>
          <section aria-label="Interview prep" className="card-surface p-6">
            <h2 className="text-lg font-bold text-foreground">Interview prep</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Likely questions with STAR answers drafted only from your real
              experience — edit anything before saving.
            </p>
            {prepError && (
              <p role="alert" className="mt-3 rounded-lg border border-warning bg-warning-bg px-4 py-3 text-foreground text-sm">
                {prepError}
              </p>
            )}
            {prepQuestions.length === 0 ? (
              <button
                type="button"
                className="btn-primary mt-4 inline-flex items-center gap-2"
                onClick={generatePrep}
                disabled={prepLoading}
              >
                {prepLoading ? "Preparing…" : "Prepare interview questions"}
              </button>
            ) : (
              <>
                <ul className="mt-4 space-y-4">
                  {prepQuestions.map((q, i) => (
                    <li key={i} className="border-l-4 border-primary pl-4">
                      <p className="font-semibold text-foreground">{q.question}</p>
                      {q.answer && (
                        <dl className="mt-2 grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                          <div><dt className="font-semibold text-foreground">Situation</dt><dd className="text-muted-foreground">{q.answer.situation}</dd></div>
                          <div><dt className="font-semibold text-foreground">Task</dt><dd className="text-muted-foreground">{q.answer.task}</dd></div>
                          <div><dt className="font-semibold text-foreground">Action</dt><dd className="text-muted-foreground">{q.answer.action}</dd></div>
                          <div><dt className="font-semibold text-foreground">Result</dt><dd className="text-muted-foreground">{q.answer.result}</dd></div>
                        </dl>
                      )}
                      {q.answer && q.answer.source_ids.length > 0 && (
                        <p className="mt-2 text-sm font-semibold text-primary">
                          Sources: {itemLabel(q.answer.source_ids)}
                        </p>
                      )}
                      <label htmlFor={"prep-" + i} className="block text-sm font-semibold text-foreground mt-3">
                        Your answer (edit and make it yours)
                      </label>
                      <textarea
                        id={"prep-" + i}
                        name={"prep-" + i}
                        aria-label="Your answer"
                        className="field-input mt-2 min-h-24 text-base"
                        placeholder="Write or paste your answer"
                        value={q.freeAnswer ?? ""}
                        onChange={(e) => {
                          setPrepQuestions((qs) =>
                            qs.map((x, xi) => (xi === i ? { ...x, freeAnswer: e.target.value } : x))
                          );
                          setPrepSaved(false);
                        }}
                      />
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-col sm:flex-row gap-4">
                  <button
                    type="button"
                    className="btn-primary inline-flex items-center gap-2"
                    onClick={savePrep}
                    disabled={prepLoading}
                  >
                    {prepLoading ? "Saving…" : prepSaved ? "Saved" : "Save my answers"}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      if (window.confirm("Regenerate the questions? Your edited answers will be replaced.")) generatePrep();
                    }}
                    disabled={prepLoading}
                  >
                    Regenerate
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
        </>
      )}
    </div>
  );
}

export default function NewApplicationPage() {
  return (
    <Suspense
      fallback={<div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 text-muted-foreground">Loading…</div>}
    >
      <NewApplicationInner />
    </Suspense>
  );
}
