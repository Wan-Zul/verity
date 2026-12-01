"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpDown, Plus, Search, Bell, Trash2, Loader2 } from "lucide-react";

interface Application {
  id: string;
  company: string;
  role: string;
  status: "Saved" | "Applied" | "Assessment" | "Interview" | "Offer" | "Rejected";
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

  function load() {
    fetch("/api/applications")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Log in first."))))
      .then((d) => setApps(d.applications))
      .catch((e) => {
        setApps([]);
        setError(e instanceof Error ? e.message : "Couldn't load applications.");
      });
  }

  useEffect(load, []);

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
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 text-muted-foreground">Loading…</div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-[28px] font-bold text-foreground">Tracker</h1>
          <p className="mt-2 text-muted-foreground">
            Every application, its status, and its deadline.
          </p>
        </div>
        <Link href="/applications/new" className="btn-primary !px-5 !py-2.5 inline-flex items-center gap-2">
          <Plus size={18} aria-hidden="true" />
          Add application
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
              className="inline-flex items-center gap-2 rounded-lg border border-accent/50 bg-accent/10 px-4 py-2.5 text-foreground w-full"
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
            placeholder="Search company, role, notes…"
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

      {/* DataTable */}
      <div className="mt-4 card-surface overflow-x-auto">
        <table className="w-full text-left min-w-[820px]">
          <caption className="sr-only">Your applications</caption>
          <thead>
            <tr className="border-b border-border bg-muted/50">
              {columns.map((c) => (
                <th key={c.key} scope="col" className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort(c.key)}
                    aria-label={`Sort by ${c.label}`}
                    className="inline-flex items-center gap-1.5 font-bold text-foreground cursor-pointer hover:text-primary transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded px-1"
                  >
                    {c.label}
                    <ArrowUpDown size={14} aria-hidden="true" className={sortKey === c.key ? "text-primary" : "text-muted-foreground"} />
                  </button>
                </th>
              ))}
              <th scope="col" className="px-4 py-3 font-bold text-foreground">Notes</th>
              <th scope="col" className="px-4 py-3" aria-label="Actions"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => {
              const due = a.deadline ? daysUntil(a.deadline) : null;
              return (
                <tr key={a.id} className="border-b border-border last:border-0 hover:bg-background cursor-pointer transition-colors duration-200"
                  onClick={() => router.push(`/tailored?job=${encodeURIComponent(a.company + "|" + a.role)}`)}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") router.push(`/tailored?job=${encodeURIComponent(a.company + "|" + a.role)}`);
                  }}
                  aria-label={`${a.company} — ${a.role}. Open the tailored CV.`}
                >
                  <td className="px-4 py-3.5 font-semibold text-foreground">{a.company}</td>
                  <td className="px-4 py-3.5 text-foreground">{a.role}</td>
                  <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                    <select
                      aria-label={`Status for ${a.company}`}
                      className="field-input !py-2 !w-auto text-sm font-semibold bg-surface text-foreground touch-manipulation"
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
                        due < 0 ? "text-muted-foreground" : due <= 7 ? "text-warning" : "text-primary"
                      }`}>
                        {a.deadline} · {due < 0 ? `closed ${-due}d ago` : due === 0 ? "today" : `${due}d left`}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-foreground tabular">{a.appliedAt ?? "—"}</td>
                  <td className="px-4 py-3.5 text-sm text-muted-foreground max-w-56 truncate" title={a.notes}>
                    {a.notes || "—"}
                  </td>
                  <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => remove(a.id, a.company)}
                      aria-label={`Remove ${a.company}`}
                      className="p-2 rounded-lg text-warning hover:bg-warning-bg cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                  {apps.length === 0 ? (
                    <>
                      Nothing tracked yet.{" "}
                      <Link href="/applications/new" className="text-primary font-semibold underline underline-offset-2">
                        Add your first application
                      </Link>{" "}
                      — or tailor a CV and save it as one.
                    </>
                  ) : (
                    "Nothing matches that search."
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-muted-foreground tabular">
        {rows.length} of {apps.length} applications shown. Click a row to tailor its CV.
      </p>
    </div>
  );
}
