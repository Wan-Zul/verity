"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpDown, Plus, Search, Bell, Trash2, Loader2, CheckCircle2, Circle, ChevronRight } from "lucide-react";

interface Application {
  id: string;
  company: string;
  role: string;
  status: "Saved" | "Pending" | "Applied" | "Assessment" | "Interview" | "Offer" | "Rejected";
  deadline: string | null;
  appliedAt: string | null;
  followUpAt: string | null;
  notes: string;
  cvVersionId: string | null;
  reminders: string[];
}

type SortKey = "company" | "role" | "status" | "deadline" | "appliedAt";

const STATUSES: Application["status"][] = [
  "Saved",
  "Pending",
  "Applied",
  "Assessment",
  "Interview",
  "Offer",
  "Rejected",
];

function daysUntil(dateStr: string): number {
  const d = new Date(dateStr + "T23:59:59");
  return Math.ceil((d.getTime() - Date.now()) / 86_400_000);
}

export default function TrackerPage() {
  const router = useRouter();
  const [apps, setApps] = useState<Application[] | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | Application["status"]>("All");
  const [sortKey, setSortKey] = useState<SortKey>("deadline");
  const [sortAsc, setSortAsc] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [profileReady, setProfileReady] = useState<boolean | null>(null);

  function load() {
    setLoadFailed(false);
    fetch("/api/applications")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((d) => setApps(d.applications))
      .catch(() => {
        setApps([]);
        setLoadFailed(true);
      });
  }

  useEffect(load, []);

  // Only needed for the getting-started checklist (step 1 done?)
  useEffect(() => {
    fetch("/api/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setProfileReady(Boolean(d?.items?.length)))
      .catch(() => setProfileReady(false));
  }, []);

  const open = (id: string) => router.push(`/applications/new?job=${id}`);

  async function setStatus(id: string, status: Application["status"]) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch("/api/applications?id=" + id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't save the change.");
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(id: string, company: string) {
    if (!window.confirm(`Remove "${company}" from your tracker?`)) return;
    setBusyId(id);
    try {
      const res = await fetch("/api/applications?id=" + id, { method: "DELETE" });
      if (!res.ok) throw new Error("Couldn't remove it.");
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusyId(null);
    }
  }

  const rows = useMemo(() => {
    if (!apps) return [];
    const q = query.trim().toLowerCase();
    let list = apps.filter((a) => {
      const matchesQ =
        !q ||
        a.company.toLowerCase().includes(q) ||
        a.role.toLowerCase().includes(q) ||
        a.notes.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "All" || a.status === statusFilter;
      return matchesQ && matchesStatus;
    });
    list = [...list].sort((a, b) => {
      const get = (a: Application) =>
        sortKey === "deadline" || sortKey === "appliedAt" ? (a[sortKey] ?? "9999") : a[sortKey];
      const cmp = get(a).localeCompare(get(b));
      return sortAsc ? cmp : -cmp;
    });
    return list;
  }, [apps, query, statusFilter, sortKey, sortAsc]);

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortAsc((v) => !v);
    } else {
      setSortKey(key);
      setSortAsc(key === "company" || key === "role" || key === "status");
    }
  }

  const reminders = (apps ?? []).flatMap((a) => a.reminders.map((r) => ({ company: a.company, text: r })));

  const columns: { key: SortKey; label: string }[] = [
    { key: "company", label: "Company" },
    { key: "role", label: "Role" },
    { key: "status", label: "Status" },
    { key: "deadline", label: "Deadline" },
    { key: "appliedAt", label: "Applied" },
  ];

  if (apps === null) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 text-muted-foreground" role="status">Loading your applications…</div>
    );
  }

  if (loadFailed) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="text-2xl font-bold text-foreground">Tracker</h1>
        <div role="alert" className="mt-6 card-surface p-6">
          <p className="font-semibold text-foreground">Your applications didn&rsquo;t load.</p>
          <p className="mt-1 text-muted-foreground">Check your connection, then try again.</p>
          <button type="button" onClick={load} className="btn-secondary mt-4">Try again</button>
        </div>
      </div>
    );
  }

  if (apps.length === 0) {
    const steps = [
      { done: Boolean(profileReady), title: "Build your profile", body: "Paste your CV or add your experience once.", href: "/profile", cta: "Go to profile" },
      { done: false, title: "Add your first job", body: "Paste the job ad or a link. Verity tailors your resume to it.", href: "/applications/new", cta: "Add application" },
      { done: false, title: "Export and track", body: "Save the resume as a PDF, apply, and follow up from here.", href: null, cta: null },
    ];
    const next = steps.findIndex((st) => !st.done);
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 md:py-12">
        <h1 className="text-2xl font-bold text-foreground">Let&rsquo;s get your first application out</h1>
        <p className="mt-2 text-muted-foreground">Three steps. Your tracker fills up as you go.</p>
        <ol className="mt-8 space-y-3" aria-label="Getting started">
          {steps.map((st, i) => (
            <li
              key={st.title}
              className={`card-surface flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between ${
                i === next ? "ring-2 ring-accent/60" : ""
              }`}
            >
              <div className="flex items-start gap-3">
                {st.done ? (
                  <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-accent-ink" aria-label="Done" />
                ) : (
                  <Circle size={22} className="mt-0.5 shrink-0 text-muted-foreground" aria-label="To do" />
                )}
                <div>
                  <p className={`font-semibold ${st.done ? "text-muted-foreground line-through" : "text-foreground"}`}>
                    {i + 1}. {st.title}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">{st.body}</p>
                </div>
              </div>
              {st.href && !st.done && (
                <Link href={st.href} className={`${i === next ? "btn-primary" : "btn-secondary"} shrink-0 !py-2`}>
                  {st.cta}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tracker</h1>
          <p className="mt-2 text-muted-foreground">
            Every application, its status, and its deadline.
          </p>
        </div>
        <Link href="/applications/new" className="btn-primary !px-5 !py-2.5">
          <Plus size={18} aria-hidden="true" />
          New application
        </Link>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-warning bg-warning-bg px-4 py-3 text-foreground">
          {error}
        </p>
      )}

      {/* Reminders: deadlines within 7 days + follow-ups due (SPEC Flow C) */}
      {reminders.length > 0 && (
        <section aria-label="Reminders" className="mt-4 space-y-2">
          {reminders.slice(0, 5).map((r, i) => (
            <p
              key={i}
              className="flex w-full items-center gap-2 rounded-lg border border-accent/50 bg-accent/10 px-4 py-2.5 text-foreground"
            >
              <Bell size={16} aria-hidden="true" className="text-accent-ink shrink-0" />
              <span className="font-semibold">{r.company}:</span> {r.text}
            </p>
          ))}
        </section>
      )}

      {/* Search + filter */}
      <div className="mt-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            size={18}
            aria-hidden="true"
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
          />
          <label htmlFor="app-search" className="sr-only">Search applications</label>
          <input
            id="app-search"
            name="search"
            type="search"
            autoComplete="off"
            className="field-input !pl-10 touch-manipulation"
            placeholder="Search company, role, notes"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="status-filter" className="sr-only">Filter by status</label>
          <select
            id="status-filter"
            name="status"
            className="field-input touch-manipulation sm:w-48 bg-surface text-foreground"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "All" | Application["status"])}
          >
            <option value="All">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Mobile: stacked cards */}
      <ul className="mt-4 space-y-3 md:hidden" aria-label="Your applications">
        {rows.map((a) => {
          const due = a.deadline ? daysUntil(a.deadline) : null;
          return (
            <li key={a.id} className="card-surface p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">{a.company}</p>
                  <p className="truncate text-sm text-muted-foreground">{a.role}</p>
                </div>
                <button
                  type="button"
                  onClick={() => remove(a.id, a.company)}
                  aria-label={`Remove ${a.company}`}
                  className="btn-ghost !px-2 text-warning hover:bg-warning-bg"
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <select
                  aria-label={`Status for ${a.company}`}
                  className="field-input !w-auto !py-2 text-sm font-semibold"
                  value={a.status}
                  disabled={busyId === a.id}
                  onChange={(e) => setStatus(a.id, e.target.value as Application["status"])}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                {due !== null && (
                  <span className={`tabular text-sm font-semibold ${due < 0 ? "text-muted-foreground" : due <= 7 ? "text-warning" : "text-foreground"}`}>
                    {due < 0 ? `Closed ${-due}d ago` : due === 0 ? "Due today" : `${due}d left`}
                  </span>
                )}
              </div>
              <button type="button" onClick={() => open(a.id)} className="btn-secondary mt-4 w-full !py-2">
                Open <ChevronRight size={16} aria-hidden="true" />
              </button>
            </li>
          );
        })}
        {rows.length === 0 && <li className="py-8 text-center text-muted-foreground">Nothing matches that search.</li>}
      </ul>

      {/* Desktop: DataTable */}
      <div className="mt-4 card-surface hidden overflow-x-auto md:block">
        <table className="w-full min-w-[820px] text-left">
          <caption className="sr-only">Your applications</caption>
          <thead>
            <tr className="border-b border-border bg-muted/50">
              {columns.map((c) => (
                <th key={c.key} scope="col" className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort(c.key)}
                    aria-label={`Sort by ${c.label}`}
                    className="focus-ring inline-flex items-center gap-1.5 rounded px-1 font-semibold text-foreground cursor-pointer transition-colors duration-200 hover:text-muted-foreground"
                  >
                    {c.label}
                    <ArrowUpDown size={14} aria-hidden="true" className={sortKey === c.key ? "text-accent-ink" : "text-muted-foreground"} />
                  </button>
                </th>
              ))}
              <th scope="col" className="px-4 py-3 font-semibold text-foreground">Notes</th>
              <th scope="col" className="px-4 py-3" aria-label="Actions"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => {
              const due = a.deadline ? daysUntil(a.deadline) : null;
              return (
                <tr key={a.id} className="border-b border-border last:border-0 hover:bg-muted/60 cursor-pointer transition-colors duration-200"
                  onClick={() => open(a.id)}
                >
                  <td className="px-4 py-3.5 font-semibold text-foreground">{a.company}</td>
                  <td className="px-4 py-3.5 text-foreground">{a.role}</td>
                  <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                    <select
                      aria-label={`Status for ${a.company}`}
                      className="field-input !py-2 !w-auto text-sm font-semibold touch-manipulation"
                      value={a.status}
                      disabled={busyId === a.id}
                      onChange={(e) => setStatus(a.id, e.target.value as Application["status"])}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    {busyId === a.id && (
                      <Loader2 size={14} className="animate-spin inline ml-2 text-muted-foreground" aria-label="Saving" />
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    {due === null ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <span className={`tabular font-semibold ${
                        due < 0 ? "text-muted-foreground" : due <= 7 ? "text-warning" : "text-foreground"
                      }`}>
                        {a.deadline}, {due < 0 ? `closed ${-due}d ago` : due === 0 ? "today" : `${due}d left`}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-foreground tabular">{a.appliedAt ?? "—"}</td>
                  <td className="px-4 py-3.5 text-sm text-muted-foreground max-w-56 truncate" title={a.notes}>
                    {a.notes || "—"}
                  </td>
                  <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => open(a.id)}
                        aria-label={`Open ${a.company}, ${a.role}`}
                        className="btn-ghost !min-h-[36px] !px-3 text-sm"
                      >
                        Open <ChevronRight size={16} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(a.id, a.company)}
                        aria-label={`Remove ${a.company}`}
                        className="btn-ghost !min-h-[36px] !px-2 text-warning hover:bg-warning-bg"
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  Nothing matches that search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-muted-foreground tabular">
        {rows.length} of {apps.length} applications shown. Open an application to tailor its resume.
      </p>
    </div>
  );
}
