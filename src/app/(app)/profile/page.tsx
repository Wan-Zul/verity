"use client";

import { useEffect, useState } from "react";
import { Pencil, Check, X } from "lucide-react";
import { getProfile, saveProfile } from "@/lib/store";
import { Profile } from "@/lib/types";

const typeLabels: Record<string, string> = {
  work: "Work experience",
  project: "Projects",
  society: "Society & leadership",
  education: "Education",
  volunteer: "Volunteering",
  gap_answer: "Gap answers",
};

const groups = ["work", "project", "society", "education"] as const;

function initials(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [age, setAge] = useState(22);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");

  useEffect(() => {
    const p = getProfile();
    setProfile(p);
    setName(p.name);
    const storedAge = window.localStorage.getItem("verity-age");
    if (storedAge) setAge(Number(storedAge));
  }, []);

  if (!profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 text-muted-foreground">Loading…</div>
    );
  }

  function saveHeader() {
    if (!profile) return;
    const next = { ...profile, name };
    setProfile(next);
    saveProfile(next);
    window.localStorage.setItem("verity-age", String(age));
    setEditing(false);
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl md:text-[28px] font-bold text-foreground">Profile</h1>
      <p className="mt-2 text-muted-foreground">
        Enter your experience once. Every tailored CV is written from these items.
      </p>

      {/* Header: picture, name, age, contact */}
      <section className="card-surface p-6 mt-6" aria-label="Profile header">
        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          <div
            className="w-20 h-20 rounded-full bg-primary/15 text-[#0F766E] flex items-center justify-center text-2xl font-bold shrink-0 border-2 border-primary/30"
            aria-hidden="true"
          >
            {initials(profile.name)}
          </div>
          <div className="flex-1 min-w-0">
            {editing ? (
              <div className="space-y-3">
                <div>
                  <label htmlFor="p-name" className="block text-sm font-semibold text-foreground mb-1">
                    Name
                  </label>
                  <input
                    id="p-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    className="field-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="p-age" className="block text-sm font-semibold text-foreground mb-1">
                    Age
                  </label>
                  <input
                    id="p-age"
                    name="age"
                    type="number"
                    inputMode="numeric"
                    min={16}
                    max={99}
                    className="field-input max-w-32"
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={saveHeader}
                    className="btn-primary !px-4 !py-2 inline-flex items-center gap-2"
                  >
                    <Check size={16} aria-hidden="true" />
                    Save changes
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="btn-secondary !px-4 !py-2 inline-flex items-center gap-2"
                  >
                    <X size={16} aria-hidden="true" />
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h2 className="text-xl font-bold text-foreground">{profile.name}</h2>
                <p className="text-muted-foreground mt-0.5 tabular">{age} years old</p>
                <p className="text-foreground font-semibold mt-2">{profile.headline}</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {profile.location} · {profile.email} · {profile.phone}
                </p>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="btn-secondary !px-4 !py-2 mt-3 inline-flex items-center gap-2"
                >
                  <Pencil size={16} aria-hidden="true" />
                  Edit profile
                </button>
              </>
            )}
          </div>
        </div>
        {!editing && <p className="mt-4 text-foreground">{profile.summary}</p>}
      </section>

      {groups.map((g) => {
        const items = profile.experience.filter((i) => i.type === g);
        if (!items.length) return null;
        return (
          <section key={g} className="mt-8" aria-label={typeLabels[g]}>
            <h2 className="text-xl font-bold text-foreground">{typeLabels[g]}</h2>
            <ul className="mt-4 space-y-4">
              {items.map((i) => (
                <li key={i.id} className="card-surface p-5 sm:p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-bold text-foreground">
                      {i.title} · <span className="font-semibold">{i.org}</span>
                    </h3>
                    <p className="text-sm text-muted-foreground tabular">
                      {i.start} – {i.end}
                    </p>
                  </div>
                  <ul className="mt-3 space-y-3">
                    {i.bullets.map((b, bi) => (
                      <li key={bi} className="border-l-4 border-primary pl-4">
                        <p className="text-foreground">{b}</p>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {i.skills.map((s) => (
                      <span key={s} className="chip chip-teal">
                        {s}
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
