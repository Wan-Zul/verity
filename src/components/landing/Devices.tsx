import type { ReactNode } from "react";
import { FileCheck2, Search } from "lucide-react";
import { StatusChip } from "@/lib/status";
import { ResumeSheet } from "@/components/resume/ResumeSheet";
import type { ResumeDoc } from "@/lib/resume-doc";

// Decorative device frames and the sample screens shown inside them on the
// landing page. Static JSX with sample data: sharp at any size, no API calls.

// A landscape tablet: even bezel, camera dot on the long edge.
export function Tablet({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`relative rounded-[1.75rem] bg-navy p-[2.2%] shadow-[0_30px_60px_-20px_rgb(var(--shadow-rgb)/0.45)] ring-1 ring-white/10 ${className}`}
      aria-hidden="true"
    >
      <div className="absolute left-[1%] top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-white/25" />
      <div className="aspect-[4/3] overflow-hidden rounded-[1.1rem] bg-background">{children}</div>
    </div>
  );
}

export function Phone({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`relative rounded-[2.2rem] border-[6px] border-navy bg-navy shadow-[0_30px_60px_-15px_rgb(var(--shadow-rgb)/0.5)] ${className}`}
      aria-hidden="true"
    >
      <div className="absolute left-1/2 top-1.5 z-10 h-4 w-[34%] -translate-x-1/2 rounded-full bg-navy" />
      <div className="aspect-[9/19.5] overflow-hidden rounded-[1.7rem] bg-surface">{children}</div>
    </div>
  );
}

const trackerRows = [
  { role: "Backend Engineer (Graduate)", company: "PayNex Sdn Bhd", status: "Interview" },
  { role: "Software Engineer Intern", company: "Grabbit Malaysia", status: "Applied" },
  { role: "Junior Data Analyst", company: "Maybank Digital", status: "Offer" },
  { role: "Cloud Support Associate", company: "AWS Kuala Lumpur", status: "Pending" },
  { role: "QA Automation Trainee", company: "Petronas Digital", status: "Saved" },
  { role: "Frontend Developer", company: "Carsome", status: "Rejected" },
];

// The job tracker as a person sees it after a few weeks of applying.
export function MockTracker({ highlight }: { highlight?: number }) {
  return (
    <div className="flex h-full text-[10px] leading-tight text-foreground">
      <aside className="hidden w-[18%] shrink-0 border-r border-border bg-surface p-2.5 sm:block">
        <div className="mb-3 h-2.5 w-12 rounded bg-foreground/80" />
        {["Dashboard", "Tracker", "Profile", "Settings"].map((l, i) => (
          <div key={l} className={`mb-1 rounded px-1.5 py-1 ${i === 1 ? "bg-muted font-semibold" : "text-muted-foreground"}`}>
            {l}
          </div>
        ))}
      </aside>
      <div className="min-w-0 flex-1 p-3">
        <div className="flex items-center justify-between">
          <p className="text-[13px] font-bold">Job tracker</p>
          <span className="rounded bg-primary px-2 py-1 font-semibold text-on-primary">Add job</span>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {[
            ["Applied", "12"],
            ["Interview", "3"],
            ["Offer", "1"],
            ["Reply rate", "33%"],
          ].map(([k, v]) => (
            <div key={k} className="rounded border border-border bg-surface px-2 py-1.5">
              <p className="text-muted-foreground">{k}</p>
              <p className="tabular text-[13px] font-bold">{v}</p>
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-1 rounded border border-border bg-surface px-2 py-1 text-muted-foreground">
          <Search size={9} /> Search jobs
        </div>
        <div className="mt-1.5 overflow-hidden rounded border border-border bg-surface">
          {trackerRows.map((r, i) => (
            <div
              key={r.role}
              className={`flex items-center justify-between gap-2 border-b border-border px-2 py-1.5 last:border-0 ${
                i === highlight ? "bg-accent/10" : ""
              }`}
            >
              <div className="min-w-0">
                <p className="truncate font-semibold">{r.role}</p>
                <p className="truncate text-muted-foreground">{r.company}</p>
              </div>
              <span className="origin-right scale-[0.8]">
                <StatusChip status={r.status} />
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export const sampleResume: ResumeDoc = {
  name: "Nurul Iman binti Ahmad",
  headline: "Backend Engineer (Graduate Programme)",
  contact: ["Kuala Lumpur", "nurul.iman@email.com"],
  summary:
    "Computer Science graduate who builds and tests backend services. Shipped production endpoints during a fintech internship.",
  skillGroups: [
    { category: "Languages", items: ["Node.js", "Python", "Java", "SQL"] },
    { category: "Tools", items: ["PostgreSQL", "Docker", "pytest", "Git"] },
  ],
  sections: [
    {
      kind: "entries",
      title: "Experience",
      entries: [
        {
          title: "Backend Developer Intern",
          subtitle: "FinTech Solutions",
          period: "2025",
          bullets: [
            "Built 14 REST endpoints in Node.js for a reconciliation tool, cutting manual matching from 3 hours to 20 minutes daily",
            "Wrote 96 integration tests with pytest, raising pipeline pass rate from 78% to 99%",
          ],
        },
        {
          title: "Peer Tutor",
          subtitle: "UM Programming Club",
          period: "2023 – 2024",
          bullets: ["Tutored 30+ students weekly in Java; 87% of regulars passed with credit"],
        },
      ],
    },
  ],
};

// The tailored resume, rendered at real size then scaled to fit a phone screen.
export function MockResume() {
  return (
    <div className="h-full overflow-hidden bg-surface pt-6">
      <div className="w-[400px] origin-top-left scale-[0.38]">
        <ResumeSheet doc={sampleResume} className="!rounded-none !border-0 !shadow-none" />
      </div>
    </div>
  );
}

// A single tailored bullet with its source, the product's core proof.
export function SourcedBullet({ text, source }: { text: string; source: string }) {
  return (
    <div className="border-l-[3px] border-foreground pl-3">
      <p className="text-foreground">{text}</p>
      <p className="source-line">
        <FileCheck2 size={14} aria-hidden="true" /> From: {source}
      </p>
    </div>
  );
}
