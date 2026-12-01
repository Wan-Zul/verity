"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Heading2,
  Undo2,
  Send,
  Loader2,
} from "lucide-react";
import { getApplications, getDraftCV, saveDraftCV } from "@/lib/store";
import { initialCVHtml } from "@/lib/cv-doc";

interface Turn {
  role: "user" | "ai";
  text: string;
}

const TOOLBAR = [
  { cmd: "bold", icon: Bold, label: "Bold" },
  { cmd: "italic", icon: Italic, label: "Italic" },
  { cmd: "insertUnorderedList", icon: List, label: "Bulleted list" },
  { cmd: "insertOrderedList", icon: ListOrdered, label: "Numbered list" },
  { cmd: "formatBlock", arg: "h2", icon: Heading2, label: "Heading" },
] as const;

function TailoredInner() {
  const params = useSearchParams();
  const apps = getApplications();
  const [jobId, setJobId] = useState<number | "">("");
  const [html, setHtml] = useState("");
  const [prevHtml, setPrevHtml] = useState<string | null>(null);
  const [promptText, setPromptText] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const draft = getDraftCV();
    setHtml(draft ?? initialCVHtml());
    const preselect = Number(params.get("job"));
    if (preselect && apps.some((a) => a.id === preselect)) setJobId(preselect);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (editorRef.current && html) editorRef.current.innerHTML = html;
  }, [html]);

  function onEditorInput() {
    if (editorRef.current) {
      setHtml(editorRef.current.innerHTML);
      saveDraftCV(editorRef.current.innerHTML);
    }
  }

  function exec(cmd: string, arg?: string) {
    document.execCommand(cmd, false, arg);
    editorRef.current?.focus();
    onEditorInput();
  }

  function undo() {
    if (prevHtml === null) return;
    setHtml(prevHtml);
    if (editorRef.current) editorRef.current.innerHTML = prevHtml;
    saveDraftCV(prevHtml);
    setPrevHtml(null);
  }

  async function sendPrompt() {
    if (!promptText.trim()) {
      setError("Type what you want changed first.");
      return;
    }
    const job = apps.find((a) => a.id === jobId);
    const jobContext = job ? `${job.role} at ${job.company}` : "";
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/tailor-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: promptText, html, job: jobContext }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setPrevHtml(html);
      setHtml(data.html);
      saveDraftCV(data.html);
      setTurns((t) => [
        ...t,
        { role: "user", text: promptText },
        { role: "ai", text: "Document updated." },
      ]);
      setPromptText("");
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : "The AI service is unreachable. Try again in a minute.";
      setError(msg);
      setTurns((t) => [...t, { role: "user", text: promptText }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl md:text-[28px] font-bold text-foreground">Tailored</h1>
      <p className="mt-2 text-muted-foreground max-w-xl">
        Pick a job from your tracker, then ask Verity to adjust the resume — or
        edit it yourself, like a document.
      </p>

      <div className="mt-6 grid lg:grid-cols-[380px_1fr] gap-6 items-start">
        {/* Left: AI prompt panel */}
        <section aria-label="AI prompt" className="card-surface p-5 lg:sticky lg:top-20">
          <label htmlFor="job-select" className="block font-semibold text-foreground mb-2">
            Tailor for
          </label>
          <select
            id="job-select"
            name="job"
            className="field-input touch-manipulation"
            value={jobId}
            onChange={(e) => setJobId(e.target.value ? Number(e.target.value) : "")}
          >
            <option value="">Sample job (PayNex)</option>
            {apps.map((a) => (
              <option key={a.id} value={a.id}>
                {a.company} — {a.role}
              </option>
            ))}
          </select>

          {turns.length > 0 && (
            <ul className="mt-4 space-y-2 max-h-48 overflow-y-auto" aria-live="polite">
              {turns.map((t, i) => (
                <li key={i} className="text-sm">
                  <span
                    className={`font-semibold ${
                      t.role === "user" ? "text-foreground" : "text-[#0F766E]"
                    }`}
                  >
                    {t.role === "user" ? "You: " : "Verity: "}
                  </span>
                  <span className={t.role === "user" ? "text-muted-foreground" : "text-foreground"}>
                    {t.text}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <label htmlFor="prompt" className="block font-semibold text-foreground mt-4 mb-2">
            What should change?
          </label>
          <textarea
            id="prompt"
            name="prompt"
            autoComplete="off"
            className="field-input min-h-28 text-base touch-manipulation"
            placeholder="e.g. Make the summary shorter and lead with the fintech experience…"
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !loading) {
                e.preventDefault();
                sendPrompt();
              }
            }}
          />
          {error && (
            <p role="alert" className="mt-2 text-sm text-[#C2410C] font-semibold">
              {error}
            </p>
          )}
          <button
            type="button"
            className="btn-primary w-full mt-3 inline-flex items-center justify-center gap-2"
            onClick={sendPrompt}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                Updating…
              </>
            ) : (
              <>
                <Send size={18} aria-hidden="true" />
                Update the resume
              </>
            )}
          </button>
          <p className="mt-2 text-sm text-muted-foreground">
            Verity only rewrites what your profile can prove — nothing invented.
          </p>

          {prevHtml !== null && (
            <button
              type="button"
              onClick={undo}
              className="btn-secondary w-full mt-3 inline-flex items-center justify-center gap-2"
            >
              <Undo2 size={18} aria-hidden="true" />
              Undo last change
            </button>
          )}
        </section>

        {/* Right: the master resume document */}
        <section aria-label="Master resume" className="min-w-0">
          <div className="card-surface shadow-md">
            {/* Document toolbar */}
            <div
              className="flex flex-wrap items-center gap-1 border-b border-border px-3 py-2 rounded-t-xl bg-muted/50"
              role="toolbar"
              aria-label="Formatting"
            >
              {TOOLBAR.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.cmd}
                    type="button"
                    title={t.label}
                    aria-label={t.label}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => exec(t.cmd, "arg" in t ? t.arg : undefined)}
                    className="p-2 rounded-lg text-foreground transition-colors duration-200 cursor-pointer hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Icon size={18} strokeWidth={2} aria-hidden="true" />
                  </button>
                );
              })}
              <span className="flex-1" />
              <a href="/api/export" className="text-sm font-semibold text-[#0F766E] px-3 py-2 rounded-lg hover:bg-primary/10 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                Export as PDF
              </a>
            </div>
            {/* The paper */}
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              role="textbox"
              aria-multiline="true"
              aria-label="Resume document, editable"
              onInput={onEditorInput}
              onBlur={onEditorInput}
              className="doc-editor max-w-[75ch] mx-auto p-6 sm:p-10 min-h-[70vh] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/40 rounded-b-xl"
            />
          </div>
        </section>
      </div>
    </div>
  );
}

export default function TailoredPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 text-muted-foreground">Loading…</div>
      }
    >
      <TailoredInner />
    </Suspense>
  );
}
