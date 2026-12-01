"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpDown, Plus, Search } from "lucide-react";
import { getApplications, STATUS_OPTIONS } from "@/lib/store";
import { Application, ApplicationStatus } from "@/lib/types";

type SortKey = "company" | "role" | "status" | "deadline" | "appliedAt";

const statusChip: Record<ApplicationStatus, string> = {
  Saved: "bg-muted text-[#334155]",
  Applied: "bg-primary/10 text-[#0F766E]",
  Assessment: "bg-primary/10 text-[#0F766E]",
  Interview: "bg-primary/20 text-[#0F766E]",
  Offer: "bg-primary text-white",
  Rejected: "bg-muted text-[#334155]",
};

function daysUntil(dateStr: string): number {
  const d = new Date(dateStr + "T23:59:59");
  return Math.ceil((d.getTime() - Date.now()) / 86_400_000);
}

export default function TrackerPage() {
  const router = useRouter();
  const [apps, setApps] = useState<Application[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | ApplicationStatus>("All");
  const [sortKey, setSortKey] = useState<SortKey>("deadline");
  const [sortAsc, setSortAsc] = useState(false);

  useEffect(() => {
    setApps(getApplications());
  }, []);

  const rows = useMemo(() => {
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

  const columns: { key: SortKey | "actions"; label: string; sortable: boolean }[] = [
    { key: "company", label: "Company", sortable: true },
    { key: "role", label: "Role", sortable: true },
    { key: "status", label: "Status", sortable: true },
    { key: "deadline", label: "Deadline", sortable: true },
    { key: "appliedAt", label: "Applied", sortable: true },
  ];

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

      {/* Search + filter */}
      <div className="mt-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            size={18}
            aria-hidden="true"
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
          />
          <label htmlFor="app-search" className="sr-only">
            Search applications
          </label>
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
          <label htmlFor="status-filter" className="sr-only">
            Filter by status
          </label>
          <select
            id="status-filter"
            name="status"
            className="field-input touch-manipulation sm:w-48 bg-card text-foreground"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "All" | ApplicationStatus)}
          >
            <option value="All">All statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* DataTable */}
      <div className="mt-4 card-surface overflow-x-auto">
        <table className="w-full text-left min-w-[720px]">
          <caption className="sr-only">Your applications</caption>
          <thead>
            <tr className="border-b border-border bg-muted/50">
              {columns.map((c) => (
                <th key={c.key} scope="col" className="px-4 py-3">
                  {c.sortable ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(c.key as SortKey)}
                      aria-label={`Sort by ${c.label}`}
                      className="inline-flex items-center gap-1.5 font-bold text-foreground cursor-pointer hover:text-[#0F766E] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded px-1"
                    >
                      {c.label}
                      <ArrowUpDown
                        size={14}
                        aria-hidden="true"
                        className={sortKey === c.key ? "text-[#0F766E]" : "text-muted-foreground"}
                      />
                    </button>
                  ) : (
                    <span className="font-bold text-foreground">{c.label}</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => {
              const due = a.deadline ? daysUntil(a.deadline) : null;
              return (
                <tr
                  key={a.id}
                  className="border-b border-border last:border-0 hover:bg-background cursor-pointer transition-colors duration-200"
                  onClick={() => router.push(`/tailored?job=${a.id}`)}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") router.push(`/tailored?job=${a.id}`);
                  }}
                  aria-label={`${a.company} — ${a.role}. Open in Tailored.`}
                >
                  <td className="px-4 py-3.5 font-semibold text-foreground">{a.company}</td>
                  <td className="px-4 py-3.5 text-foreground">{a.role}</td>
                  <td className="px-4 py-3.5">
                    <span className={`chip ${statusChip[a.status]}`}>{a.status}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    {due === null ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <span
                        className={`tabular font-semibold ${
                          due < 0
                            ? "text-muted-foreground"
                            : due <= 7
                              ? "text-[#C2410C]"
                              : "text-[#0F766E]"
                        }`}
                      >
                        {a.deadline} · {due < 0 ? `closed ${-due}d ago` : due === 0 ? "today" : `${due}d left`}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-foreground tabular">{a.appliedAt ?? "—"}</td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                  Nothing matches that search.{" "}
                  <Link
                    href="/applications/new"
                    className="text-[#0F766E] font-semibold underline underline-offset-2"
                  >
                    Add an application
                  </Link>{" "}
                  to get started.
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
