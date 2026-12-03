"use client";

import { useRef, useState } from "react";
import { Camera, Trash2 } from "lucide-react";

// Upload or remove the profile photo used on the resume (JPG or PNG, 2 MB).
export function PhotoPicker({
  hasPhoto,
  name,
  onChange,
}: {
  hasPhoto: boolean;
  name: string;
  onChange: (hasPhoto: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0); // cache-bust after upload

  async function upload(file: File) {
    setError(null);
    if (!/^image\/(jpeg|png)$/.test(file.type)) return setError("Use a JPG or PNG photo.");
    if (file.size > 2 * 1024 * 1024) return setError("Photo must be 2 MB or smaller.");
    setBusy(true);
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/profile/photo", { method: "PUT", body });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Photo wasn't saved. Try again.");
    setVersion((v) => v + 1);
    onChange(true);
  }

  async function remove() {
    setBusy(true);
    await fetch("/api/profile/photo", { method: "DELETE" }).catch(() => {});
    setBusy(false);
    onChange(false);
  }

  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";

  return (
    <div className="flex items-center gap-5">
      <div className="relative h-[110px] w-[90px] shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
        {hasPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element -- private same-origin image
          <img src={`/api/profile/photo?v=${version}`} alt="Your profile photo" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-2xl font-bold text-muted-foreground" aria-hidden="true">
            {initials}
          </span>
        )}
        {busy && <span className="skeleton absolute inset-0 !rounded-none opacity-80" aria-hidden="true" />}
      </div>
      <div>
        <p className="font-semibold text-foreground">Photo (optional)</p>
        <p className="text-sm text-muted-foreground">A clear head-and-shoulders photo. JPG or PNG, up to 2 MB.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className="btn-secondary !min-h-[40px] !px-4 !py-2" onClick={() => input.current?.click()} disabled={busy}>
            <Camera size={16} aria-hidden="true" />
            {hasPhoto ? "Change photo" : "Add photo"}
          </button>
          {hasPhoto && (
            <button type="button" className="btn-ghost !min-h-[40px]" onClick={remove} disabled={busy}>
              <Trash2 size={16} aria-hidden="true" />
              Remove
            </button>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png"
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
          <p role="alert" className="mt-2 text-sm font-semibold text-warning">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
