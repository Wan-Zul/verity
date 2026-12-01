"use client";

import { useState } from "react";

export default function SettingsPage() {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl md:text-[28px] font-bold text-foreground">Settings</h1>
      <p className="mt-2 text-muted-foreground">Preferences for your Verity account.</p>

      <section className="card-surface p-6 mt-6 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-bold text-foreground">Language</h2>
            <p className="text-sm text-muted-foreground mt-1">
              CV language. Bahasa Malaysia toggle is coming.
            </p>
          </div>
          <select
            aria-label="Language"
            name="language"
            className="field-input !w-auto bg-card text-foreground"
            defaultValue="en"
          >
            <option value="en">English</option>
            <option value="bm" disabled>
              Bahasa Malaysia (soon)
            </option>
          </select>
        </div>

        <div className="border-t border-border pt-6">
          <h2 className="font-bold text-foreground">Delete all my data</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Removes your profile, applications and saved CVs from this device.
          </p>
          {confirming ? (
            <div className="mt-3 flex flex-wrap gap-3">
              <button
                type="button"
                className="bg-warning text-white font-semibold rounded-lg px-6 py-3 transition-opacity duration-200 cursor-pointer hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={async () => {
                  const res = await fetch("/api/delete-my-data", { method: "POST" });
                  if (!res.ok) {
                    window.alert("Couldn't delete your data — log in and try again.");
                    return;
                  }
                  ["verity-sidebar"].forEach((k) => window.localStorage.removeItem(k));
                  window.location.href = "/";
                }}
              >
                Yes, delete everything
              </button>
              <button type="button" className="btn-secondary" onClick={() => setConfirming(false)}>
                Keep my data
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn-secondary !border-warning !text-warning mt-3"
              onClick={() => setConfirming(true)}
            >
              Delete all my data
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
