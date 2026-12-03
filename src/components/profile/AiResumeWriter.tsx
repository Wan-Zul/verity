"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Sparkles } from "lucide-react";
import { Loading, Skeleton } from "@/components/Skeleton";
import { ProfileDraft } from "@/lib/profile-model";

interface Polished {
  headline: string;
  summary: string;
  items: { sourceId: string; bullets: string[] }[];
  droppedCount: number;
}

/** Apply the AI's version to the draft. Saved items are E1..En in draft order. */
export function applyPolished(d: ProfileDraft, p: Polished): ProfileDraft {
  const saved = d.items.filter((i) => i.title.trim());
  const bySource = new Map(p.items.map((x) => [x.sourceId, x.bullets]));
  const next = new Map(saved.map((item, idx) => [item.key, bySource.get(`E${idx + 1}`)]));
  return {
    ...d,
    headline: p.headline || d.headline,
    summary: p.summary || d.summary,
    items: d.items.map((i) => {
      const b = next.get(i.key);
      return b && b.length ? { ...i, details: b.join("\n") } : i;
    }),
  };
}

// "Let AI write my resume": the profile must be saved first (the server
// writes from saved items). The user sees the result and chooses to keep it.
export function AiResumeWriter({
  ensureSaved,
  draft,
  onAccept,
  onPreview,
}: {
  ensureSaved: () => Promise<boolean>;
  draft: ProfileDraft;
  onAccept: (d: ProfileDraft) => void;
  onPreview: (d: ProfileDraft | null) => void;
}) {
  const [state, setState] = useState<"idle" | "writing" | "review">("idle");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ draft: ProfileDraft; dropped: number } | null>(null);

  async function write() {
    setError(null);
    if (!(await ensureSaved())) return;
    setState("writing");
    try {
      const res = await fetch("/api/resume/generate", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "The AI couldn't write it this time.");
      const next = applyPolished(draft, data.draft);
      setResult({ draft: next, dropped: data.draft.droppedCount ?? 0 });
      onPreview(next);
      setState("review");
    } catch (e) {
      setError(e instanceof Error ? e.message : "The AI couldn't write it this time.");
      setState("idle");
    }
  }

  function close(accept: boolean) {
    if (accept && result) onAccept(result.draft);
    onPreview(null);
    setResult(null);
    setState("idle");
  }

  return (
    <div className="card-surface overflow-hidden p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <Sparkles size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-accent-ink" />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-foreground">Let AI write my resume</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Writes your summary and sharpens each point into recruiter-friendly lines, using only what you entered. Nothing
            changes until you choose to keep it.
          </p>
        </div>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        {state === "idle" && (
          <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4">
            <button type="button" className="btn-primary" onClick={write}>
              <Sparkles size={18} aria-hidden="true" />
              Write it for me
            </button>
            {error && (
              <p role="alert" className="mt-3 text-sm font-semibold text-warning">
                {error}
              </p>
            )}
          </motion.div>
        )}
        {state === "writing" && (
          <motion.div key="writing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4">
            <Loading label="your AI-written resume" className="space-y-2">
              <p className="text-sm font-semibold text-foreground">Writing from your profile… usually under a minute.</p>
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-11/12" />
              <Skeleton className="h-4 w-4/5" />
            </Loading>
          </motion.div>
        )}
        {state === "review" && result && (
          <motion.div key="review" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4">
            <p className="text-sm text-foreground" role="status">
              The preview now shows the AI version.
              {result.dropped > 0 &&
                ` ${result.dropped} line${result.dropped > 1 ? "s" : ""} mentioned things not in your profile, so your own wording was kept there.`}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn-primary" onClick={() => close(true)}>
                Use this version
              </button>
              <button type="button" className="btn-secondary" onClick={() => close(false)}>
                Keep mine
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
