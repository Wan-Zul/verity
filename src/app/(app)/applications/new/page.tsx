"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Link2, Loader2, Check } from "lucide-react";

type ApplicationStatus = "Saved" | "Applied" | "Assessment" | "Interview" | "Offer" | "Rejected";

const STATUS_OPTIONS: ApplicationStatus[] = [
  "Saved",
  "Applied",
  "Assessment",
  "Interview",
  "Offer",
  "Rejected",
];

interface ImportResult {
  company: string | null;
  role: string | null;
  location: string | null;
  deadline: string | null;
  requirements: string[];
}

export default function NewApplicationPage() {
  const router = useRouter();
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<ApplicationStatus>("Saved");
  const [deadline, setDeadline] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  // Right-collapsible import drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [jobUrl, setJobUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [imported, setImported] = useState(false);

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
      const data: ImportResult & { error?: string } = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Import failed.");
      if (data.company) setCompany(data.company);
      if (data.role) setRole(data.role);
      if (data.deadline && /^\d{4}-\d{2}-\d{2}/.test(data.deadline)) {
        setDeadline(data.deadline.slice(0, 10));
      }
      if (data.requirements?.length) {
        setDescription(data.requirements.map((r) => `• ${r}`).join("\n"));
      }
      setImported(true);
    } catch (e) {
      setImportError(e instanceof Error ? e.message : "Import failed.");
    } finally {
      setImporting(false);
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
    setSaved(true);
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: company.trim(),
          role: role.trim(),
          status,
          deadline: deadline || null,
          notes: notes.trim(),
          jobRawText: description.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't save the application.");
      setTimeout(() => router.push("/tracker"), 600);
    } catch (e) {
      setSaved(false);
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex gap-0">
      {/* Main form */}
      <div className="flex-1 min-w-0 max-w-2xl">
        <Link href="/tracker" className="text-sm font-semibold text-primary hover:underline underline-offset-2">
          Back to tracker
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-[28px] font-bold text-foreground mt-2">Add an application</h1>
            <p className="mt-2 text-muted-foreground">
              Fill this in manually, or import from a job link.
            </p>
          </div>
          {/* Import toggle — visible in flow on all sizes */}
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

        {saved && (
          <p role="status" className="mt-4 rounded-lg border border-primary/40 bg-primary/5 px-4 py-3 text-foreground font-semibold inline-flex items-center gap-2">
            <Check size={18} className="text-primary" aria-hidden="true" />
            Application saved. Taking you to the tracker…
          </p>
        )}

        {/* Collapsible import panel (desktop drawer / mobile inline) */}
        {drawerOpen && (
          <aside id="import-drawer" className="card-surface p-5 mt-6" aria-label="Import from job link">
            <h2 className="font-bold text-foreground inline-flex items-center gap-2">
              <Link2 size={18} aria-hidden="true" className="text-primary" />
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
              placeholder="https://careers.example.com/job/…"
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
              className="btn-secondary !px-4 !py-2.5 mt-3 inline-flex items-center justify-center gap-2"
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
              id="company"
              name="company"
              type="text"
              autoComplete="off"
              className="field-input"
              placeholder="e.g. PayNex Sdn Bhd…"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="role" className="block font-semibold text-foreground mb-2">
              Job title
            </label>
            <input
              id="role"
              name="role"
              type="text"
              autoComplete="off"
              className="field-input"
              placeholder="e.g. Backend Engineer (Graduate Programme)…"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              required
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="status" className="block font-semibold text-foreground mb-2">
                Status
              </label>
              <select
                id="status"
                name="status"
                className="field-input touch-manipulation bg-card text-foreground"
                value={status}
                onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="deadline" className="block font-semibold text-foreground mb-2">
                Deadline
              </label>
              <input
                id="deadline"
                name="deadline"
                type="date"
                className="field-input touch-manipulation"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label htmlFor="description" className="block font-semibold text-foreground mb-2">
              Job description
            </label>
            <textarea
              id="description"
              name="description"
              autoComplete="off"
              className="field-input min-h-40 text-base"
              placeholder="Paste the job description or requirements — one per line…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="notes" className="block font-semibold text-foreground mb-2">
              Notes
            </label>
            <input
              id="notes"
              name="notes"
              type="text"
              autoComplete="off"
              className="field-input"
              placeholder="e.g. Referral from Aina, apply before finals…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-warning font-semibold">
              {error}
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-4 pt-2">
            <button type="submit" className="btn-primary" disabled={saved}>
              {saved ? "Saved" : "Save application"}
            </button>
            <Link href="/tracker" className="btn-secondary text-center">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
