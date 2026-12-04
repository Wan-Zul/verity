"use client";

import { useState } from "react";
import { FileCheck2 } from "lucide-react";

const before =
  "Backend intern at FinTech Solutions. Wrote the Node.js endpoints for the reconciliation tool (14 of them). Ops went from about 3 hours of manual matching to 20 minutes a day.";
const after =
  "Built 14 REST endpoints in Node.js for an internal reconciliation tool, cutting manual matching work from 3 hours to 20 minutes daily.";

// Drag to compare what the person wrote with what Verity puts on the resume.
// A native range input drives it, so keyboard and screen readers work too.
export function BeforeAfter() {
  const [pos, setPos] = useState(50);
  return (
    <div>
      {/* Phones: too narrow to compare side by side, so the two stack */}
      <div className="overflow-hidden rounded-2xl border border-border shadow-paper sm:hidden">
        <Panel label="You write in your profile" tone="muted">
          <p className="text-lg text-muted-foreground">{before}</p>
        </Panel>
        <Panel label="Verity puts on your resume" tone="paper">
          <AfterBullet />
        </Panel>
      </div>
      <div className="relative hidden overflow-hidden rounded-2xl sm:block border border-border bg-surface shadow-paper has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2">
        {/* Two columns whose widths follow the handle: text reflows instead of being cut mid-sentence */}
        <div className="flex">
          <div className="overflow-hidden" style={{ width: `${pos}%` }}>
            <Panel label="You write in your profile" tone="muted">
              <p className="text-lg text-muted-foreground">{before}</p>
            </Panel>
          </div>
          <div className="overflow-hidden" style={{ width: `${100 - pos}%` }}>
            <Panel label="Verity puts on your resume" tone="paper">
              <AfterBullet />
            </Panel>
          </div>
        </div>
        {/* Handle */}
        <div className="pointer-events-none absolute inset-y-0" style={{ left: `${pos}%` }} aria-hidden="true">
          <div className="absolute inset-y-0 -translate-x-1/2 border-l-2 border-accent" />
          <div className="absolute top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-accent text-navy shadow-paper">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M9 6l-6 6 6 6M15 6l6 6-6 6" />
            </svg>
          </div>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label="Compare your profile note with the resume bullet"
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
      <p className="mt-3 hidden text-sm text-muted-foreground sm:block">Drag the handle to compare. Same facts, nothing added.</p>
    </div>
  );
}

function Panel({ label, tone, children }: { label: string; tone: "muted" | "paper"; children: React.ReactNode }) {
  return (
    <div className={`grid h-full min-h-[260px] min-w-[240px] content-center gap-3 p-6 sm:p-10 ${tone === "muted" ? "bg-muted" : "paper bg-surface"}`}>
      <p className="text-sm font-semibold text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}

function AfterBullet() {
  return (
    <div className="border-l-[3px] border-foreground pl-4">
      <p className="text-lg font-medium text-foreground">{after}</p>
      <p className="source-line">
        <FileCheck2 size={14} aria-hidden="true" /> From: Backend Developer Intern
      </p>
    </div>
  );
}
