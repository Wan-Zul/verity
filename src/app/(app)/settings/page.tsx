"use client";

import { useState } from "react";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function SettingsPage() {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function deleteEverything() {
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch("/api/delete-my-data", { method: "POST" });
      if (!res.ok) throw new Error();
      window.localStorage.removeItem("verity-sidebar");
      window.location.href = "/";
    } catch {
      setError("Your data wasn't deleted. Check you're still logged in, then try again.");
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-foreground">Settings</h1>
      <p className="mt-2 text-muted-foreground">Preferences for your Verity account.</p>

      <section aria-labelledby="appearance" className="card-surface mt-6 p-6">
        <h2 id="appearance" className="font-semibold text-foreground">Appearance</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Light or dark for the app. Your resume always previews on white paper.
        </p>
        <ThemeToggle withLabel className="mt-4 -ml-2 px-2" />
      </section>

      <section aria-labelledby="language" className="card-surface mt-4 flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 id="language" className="font-semibold text-foreground">Language</h2>
          <p className="mt-1 text-sm text-muted-foreground">Resume language. Bahasa Malaysia is coming.</p>
        </div>
        <select aria-label="Language" name="language" className="field-input !w-auto" defaultValue="en">
          <option value="en">English</option>
          <option value="bm" disabled>
            Bahasa Malaysia (soon)
          </option>
        </select>
      </section>

      <section aria-labelledby="danger" className="card-surface mt-4 border-warning/40 p-6">
        <h2 id="danger" className="font-semibold text-foreground">Delete all my data</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Permanently deletes your account, profile, applications and saved resumes. This can&rsquo;t be undone.
        </p>
        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-warning-bg px-4 py-3 text-sm font-semibold text-warning">
            {error}
          </p>
        )}
        {confirming ? (
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={deleting}
              className="focus-ring inline-flex min-h-[44px] items-center rounded-lg bg-warning px-6 py-3 font-semibold text-background transition-opacity duration-200 cursor-pointer hover:opacity-90 disabled:opacity-50"
              onClick={deleteEverything}
            >
              {deleting ? "Deleting…" : "Yes, delete everything"}
            </button>
            <button type="button" className="btn-secondary" onClick={() => setConfirming(false)} disabled={deleting}>
              Keep my data
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn-secondary mt-4 !border-warning !text-warning"
            onClick={() => setConfirming(true)}
          >
            Delete all my data
          </button>
        )}
      </section>
    </div>
  );
}
