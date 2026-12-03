"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Briefcase, CalendarClock, Handshake, MessagesSquare, Plus, Send } from "lucide-react";
import { CountUp } from "@/components/motion/CountUp";
import { Reveal, EASE_OUT } from "@/components/motion/Reveal";
import { Loading, Skeleton } from "@/components/Skeleton";
import { APPLICATION_STATUSES, STATUS_STYLE, StatusChip } from "@/lib/status";

interface Dashboard {
  name: string;
  total: number;
  counts: Record<string, number>;
  weekly: { weekStart: string; count: number }[];
  funnel: { stage: string; count: number }[];
  deadlines: { id: string; company: string; role: string; status: string; deadline: string }[];
  recent: { id: string; company: string; role: string; status: string; createdAt: string }[];
}

const shortDate = (iso: string) =>
  new Date(iso.length === 10 ? iso + "T00:00:00" : iso).toLocaleDateString("en-MY", { day: "numeric", month: "short" });

function daysLeft(day: string) {
  const d = Math.ceil((new Date(day + "T23:59:59").getTime() - Date.now()) / 86_400_000);
  return d <= 0 ? "Today" : d === 1 ? "Tomorrow" : `In ${d} days`;
}

export default function DashboardPage() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setError(true));
  }, []);

  if (error) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <p role="alert" className="rounded-lg bg-warning-bg px-4 py-3 font-semibold text-warning">
          Couldn&rsquo;t load your dashboard. Refresh the page to try again.
        </p>
      </div>
    );
  }

  if (!data) return <DashboardSkeleton />;

  const sent = data.funnel[0]?.count ?? 0;
  const stats = [
    { label: "Jobs tracked", value: data.total, Icon: Briefcase },
    { label: "Applied", value: sent, Icon: Send },
    { label: "Interviews", value: data.funnel[1]?.count ?? 0, Icon: MessagesSquare },
    { label: "Offers", value: data.funnel[2]?.count ?? 0, Icon: Handshake },
  ];
  const maxWeek = Math.max(1, ...data.weekly.map((w) => w.count));
  const maxStatus = Math.max(1, ...Object.values(data.counts));
  const grow = (i: number) =>
    reduce ? {} : { initial: { scaleY: 0 }, animate: { scaleY: 1 }, transition: { duration: 0.6, ease: EASE_OUT, delay: 0.15 + i * 0.03 } };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-muted-foreground">Dashboard</p>
          <h1 className="mt-1 text-2xl font-bold text-foreground sm:text-3xl">Hi, {data.name.split(" ")[0]}</h1>
        </div>
        <Link href="/applications/new" className="btn-primary press">
          <Plus size={18} aria-hidden="true" /> Add job
        </Link>
      </div>

      {data.total === 0 ? (
        <Reveal className="card-surface mt-8 flex flex-col items-center px-6 py-14 text-center">
          <Briefcase size={32} className="text-accent" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-bold text-foreground">No jobs tracked yet</h2>
          <p className="mt-2 max-w-md text-muted-foreground">
            Add a job you want to apply for. Paste a screenshot of the ad and Verity fills in the details and tailors your resume to it.
          </p>
          <Link href="/applications/new" className="btn-primary press mt-6">
            <Plus size={18} aria-hidden="true" /> Add your first job
          </Link>
        </Reveal>
      ) : (
        <>
          <ul className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {stats.map(({ label, value, Icon }, i) => (
              <Reveal as="li" key={label} delay={i * 0.05} className="card-surface p-5">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-sm font-semibold">{label}</span>
                  <Icon size={18} aria-hidden="true" />
                </div>
                <CountUp value={value} className="mt-3 block text-3xl font-bold tabular-nums text-foreground" />
              </Reveal>
            ))}
          </ul>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
            <Reveal className="card-surface p-6">
              <h2 className="font-semibold text-foreground">Applications per week</h2>
              <p className="mt-1 text-sm text-muted-foreground">Last 12 weeks, by the date you applied.</p>
              <div className="mt-6 flex h-44 items-end gap-1.5 sm:gap-2" role="img" aria-label={data.weekly.map((w) => `Week of ${shortDate(w.weekStart)}: ${w.count}`).join(", ")}>
                {data.weekly.map((w, i) => (
                  <div key={w.weekStart} className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
                    <span className="text-xs font-semibold tabular-nums text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                      {w.count}
                    </span>
                    <motion.div
                      {...grow(i)}
                      style={{ height: `${(w.count / maxWeek) * 100}%`, originY: 1 }}
                      className={`w-full min-h-[3px] rounded-t-md ${w.count ? "bg-primary" : "bg-muted"} transition-colors group-hover:bg-accent`}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-2 flex justify-between text-xs text-muted-foreground" aria-hidden="true">
                <span>{shortDate(data.weekly[0].weekStart)}</span>
                <span>This week</span>
              </div>
            </Reveal>

            <Reveal delay={0.06} className="card-surface p-6">
              <h2 className="font-semibold text-foreground">By status</h2>
              <ul className="mt-5 space-y-3">
                {APPLICATION_STATUSES.map((s, i) => (
                  <li key={s} className="grid grid-cols-[84px_1fr_28px] items-center gap-3 text-sm">
                    <span className="font-semibold text-foreground">{s}</span>
                    <span className="h-2.5 overflow-hidden rounded-full bg-muted">
                      <motion.span
                        className={`block h-full rounded-full ${STATUS_STYLE[s].bar}`}
                        initial={reduce ? false : { width: 0 }}
                        animate={{ width: `${((data.counts[s] ?? 0) / maxStatus) * 100}%` }}
                        transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.15 + i * 0.04 }}
                      />
                    </span>
                    <span className="text-right font-semibold tabular-nums text-foreground">{data.counts[s] ?? 0}</span>
                  </li>
                ))}
              </ul>
              <h3 className="mt-6 text-sm font-semibold text-foreground">Funnel</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {data.funnel.map((f, i) => (
                  <span key={f.stage}>
                    {i > 0 && <ArrowRight size={12} className="mx-1 inline" aria-hidden="true" />}
                    {f.stage} <strong className="text-foreground">{f.count}</strong>
                    {i > 0 && sent > 0 && ` (${Math.round((f.count / sent) * 100)}%)`}
                  </span>
                ))}
              </p>
            </Reveal>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Reveal className="card-surface p-6">
              <h2 className="flex items-center gap-2 font-semibold text-foreground">
                <CalendarClock size={18} aria-hidden="true" /> Deadlines this week
              </h2>
              {data.deadlines.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">Nothing due in the next 7 days.</p>
              ) : (
                <ul className="mt-4 divide-y divide-border">
                  {data.deadlines.map((d) => (
                    <JobRow key={d.id} {...d} right={<span className="text-sm font-semibold text-warning">{daysLeft(d.deadline)}</span>} />
                  ))}
                </ul>
              )}
            </Reveal>
            <Reveal delay={0.06} className="card-surface p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-foreground">Recently added</h2>
                <Link href="/tracker" className="focus-ring rounded text-sm font-semibold text-muted-foreground hover:text-foreground">
                  View all
                </Link>
              </div>
              <ul className="mt-4 divide-y divide-border">
                {data.recent.map((r) => (
                  <JobRow key={r.id} {...r} right={<span className="text-sm text-muted-foreground">{shortDate(r.createdAt)}</span>} />
                ))}
              </ul>
            </Reveal>
          </div>
        </>
      )}
    </div>
  );
}

function JobRow({ id, role, company, status, right }: { id: string; role: string; company: string; status: string; right: React.ReactNode }) {
  return (
    <li>
      <Link href={`/applications/${id}`} className="focus-ring -mx-2 flex items-center gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-muted">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-foreground">{role}</span>
          <span className="block truncate text-sm text-muted-foreground">{company}</span>
        </span>
        <StatusChip status={status} />
        {right}
      </Link>
    </li>
  );
}

function DashboardSkeleton() {
  return (
    <Loading label="dashboard" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-2 h-8 w-48" />
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[104px] !rounded-xl" />
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Skeleton className="h-72 !rounded-xl" />
        <Skeleton className="h-72 !rounded-xl" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-56 !rounded-xl" />
        <Skeleton className="h-56 !rounded-xl" />
      </div>
    </Loading>
  );
}
