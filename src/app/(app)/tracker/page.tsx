"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown, ArrowUp, Download, Eye, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Loading, Skeleton } from "@/components/Skeleton";
import { APPLICATION_STATUSES, StatusChip } from "@/lib/status";

interface Job {
  id: string;
  company: string;
  role: string;
  status: string;
  companyEmail: string | null;
  companyPhone: string | null;
  companyAddress: string | null;
  deadline: string | null;
  hasResume: boolean;
  createdAt: string;
  reminders: string[];
}

type SortKey = "role" | "company" | "status" | "createdAt";

const COLUMNS: { key: SortKey | null; label: string; className?: string }[] = [
  { key: "role", label: "Job position" },
  { key: "company", label: "Company" },
  { key: null, label: "Email", className: "hidden lg:table-cell" },
  { key: null, label: "Phone", className: "hidden xl:table-cell" },
  { key: null, label: "Address", className: "hidden xl:table-cell" },
  { key: "status", label: "Status" },
];

const iconBtn =
  "focus-ring inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer";

export default function TrackerPage() {
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [resumeOnly, setResumeOnly] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: "createdAt", asc: false });
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/applications")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setJobs(d.applications))
      .catch(() => setLoadFailed(true));
  }, []);

  const rows = useMemo(() => {
    if (!jobs) return [];
    const q = query.trim().toLowerCase();
    const order = (s: string) => APPLICATION_STATUSES.indexOf(s as never);
    return jobs
      .filter((j) => status === "All" || j.status === status)
      .filter((j) => !resumeOnly || j.hasResume)
      .filter((j) => !q || [j.role, j.company, j.companyEmail, j.companyPhone, j.companyAddress].some((v) => v?.toLowerCase().includes(q)))
      .sort((a, b) => {
        const d =
          sort.key === "status" ? order(a.status) - order(b.status) : String(a[sort.key]).localeCompare(String(b[sort.key]));
        return sort.asc ? d : -d;
      });
  }, [jobs, query, status, resumeOnly, sort]);

  async function remove(id: string) {
    setError(null);
    const res = await fetch("/api/applications?id=" + id, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) {
      setError("That job wasn't deleted. Try again.");
      return;
    }
    setJobs((js) => js?.filter((j) => j.id !== id) ?? null);
    setConfirmId(null);
  }

  const toggleSort = (key: SortKey) => setSort((s) => ({ key, asc: s.key === key ? !s.asc : true }));
  const filtered = query || status !== "All" || resumeOnly;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Tracker</h1>
          <p className="mt-1 text-muted-foreground">Every job you&rsquo;re applying for, in one table.</p>
        </div>
        <Link href="/applications/new" className="btn-primary press">
          <Plus size={18} aria-hidden="true" /> Add job
        </Link>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <label className="relative min-w-[220px] flex-1">
          <span className="sr-only">Search jobs</span>
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            name="q"
            autoComplete="off"
            placeholder="Search position, company, email…"
            className="field-input !pl-10"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select aria-label="Filter by status" className="field-input !w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="All">All statuses</option>
          {APPLICATION_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-semibold text-foreground">
          <input type="checkbox" className="h-4 w-4 accent-[rgb(var(--primary-rgb))]" checked={resumeOnly} onChange={(e) => setResumeOnly(e.target.checked)} />
          Has tailored resume
        </label>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-warning-bg px-3 py-3 text-sm font-semibold text-warning">
          {error}
        </p>
      )}

      <div className="card-surface mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-border bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              {COLUMNS.map((c) => (
                <th
                  key={c.label}
                  scope="col"
                  className={`px-3 py-3 font-semibold ${c.className ?? ""}`}
                  aria-sort={c.key && sort.key === c.key ? (sort.asc ? "ascending" : "descending") : undefined}
                >
                  {c.key ? (
                    <button type="button" onClick={() => toggleSort(c.key!)} className="focus-ring inline-flex items-center gap-1 rounded uppercase hover:text-foreground cursor-pointer">
                      {c.label}
                      {sort.key === c.key && (sort.asc ? <ArrowUp size={12} aria-hidden="true" /> : <ArrowDown size={12} aria-hidden="true" />)}
                    </button>
                  ) : (
                    c.label
                  )}
                </th>
              ))}
              <th scope="col" className="px-3 py-3 text-right font-semibold">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {!jobs && !loadFailed &&
              [0, 1, 2, 3, 4].map((i) => (
                <tr key={i}>
                  <td colSpan={COLUMNS.length + 1} className="px-3 py-3">
                    <Skeleton className="h-6 w-full" />
                  </td>
                </tr>
              ))}
            <AnimatePresence initial={false}>
              {rows.map((j, i) => (
                <motion.tr
                  key={j.id}
                  layout="position"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 10) * 0.025 } }}
                  exit={{ opacity: 0, x: -24, transition: { duration: 0.2 } }}
                  className="transition-colors hover:bg-muted/40"
                >
                  <td className="px-3 py-3">
                    <Link href={`/applications/${j.id}`} className="focus-ring rounded font-semibold text-foreground hover:underline">
                      {j.role}
                    </Link>
                    {j.reminders[0] && <p className="mt-0.5 text-xs font-semibold text-warning">{j.reminders[0]}</p>}
                  </td>
                  <td className="px-3 py-3 text-foreground">{j.company}</td>
                  <td className="hidden max-w-[180px] truncate px-3 py-3 text-muted-foreground lg:table-cell">
                    {j.companyEmail ? (
                      <a href={`mailto:${j.companyEmail}`} className="focus-ring rounded hover:text-foreground hover:underline">
                        {j.companyEmail}
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="hidden whitespace-nowrap px-3 py-3 text-muted-foreground xl:table-cell">{j.companyPhone ?? "—"}</td>
                  <td className="hidden max-w-[180px] truncate px-3 py-3 text-muted-foreground xl:table-cell" title={j.companyAddress ?? undefined}>
                    {j.companyAddress ?? "—"}
                  </td>
                  <td className="px-3 py-3">
                    <StatusChip status={j.status} />
                  </td>
                  <td className="px-3 py-2">
                    {confirmId === j.id ? (
                      <div className="flex items-center justify-end gap-2">
                        <span className="text-xs font-semibold text-foreground">Delete?</span>
                        <button type="button" onClick={() => remove(j.id)} className="focus-ring rounded-lg bg-warning px-3 py-1.5 text-xs font-semibold text-background cursor-pointer">
                          Delete
                        </button>
                        <button type="button" onClick={() => setConfirmId(null)} className="btn-ghost !min-h-0 !px-2 !py-1.5 text-xs">
                          Keep
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-end gap-0.5">
                        <Link href={`/applications/${j.id}`} className={iconBtn} aria-label={`View ${j.role}`} title="View">
                          <Eye size={17} aria-hidden="true" />
                        </Link>
                        <Link href={`/applications/new?edit=${j.id}`} className={iconBtn} aria-label={`Edit ${j.role}`} title="Edit">
                          <Pencil size={16} aria-hidden="true" />
                        </Link>
                        {j.hasResume ? (
                          <a href={`/api/resume/pdf?applicationId=${j.id}`} className={iconBtn} aria-label={`Download resume for ${j.role}`} title="Download tailored resume">
                            <Download size={17} aria-hidden="true" />
                          </a>
                        ) : (
                          <span className={`${iconBtn} cursor-not-allowed opacity-35 hover:bg-transparent`} title="Tailor a resume to this job first" aria-hidden="true">
                            <Download size={17} />
                          </span>
                        )}
                        <button type="button" onClick={() => setConfirmId(j.id)} className={`${iconBtn} hover:!text-warning`} aria-label={`Delete ${j.role}`} title="Delete">
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>

        {jobs && rows.length === 0 && (
          <div className="px-6 py-14 text-center">
            <p className="font-semibold text-foreground">{filtered ? "No jobs match these filters." : "No jobs yet."}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {filtered ? "Clear the search or pick another status." : "Add the first job you want to apply for."}
            </p>
            {!filtered && (
              <Link href="/applications/new" className="btn-primary press mt-5">
                <Plus size={18} aria-hidden="true" /> Add job
              </Link>
            )}
          </div>
        )}
        {loadFailed && (
          <p role="alert" className="px-6 py-10 text-center font-semibold text-warning">
            Couldn&rsquo;t load your jobs. Refresh the page to try again.
          </p>
        )}
      </div>
      {jobs && rows.length > 0 && (
        <p className="mt-3 text-sm text-muted-foreground" aria-live="polite">
          Showing {rows.length} of {jobs.length} job{jobs.length === 1 ? "" : "s"}
        </p>
      )}
      {!jobs && !loadFailed && <Loading label="jobs" className="sr-only">{null}</Loading>}
    </div>
  );
}
