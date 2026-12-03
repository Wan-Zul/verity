// One colour per tracker status, shared by the dashboard, tracker and job pages.
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/server/schemas";

export { APPLICATION_STATUSES };
export type { ApplicationStatus };

export const STATUS_STYLE: Record<ApplicationStatus, { chip: string; bar: string }> = {
  Saved: { chip: "bg-slate-500/15 text-slate-700 dark:text-slate-300", bar: "bg-slate-400" },
  Applied: { chip: "bg-blue-500/15 text-blue-700 dark:text-blue-300", bar: "bg-blue-500" },
  Pending: { chip: "bg-amber-500/15 text-amber-800 dark:text-amber-300", bar: "bg-amber-500" },
  Interview: { chip: "bg-violet-500/15 text-violet-700 dark:text-violet-300", bar: "bg-violet-500" },
  Offer: { chip: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300", bar: "bg-emerald-500" },
  Hired: { chip: "bg-accent/20 text-accent-ink", bar: "bg-accent" },
  Rejected: { chip: "bg-rose-500/15 text-rose-700 dark:text-rose-300", bar: "bg-rose-500" },
};

export function StatusChip({ status }: { status: string }) {
  const s = STATUS_STYLE[status as ApplicationStatus] ?? STATUS_STYLE.Saved;
  return <span className={`chip !px-2.5 !py-0.5 !text-xs ${s.chip}`}>{status}</span>;
}
