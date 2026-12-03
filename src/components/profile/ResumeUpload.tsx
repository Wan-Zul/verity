"use client";

import { useRef, useState } from "react";
import { motion } from "motion/react";
import { FileUp } from "lucide-react";
import { Loading, Skeleton } from "@/components/Skeleton";
import type { ResumeSkillGroup } from "@/lib/resume-doc";

export interface ParsedResume {
  name: string | null;
  headline: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  summary: string | null;
  skillGroups: ResumeSkillGroup[];
  items: { type: string; title: string; org: string | null; period: string | null; bullets: string[]; skills: string[] }[];
}

// Drop or choose a PDF/DOCX resume; the server reads it and returns a draft.
export function ResumeUpload({ onParsed }: { onParsed: (d: ParsedResume, degraded: boolean) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setError(null);
    if (!/\.(pdf|docx)$/i.test(file.name)) return setError("Upload a PDF or Word (.docx) file.");
    if (file.size > 5 * 1024 * 1024) return setError("The resume must be 5 MB or smaller.");
    setBusy(file.name);
    const body = new FormData();
    body.append("file", file);
    try {
      const res = await fetch("/api/resume/parse", { method: "POST", body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Couldn't read that file.");
      onParsed(data.draft, Boolean(data.degraded));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't read that file.");
    } finally {
      setBusy(null);
    }
  }

  if (busy) {
    return (
      <Loading label="your resume" className="card-surface p-6">
        <p className="font-semibold text-foreground">Reading {busy}…</p>
        <p className="mt-1 text-sm text-muted-foreground">Filling in your profile from it. This can take up to a minute.</p>
        <div className="mt-5 space-y-3">
          <Skeleton className="h-5 w-2/5" />
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="mt-5 h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="mt-5 h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </Loading>
    );
  }

  return (
    <div>
      <motion.button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const f = e.dataTransfer.files?.[0];
          if (f) upload(f);
        }}
        animate={{ scale: over ? 1.01 : 1 }}
        className={`focus-ring flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors duration-150 cursor-pointer ${
          over ? "border-accent bg-accent/10" : "border-border bg-surface hover:border-foreground/40"
        }`}
      >
        <FileUp size={28} aria-hidden="true" className={over ? "text-accent-ink" : "text-muted-foreground"} />
        <span className="font-semibold text-foreground">{over ? "Drop it here" : "Drop your resume here, or choose a file"}</span>
        <span className="text-sm text-muted-foreground">PDF or Word (.docx), up to 5 MB</span>
      </motion.button>
      <input
        ref={input}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) upload(f);
          e.target.value = "";
        }}
      />
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-warning-bg px-4 py-3 text-sm font-semibold text-warning">
          {error}
        </p>
      )}
    </div>
  );
}
