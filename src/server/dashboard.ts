// Dashboard numbers from the user's applications. Pure, so it is unit-tested.
import { APPLICATION_STATUSES, ApplicationStatus } from "./schemas";

export interface DashApp {
  id: string;
  company: string;
  role: string;
  status: string;
  deadline: Date | null;
  appliedAt: Date | null;
  createdAt: Date;
}

const DAY = 86_400_000;

/** Monday 00:00 UTC of the week holding `d`. */
export function weekStart(d: Date): Date {
  const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const dow = (new Date(t).getUTCDay() + 6) % 7; // Monday = 0
  return new Date(t - dow * DAY);
}

// How far each status got: the funnel counts a job at every stage it passed.
const REACHED: Record<ApplicationStatus, number> = {
  Saved: 0,
  Applied: 1,
  Pending: 1,
  Rejected: 1,
  Interview: 2,
  Offer: 3,
  Hired: 4,
};

export function buildDashboard(apps: DashApp[], now = new Date(), weeks = 12) {
  const counts = Object.fromEntries(APPLICATION_STATUSES.map((s) => [s, 0])) as Record<ApplicationStatus, number>;
  for (const a of apps) if (a.status in counts) counts[a.status as ApplicationStatus]++;

  const first = weekStart(new Date(now.getTime() - (weeks - 1) * 7 * DAY)).getTime();
  const weekly = Array.from({ length: weeks }, (_, i) => ({
    weekStart: new Date(first + i * 7 * DAY).toISOString().slice(0, 10),
    count: 0,
  }));
  for (const a of apps) {
    const when = a.appliedAt ?? (a.status === "Saved" ? null : a.createdAt);
    if (!when) continue;
    const idx = Math.floor((weekStart(when).getTime() - first) / (7 * DAY));
    if (idx >= 0 && idx < weeks) weekly[idx].count++;
  }

  // A rejected job counts as applied only (it didn't reach a later stage that we know of).
  const reached = (min: number) =>
    apps.filter((a) => (REACHED[a.status as ApplicationStatus] ?? 0) >= min).length;
  const funnel = [
    { stage: "Applied", count: reached(1) },
    { stage: "Interview", count: reached(2) },
    { stage: "Offer", count: reached(3) },
    { stage: "Hired", count: reached(4) },
  ];

  const open = new Set(["Saved", "Applied", "Pending", "Interview", "Offer"]);
  const deadlines = apps
    .filter((a) => a.deadline && open.has(a.status))
    .filter((a) => a.deadline!.getTime() >= now.getTime() - DAY && a.deadline!.getTime() <= now.getTime() + 7 * DAY)
    .sort((a, b) => a.deadline!.getTime() - b.deadline!.getTime())
    .map((a) => ({ id: a.id, company: a.company, role: a.role, status: a.status, deadline: a.deadline!.toISOString().slice(0, 10) }));

  const recent = [...apps]
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 5)
    .map((a) => ({ id: a.id, company: a.company, role: a.role, status: a.status, createdAt: a.createdAt.toISOString() }));

  return { total: apps.length, counts, weekly, funnel, deadlines, recent };
}
