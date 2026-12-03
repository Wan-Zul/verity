"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Download, Mail, MapPin, Pencil, Phone } from "lucide-react";
import { HeaderFields, ProfileSections } from "@/components/profile/ProfileForm";
import { PhotoPicker } from "@/components/profile/PhotoPicker";
import { AiResumeWriter } from "@/components/profile/AiResumeWriter";
import { ResumeSheet } from "@/components/resume/ResumeSheet";
import { Loading, Skeleton } from "@/components/Skeleton";
import { buildResumeDoc } from "@/lib/resume-doc";
import { ProfileDraft, loadProfile, previewInputs, saveProfile, validateDraft } from "@/lib/profile-model";

export default function ProfilePage() {
  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const [saved, setSaved] = useState<ProfileDraft | null>(null);
  const [preview, setPreview] = useState<ProfileDraft | null>(null);
  const [hasPhoto, setHasPhoto] = useState(false);
  const [photoV, setPhotoV] = useState(0);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  async function load() {
    setLoadError(null);
    try {
      const p = await loadProfile();
      setDraft(p.draft);
      setSaved(p.draft);
      setHasPhoto(p.hasPhoto);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Couldn't load your profile.");
    }
  }
  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const shown = preview ?? (editing ? draft : saved);
  const doc = useMemo(() => {
    if (!shown) return null;
    const { header, items } = previewInputs(shown);
    return buildResumeDoc(header, items);
  }, [shown]);

  async function save(): Promise<boolean> {
    if (!draft) return false;
    const problem = validateDraft(draft, "you") ?? validateDraft(draft, "details");
    if (problem) {
      setError(problem);
      return false;
    }
    setSaving(true);
    setError(null);
    try {
      await saveProfile(draft);
      setSaved(draft);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save. Try again.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <p role="alert" className="rounded-lg bg-warning-bg px-4 py-3 font-semibold text-warning">
          {loadError}
        </p>
        <button type="button" className="btn-secondary mt-4" onClick={load}>
          Try again
        </button>
      </div>
    );
  }

  if (!draft || !saved || !doc) {
    return (
      <Loading label="your profile" className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="flex items-center gap-5">
          <Skeleton className="h-[110px] w-[90px]" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-7 w-1/2" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
        <Skeleton className="mt-8 h-[28rem] w-full" />
      </Loading>
    );
  }

  const photoUrl = hasPhoto ? `/api/profile/photo?v=${photoV}` : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Profile</h1>
          <p className="mt-1 text-muted-foreground">Your master resume. Every job gets tailored from this.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!editing && (
            <>
              <a href="/api/resume/pdf" className="btn-secondary" download>
                <Download size={18} aria-hidden="true" />
                Download PDF
              </a>
              <button type="button" className="btn-primary" onClick={() => setEditing(true)}>
                <Pencil size={18} aria-hidden="true" />
                Edit profile
              </button>
            </>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {!editing ? (
          <motion.div
            key="view"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            className="mt-6 grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]"
          >
            <aside className="card-surface h-fit p-5">
              <div className="h-[132px] w-[108px] overflow-hidden rounded-lg border border-border bg-muted">
                {photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- private same-origin image
                  <img src={photoUrl} alt="Your profile photo" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-3xl font-bold text-muted-foreground" aria-hidden="true">
                    {saved.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("")}
                  </span>
                )}
              </div>
              <p className="mt-4 text-lg font-bold text-foreground">{saved.name}</p>
              {saved.headline && <p className="text-muted-foreground">{saved.headline}</p>}
              <dl className="mt-4 space-y-2 text-sm">
                {[
                  { Icon: Mail, label: "Email", value: saved.email },
                  { Icon: Phone, label: "Phone", value: saved.phone },
                  { Icon: MapPin, label: "Location", value: saved.location },
                ].map(({ Icon, label, value }) => (
                  <div key={label} className="flex items-start gap-2">
                    <dt>
                      <Icon size={16} aria-hidden="true" className="mt-0.5 text-muted-foreground" />
                      <span className="sr-only">{label}</span>
                    </dt>
                    <dd className={`min-w-0 break-words ${value ? "text-foreground" : "text-muted-foreground"}`}>{value || "Not added"}</dd>
                  </div>
                ))}
              </dl>
              <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4 text-sm">
                {[
                  ["Experience", saved.items.filter((i) => i.type === "work").length],
                  ["Projects", saved.items.filter((i) => i.type === "project").length],
                  ["Education", saved.items.filter((i) => i.type === "education").length],
                  ["Skills", saved.skillGroups.reduce((n, g) => n + g.items.split(",").filter((x) => x.trim()).length, 0)],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="text-xl font-bold tabular text-foreground">{v}</dd>
                  </div>
                ))}
              </dl>
            </aside>
            <ResumeSheet doc={doc} photoUrl={photoUrl} />
          </motion.div>
        ) : (
          <motion.div
            key="edit"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]"
          >
            <div className="min-w-0 space-y-4">
              <section className="card-surface space-y-6 p-5 sm:p-6" aria-label="About you">
                <PhotoPicker
                  hasPhoto={hasPhoto}
                  name={draft.name}
                  onChange={(h) => {
                    setHasPhoto(h);
                    setPhotoV((v) => v + 1);
                  }}
                />
                <HeaderFields draft={draft} onChange={setDraft} />
              </section>
              <AiResumeWriter ensureSaved={save} draft={draft} onPreview={setPreview} onAccept={setDraft} />
              <ProfileSections draft={draft} onChange={setDraft} />

              {error && (
                <p role="alert" className="rounded-lg bg-warning-bg px-4 py-3 text-sm font-semibold text-warning">
                  {error}
                </p>
              )}
              <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap justify-end gap-2 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={saving}
                  onClick={() => {
                    setDraft(saved);
                    setPreview(null);
                    setError(null);
                    setEditing(false);
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={saving || preview !== null}
                  onClick={async () => {
                    if (await save()) {
                      setEditing(false);
                      setToast("Profile saved");
                    }
                  }}
                >
                  {saving ? "Saving…" : "Save changes"}
                </button>
              </div>
            </div>
            <aside className="hidden lg:block" aria-label="Live resume preview">
              <div className="sticky top-6">
                <p className="mb-2 text-sm font-semibold text-muted-foreground">Live preview</p>
                <div className="max-h-[calc(100vh-6rem)] overflow-y-auto overscroll-contain rounded-md">
                  <ResumeSheet doc={doc} photoUrl={photoUrl} className="!p-5 text-[12px]" />
                </div>
              </div>
            </aside>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.p
            role="status"
            className="fixed bottom-6 left-1/2 z-50 rounded-lg bg-primary px-5 py-3 font-semibold text-on-primary shadow-paper"
            initial={{ opacity: 0, y: 16, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 8, x: "-50%", transition: { duration: 0.15 } }}
          >
            {toast}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
