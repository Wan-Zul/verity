"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Check, FilePlus2, FileText } from "lucide-react";
import { Logo } from "@/components/Logo";
import { HeaderFields, ProfileSections } from "@/components/profile/ProfileForm";
import { PhotoPicker } from "@/components/profile/PhotoPicker";
import { ResumeUpload } from "@/components/profile/ResumeUpload";
import { AiResumeWriter } from "@/components/profile/AiResumeWriter";
import { ResumeSheet } from "@/components/resume/ResumeSheet";
import { Loading, Skeleton } from "@/components/Skeleton";
import { buildResumeDoc } from "@/lib/resume-doc";
import { ProfileDraft, draftFromParsed, emptyDraft, loadProfile, previewInputs, saveProfile, validateDraft } from "@/lib/profile-model";

const STEPS = ["About you", "Your resume", "Details", "Review"] as const;

export default function OnboardingPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [draft, setDraft] = useState<ProfileDraft>(emptyDraft());
  const [preview, setPreview] = useState<ProfileDraft | null>(null);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [photoV, setPhotoV] = useState(0); // refreshes the preview after an upload
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const me = await fetch("/api/auth/me").then((r) => r.json()).catch(() => ({ user: null }));
      if (!me.user) return router.replace("/login?next=/onboarding");
      if (me.user.onboarded) return router.replace("/dashboard");
      const loaded = await loadProfile().catch(() => null);
      if (loaded) {
        setDraft({ ...loaded.draft, email: loaded.draft.email || me.user.email });
        setHasPhoto(loaded.hasPhoto);
      }
      setReady(true);
    })();
  }, [router]);

  const doc = useMemo(() => {
    const { header, items } = previewInputs(preview ?? draft);
    return buildResumeDoc(header, items);
  }, [draft, preview]);

  function go(to: number) {
    setError(null);
    setDir(to > step ? 1 : -1);
    setStep(to);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(): Promise<boolean> {
    setSaving(true);
    setError(null);
    try {
      await saveProfile(draft);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save. Try again.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function next() {
    if (step === 0) {
      const problem = validateDraft(draft, "you");
      if (problem) return setError(problem);
    }
    if (step === 2) {
      const problem = validateDraft(draft, "details");
      if (problem) return setError(problem);
      if (!(await save())) return;
    }
    go(step + 1);
  }

  async function finish() {
    if (!(await save())) return;
    setSaving(true);
    const res = await fetch("/api/profile/complete", { method: "POST" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setSaving(false);
      return setError(data.error ?? "Couldn't finish. Try again.");
    }
    router.replace("/dashboard");
  }

  if (!ready) {
    return (
      <Loading label="onboarding" className="mx-auto max-w-3xl px-4 py-16">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="mt-4 h-4 w-2/3" />
        <Skeleton className="mt-10 h-64 w-full" />
      </Loading>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <p className="text-sm text-muted-foreground">Set up your profile</p>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-12">
        {/* Stepper: a real sequence, so numbered */}
        <ol className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Progress">
          {STEPS.map((label, i) => {
            const done = i < step;
            const current = i === step;
            return (
              <li key={label} className="relative flex items-center gap-2 pb-2" aria-current={current ? "step" : undefined}>
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold tabular transition-colors duration-200 ${
                    done ? "bg-primary text-on-primary" : current ? "border-2 border-foreground text-foreground" : "border border-border text-muted-foreground"
                  }`}
                >
                  {done ? <Check size={14} aria-hidden="true" /> : i + 1}
                </span>
                <span className={`text-sm font-semibold ${current ? "text-foreground" : "text-muted-foreground"}`}>
                  {label}
                  {done && <span className="sr-only"> (done)</span>}
                </span>
                {current && (
                  <motion.span layoutId="step-underline" className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-accent" aria-hidden="true" />
                )}
              </li>
            );
          })}
        </ol>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
          <div className="min-w-0">
            <AnimatePresence mode="wait" custom={dir} initial={false}>
              <motion.div
                key={step}
                custom={dir}
                initial={{ opacity: 0, x: dir * 24 }}
                animate={{ opacity: 1, x: 0, transition: { duration: 0.26, ease: [0.22, 1, 0.36, 1] } }}
                exit={{ opacity: 0, x: dir * -16, transition: { duration: 0.14, ease: "easeIn" } }}
              >
                {step === 0 && (
                  <section aria-labelledby="s0">
                    <h1 id="s0" className="text-2xl font-bold text-foreground">
                      Let&rsquo;s start with you
                    </h1>
                    <p className="mt-2 text-muted-foreground">This goes at the top of every resume Verity makes for you.</p>
                    <div className="card-surface mt-6 space-y-6 p-5 sm:p-6">
                      <PhotoPicker
                        hasPhoto={hasPhoto}
                        name={draft.name}
                        onChange={(h) => {
                          setHasPhoto(h);
                          setPhotoV((v) => v + 1);
                        }}
                      />
                      <HeaderFields draft={draft} onChange={setDraft} />
                    </div>
                  </section>
                )}

                {step === 1 && (
                  <section aria-labelledby="s1">
                    <h1 id="s1" className="text-2xl font-bold text-foreground">
                      Do you have a resume already?
                    </h1>
                    <p className="mt-2 text-muted-foreground">
                      Upload it and we&rsquo;ll fill in your profile from it. No resume yet? Fill in a short form and the AI
                      can write one for you.
                    </p>
                    <div className="mt-6 space-y-4">
                      <div className="card-surface p-5 sm:p-6">
                        <h2 className="flex items-center gap-2 font-semibold text-foreground">
                          <FileText size={18} aria-hidden="true" /> Upload my resume
                        </h2>
                        <div className="mt-4">
                          <ResumeUpload
                            onParsed={(parsed, degraded) => {
                              setDraft((d) => draftFromParsed(d, parsed));
                              setNotice(
                                degraded
                                  ? "The AI is busy, so we did a quick read. Check each section and fill any gaps."
                                  : "We filled in your profile from your resume. Check each section before you continue."
                              );
                              go(2);
                            }}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setNotice(null);
                          go(2);
                        }}
                        className="focus-ring card-surface flex w-full items-center gap-4 p-5 text-left transition-colors duration-150 hover:border-foreground/40 sm:p-6 cursor-pointer"
                      >
                        <FilePlus2 size={22} aria-hidden="true" className="shrink-0 text-accent-ink" />
                        <span>
                          <span className="block font-semibold text-foreground">I don&rsquo;t have one yet</span>
                          <span className="block text-sm text-muted-foreground">
                            Fill in your experience, studies and skills. You can have the AI write the resume at the end.
                          </span>
                        </span>
                      </button>
                    </div>
                  </section>
                )}

                {step === 2 && (
                  <section aria-labelledby="s2">
                    <h1 id="s2" className="text-2xl font-bold text-foreground">
                      Your experience and studies
                    </h1>
                    <p className="mt-2 text-muted-foreground">
                      Add what you have. Projects, internships, clubs and awards all count. Fill what applies and skip the rest.
                    </p>
                    {notice && (
                      <p role="status" className="mt-4 rounded-lg border border-accent/40 bg-accent/10 px-4 py-3 text-sm text-foreground">
                        {notice}
                      </p>
                    )}
                    <div className="mt-6">
                      <ProfileSections draft={draft} onChange={setDraft} />
                    </div>
                  </section>
                )}

                {step === 3 && (
                  <section aria-labelledby="s3">
                    <h1 id="s3" className="text-2xl font-bold text-foreground">
                      Your master resume
                    </h1>
                    <p className="mt-2 text-muted-foreground">
                      This is the version every job gets tailored from. Let the AI polish it, or finish as it is. You can edit
                      it any time on your Profile.
                    </p>
                    <div className="mt-6">
                      <AiResumeWriter ensureSaved={save} draft={draft} onPreview={setPreview} onAccept={setDraft} />
                    </div>
                    <div className="mt-6 lg:hidden">
                      <ResumeSheet doc={doc} photoUrl={hasPhoto ? `/api/profile/photo?v=${photoV}` : null} />
                    </div>
                  </section>
                )}
              </motion.div>
            </AnimatePresence>

            {error && (
              <p role="alert" className="mt-6 rounded-lg bg-warning-bg px-4 py-3 text-sm font-semibold text-warning">
                {error}
              </p>
            )}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
              {step > 0 ? (
                <button type="button" className="btn-ghost" onClick={() => go(step - 1)} disabled={saving}>
                  <ArrowLeft size={18} aria-hidden="true" /> Back
                </button>
              ) : (
                <span />
              )}
              {step === 1 ? null : step < 3 ? (
                <button type="button" className="btn-primary" onClick={next} disabled={saving}>
                  {saving ? "Saving…" : "Continue"}
                </button>
              ) : (
                <button type="button" className="btn-primary" onClick={finish} disabled={saving || preview !== null}>
                  {saving ? "Finishing…" : "Finish and go to my dashboard"}
                </button>
              )}
            </div>
          </div>

          {/* Live preview: the resume builds as you type */}
          <aside className="hidden lg:block" aria-label="Live resume preview">
            <div className="sticky top-6">
              <p className="mb-2 text-sm font-semibold text-muted-foreground">Live preview</p>
              <div className="max-h-[calc(100vh-6rem)] overflow-y-auto overscroll-contain rounded-md">
                <ResumeSheet doc={doc} photoUrl={hasPhoto ? `/api/profile/photo?v=${photoV}` : null} className="!p-5 text-[12px]" />
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
