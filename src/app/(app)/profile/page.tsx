"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Pencil, Check, X, Plus, Upload, Trash2, Loader2, } from "lucide-react";

interface ProfileHeader {
  headline: string | null;
  summary: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  age: number | null;
}

interface Item {
  sourceId: string;
  type: "work" | "project" | "society" | "education" | "volunteer" | "gap_answer";
  title: string;
  org: string;
  period: string;
  bullets: string[];
  skills: string[];
}

const TYPE_LABELS: Record<Item["type"], string> = {
  work: "Work experience",
  project: "Projects",
  society: "Society & leadership",
  education: "Education",
  volunteer: "Volunteering",
  gap_answer: "Gap answers",
};

const TYPE_ORDER: Item["type"][] = ["work", "project", "society", "education", "volunteer"];

function initials(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export default function ProfilePage() {
  const [userName, setUserName] = useState("…");
  const [profile, setProfile] = useState<ProfileHeader | null>(null);
  const [items, setItems] = useState<Item[] | null>(null);
  const [editingHeader, setEditingHeader] = useState(false);
  const [cvText, setCvText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [welcome, setWelcome] = useState(false);

  useEffect(() => {
    setWelcome(new URLSearchParams(window.location.search).get("welcome") === "1");
  }, []);

  const [draft, setDraft] = useState<{
    headline: string;
    summary: string;
    email: string;
    phone: string;
    location: string;
    age: number | null;
  }>({
    headline: "", summary: "", email: "", phone: "", location: "", age: null,
  });

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setUserName(d.user?.name ?? "Your profile"));
    fetch("/api/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) {
          setItems([]);
          setError("Your profile didn't load. Refresh the page to try again.");
          return;
        }
        setProfile(d.profile);
        setDraft({
          headline: d.profile?.headline ?? "",
          summary: d.profile?.summary ?? "",
          email: d.profile?.email ?? "",
          phone: d.profile?.phone ?? "",
          location: d.profile?.location ?? "",
          age: d.profile?.age ?? null,
        });
        setItems(d.items ?? []);
      });
  }, []);

  // Experience interview (SPEC P1): AI follow-up questions to make vague
  // bullets specific. Answers join the profile only when the user confirms.
  const [ivOpen, setIvOpen] = useState(false);
  const [ivLoading, setIvLoading] = useState(false);
  const [ivError, setIvError] = useState<string | null>(null);
  const [ivQuestions, setIvQuestions] = useState<{ itemId: string; question: string }[]>([]);
  const [ivAnswers, setIvAnswers] = useState<Record<number, string>>({});
  const [ivConfirming, setIvConfirming] = useState(false);
  const [ivConfirmed, setIvConfirmed] = useState(0);

  async function startInterview() {
    setIvLoading(true);
    setIvError(null);
    try {
      const res = await fetch("/api/experience-interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't start the interview.");
      setIvQuestions(data.questions ?? []);
      setIvOpen(true);
    } catch (e) {
      setIvError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setIvLoading(false);
    }
  }

  async function confirmAnswers() {
    if (!items) return;
    const newItems = Object.entries(ivAnswers)
      .filter(([, ans]) => ans.trim())
      .map(([idx, ans]) => {
        const q = ivQuestions[Number(idx)];
        const item = items.find((it) => it.sourceId === q.itemId);
        return {
          type: item?.type ?? ("work" as const),
          title: item ? item.title : q.itemId,
          org: item?.org ?? "",
          period: item?.period ?? "",
          bullets: [ans.trim()],
          skills: item?.skills ?? [],
        };
      });
    if (newItems.length === 0) {
      setIvError("Answer at least one question first.");
      return;
    }
    setIvConfirming(true);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: [...(items ?? []), ...newItems] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't save.");
      setIvConfirmed(newItems.length);
      setIvAnswers({});
      setStatus(`Added ${newItems.length} new profile item(s) from your answers.`);
      const refreshed = await fetch("/api/profile").then((r) => r.json());
      setItems(refreshed.items ?? []);
    } catch (e) {
      setIvError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setIvConfirming(false);
    }
  }

  async function parseCV() {
    setParsing(true);
    setError(null);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't read that CV text.");
      setItems(data.items);
      setStatus("Review the items below, edit anything, then press Save.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setParsing(false);
    }
  }

  async function saveItems() {
    if (!items) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't save.");
      setStatus(`Saved ${data.count} items. Every tailored CV now draws on these.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  async function saveHeader() {
    setSaving(true);
    try {
      const body = {
        headline: draft.headline || null,
        summary: draft.summary || null,
        email: draft.email || null,
        phone: draft.phone || null,
        location: draft.location || null,
        age: draft.age ?? null,
      };
      const res = await fetch("/api/profile/header", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't save.");
      setProfile(data.profile);
      setEditingHeader(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  function updateItem(idx: number, patch: Partial<Item>) {
    setItems((list) => (list ?? []).map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  }

  function removeItem(idx: number) {
    setItems((list) => (list ?? []).filter((_, i) => i !== idx));
  }

  function addItem() {
    setItems((list) => [
      ...(list ?? []),
      { sourceId: "", type: "work", title: "", org: "", period: "", bullets: [""], skills: [] },
    ]);
  }

  const grouped = TYPE_ORDER.map((t) => ({
    type: t,
    entries: (items ?? []).map((it, idx) => ({ it, idx })).filter(({ it }) => it.type === t),
  })).filter((g) => g.entries.length > 0);

  if (items === null) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 text-muted-foreground" role="status">Loading your profile…</div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      {welcome && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-accent/50 bg-accent/10 p-4">
          <div className="flex-1">
            <p className="font-semibold text-foreground">Welcome to Verity. Step 1 of 3: build your profile.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Paste your current CV or add your experience by hand. Every tailored resume is written only from what you
              put here.
            </p>
          </div>
          <button type="button" onClick={() => setWelcome(false)} aria-label="Dismiss welcome message" className="btn-ghost !min-h-[36px] !px-2">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}
      <h1 className="text-2xl font-bold text-foreground">Profile</h1>
      <p className="mt-2 text-muted-foreground">
        Enter your experience once. Every tailored resume is written from these items.
      </p>

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-warning bg-warning-bg px-4 py-3 text-foreground">
          {error}
        </p>
      )}
      {status && (
        <p role="status" className="mt-4 rounded-lg border border-primary/40 bg-primary/5 px-4 py-3 text-foreground font-semibold">
          {status}
        </p>
      )}

      {/* Header card */}
      <section className="card-surface p-6 mt-6" aria-label="Profile header">
        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          <div
            className="w-16 h-16 rounded-full bg-muted text-foreground flex items-center justify-center text-xl font-bold shrink-0"
            aria-hidden="true"
          >
            {initials(userName)}
          </div>
          <div className="flex-1 min-w-0">
            {editingHeader ? (
              <div className="space-y-3">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="h-headline" className="block text-sm font-semibold text-foreground mb-1">Headline</label>
                    <input id="h-headline" name="headline" className="field-input" placeholder="e.g. Final-year CS student"
                      value={draft.headline} onChange={(e) => setDraft({ ...draft, headline: e.target.value })} />
                  </div>
                  <div>
                    <label htmlFor="h-age" className="block text-sm font-semibold text-foreground mb-1">Age</label>
                    <input id="h-age" name="age" type="number" min={16} max={99} className="field-input"
                      value={draft.age ?? ""} onChange={(e) => setDraft({ ...draft, age: e.target.value ? Number(e.target.value) : null })} />
                  </div>
                  <div>
                    <label htmlFor="h-email" className="block text-sm font-semibold text-foreground mb-1">Email</label>
                    <input id="h-email" name="email" type="email" className="field-input" placeholder="you@example.com"
                      value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} />
                  </div>
                  <div>
                    <label htmlFor="h-phone" className="block text-sm font-semibold text-foreground mb-1">Phone</label>
                    <input id="h-phone" name="phone" className="field-input" placeholder="+60 12-345 6789"
                      value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="h-location" className="block text-sm font-semibold text-foreground mb-1">Location</label>
                    <input id="h-location" name="location" className="field-input" placeholder="Kuala Lumpur, Malaysia"
                      value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="h-summary" className="block text-sm font-semibold text-foreground mb-1">Summary</label>
                    <textarea id="h-summary" name="summary" className="field-input min-h-24"
                      placeholder="Two or three sentences about your real experience"
                      value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} />
                  </div>
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={saveHeader} disabled={saving}
                    className="btn-primary !px-4 !py-2 inline-flex items-center gap-2">
                    {saving ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
                    Save changes
                  </button>
                  <button type="button" onClick={() => setEditingHeader(false)} className="btn-secondary !px-4 !py-2 inline-flex items-center gap-2">
                    <X size={16} aria-hidden="true" /> Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h2 className="text-xl font-bold text-foreground">{userName}</h2>
                {profile?.age ? <p className="text-muted-foreground mt-0.5 tabular">{profile.age} years old</p> : null}
                {profile?.headline ? <p className="text-foreground font-semibold mt-2">{profile.headline}</p> : null}
                {(profile?.location || profile?.email || profile?.phone) && (
                  <p className="text-sm text-muted-foreground mt-1 flex flex-wrap gap-x-4">
                    {[profile?.location, profile?.email, profile?.phone].filter(Boolean).map((x) => <span key={x}>{x}</span>)}
                  </p>
                )}
                <button type="button" onClick={() => setEditingHeader(true)}
                  className="btn-secondary !px-4 !py-2 mt-3 inline-flex items-center gap-2">
                  <Pencil size={16} aria-hidden="true" /> Edit profile
                </button>
              </>
            )}
          </div>
        </div>
        {!editingHeader && profile?.summary ? <p className="mt-4 text-foreground">{profile.summary}</p> : null}
      </section>

      {/* Paste CV pre-fill */}
      {items.length === 0 && (
        <section className="card-surface p-6 mt-6" aria-label="Import CV text">
          <h2 className="text-lg font-bold text-foreground">
            Start from your existing CV
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Paste your CV as plain text. Verity reads the items for you to review —
            nothing is saved until you press Save.
          </p>
          <textarea
            aria-label="CV text"
            className="field-input mt-4 min-h-48 touch-manipulation"
            placeholder="Paste your CV text here"
            value={cvText}
            onChange={(e) => setCvText(e.target.value)}
          />
          <button type="button" onClick={parseCV} disabled={parsing || !cvText.trim()}
            className="btn-primary mt-4 inline-flex items-center gap-2">
            {parsing ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Upload size={16} aria-hidden="true" />}
            {parsing ? "Reading…" : "Read my CV"}
          </button>
          <p className="mt-4 text-sm text-muted-foreground">
            No CV yet?{" "}
            <button type="button" onClick={addItem} className="focus-ring rounded font-semibold text-foreground underline decoration-accent decoration-2 underline-offset-4">
              Add your experience by hand
            </button>
          </p>
        </section>
      )}

      {/* Items */}
      {items.length > 0 && (
        <>
          {grouped.map(({ type, entries }) => (
            <section key={type} className="mt-8" aria-label={TYPE_LABELS[type]}>
              <h2 className="text-xl font-bold text-foreground">{TYPE_LABELS[type]}</h2>
              <ul className="mt-4 space-y-4">
                {entries.map(({ it, idx }) => (
                  <li key={idx} className="card-surface p-5 sm:p-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <input
                          aria-label="Title"
                          className="w-full bg-transparent font-bold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded px-1"
                          value={it.title}
                          onChange={(e) => updateItem(idx, { title: e.target.value })}
                        />
                        <input
                          aria-label={`Organisation for ${it.title || "this item"}`}
                          className="w-full bg-transparent text-foreground text-sm mt-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded px-1"
                          placeholder="Organisation"
                          value={it.org}
                          onChange={(e) => updateItem(idx, { org: e.target.value })}
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          aria-label={`Dates for ${it.title || "this item"}`}
                          className="bg-transparent text-sm text-muted-foreground w-36 text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded px-1 tabular"
                          placeholder="Jun 2025 – Aug 2025"
                          value={it.period}
                          onChange={(e) => updateItem(idx, { period: e.target.value })}
                        />
                        <button type="button" onClick={() => removeItem(idx)} aria-label={`Remove ${it.title || "this item"}`}
                          className="btn-ghost !min-h-[36px] !px-2 text-warning hover:bg-warning-bg">
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <ul className="mt-3 space-y-3">
                      {it.bullets.map((b, bi) => (
                        <li key={bi} className="border-l-[3px] border-accent pl-4">
                          <textarea
                            aria-label={`Bullet ${bi + 1} for ${it.title || "this item"}`}
                            className="w-full bg-transparent text-foreground resize-y min-h-14 hover:bg-muted/50 focus:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded px-1 transition-colors duration-200"
                            value={b}
                            onChange={(e) =>
                              updateItem(idx, { bullets: it.bullets.map((x, xi) => (xi === bi ? e.target.value : x)) })
                            }
                          />
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {it.skills.map((s) => (
                        <span key={s} className="chip chip-navy">{s}</span>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <div className="mt-8 flex flex-col sm:flex-row gap-4">
            <button type="button" onClick={addItem} className="btn-secondary inline-flex items-center gap-2">
              <Plus size={16} aria-hidden="true" /> Add an item
            </button>
            <button type="button" onClick={saveItems} disabled={saving} className="btn-primary inline-flex items-center gap-2">
              {saving ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
              {saving ? "Saving…" : "Save my profile"}
            </button>
          </div>

          <div className="mt-8 flex flex-col gap-4 rounded-xl border border-border bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold text-foreground">Next: add a job</p>
              <p className="mt-1 text-sm text-muted-foreground">Save your profile, then paste a job ad to get a tailored resume.</p>
            </div>
            <Link href="/applications/new" className="btn-primary shrink-0 !py-2.5">
              Add application
            </Link>
          </div>

          {/* Experience interview */}
          <section aria-label="Experience interview" className="card-surface p-6 mt-8">
            <h2 className="text-lg font-bold text-foreground">
              Make vague bullets specific
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Verity asks a few follow-up questions about your experience. Your
              answers are added to your profile only when you press Add.
            </p>
            {ivError && (
              <p role="alert" className="mt-3 rounded-lg border border-warning bg-warning-bg px-4 py-3 text-foreground text-sm">
                {ivError}
              </p>
            )}
            {!ivOpen ? (
              <button
                type="button"
                className="btn-secondary mt-4 inline-flex items-center gap-2"
                onClick={startInterview}
                disabled={ivLoading || (items ?? []).length === 0}
              >
                {ivLoading ? "Thinking of questions…" : "Ask me about my experience"}
              </button>
            ) : (
              <>
                <ul className="mt-4 space-y-4">
                  {ivQuestions.map((q, i) => (
                    <li key={i} className="border-l-4 border-primary pl-4">
                      <p className="text-sm text-foreground">{q.question}</p>
                      <label htmlFor={"iv-" + i} className="sr-only">Answer</label>
                      <textarea
                        id={"iv-" + i}
                        name={"iv-" + i}
                        className="field-input mt-2 min-h-20 text-base"
                        placeholder="e.g. The tool served about 4000 reconciliation records a day"
                        value={ivAnswers[i] ?? ""}
                        onChange={(e) => setIvAnswers((a) => ({ ...a, [i]: e.target.value }))}
                      />
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-col sm:flex-row gap-4">
                  <button
                    type="button"
                    className="btn-primary inline-flex items-center gap-2"
                    onClick={confirmAnswers}
                    disabled={ivConfirming}
                  >
                    {ivConfirming ? "Adding…" : ivConfirmed > 0 ? "Added" : "Add my answers to the profile"}
                  </button>
                  <button type="button" className="btn-secondary" onClick={() => setIvOpen(false)}>
                    Close
                  </button>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
