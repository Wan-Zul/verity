// The profile as the onboarding and Profile forms edit it, plus the calls that
// load and save it. Client-safe.
import type { ResumeHeaderInput, ResumeItemInput, ResumeSkillGroup } from "./resume-doc";

export type ItemType = "work" | "project" | "education" | "certification" | "award" | "society" | "volunteer";

export interface DraftItem {
  key: string; // React key only
  type: ItemType;
  title: string;
  org: string;
  period: string;
  details: string; // one bullet per line
  skills: string[];
}

export interface ProfileDraft {
  name: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
  skillGroups: { key: string; category: string; items: string }[]; // items comma-separated
  items: DraftItem[];
}

let n = 0;
export const newKey = () => `k${Date.now().toString(36)}${(n++).toString(36)}`;

export const emptyItem = (type: ItemType): DraftItem => ({
  key: newKey(),
  type,
  title: "",
  org: "",
  period: "",
  details: "",
  skills: [],
});

export const emptyDraft = (): ProfileDraft => ({
  name: "",
  headline: "",
  email: "",
  phone: "",
  location: "",
  summary: "",
  skillGroups: [],
  items: [],
});

const lines = (s: string) =>
  s
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[•\-*]\s*/, "").trim())
    .filter(Boolean);

const splitList = (s: string) =>
  s
    .split(/[,;·]/)
    .map((x) => x.trim())
    .filter(Boolean);

export function groupsOf(d: ProfileDraft): ResumeSkillGroup[] {
  return d.skillGroups
    .map((g) => ({ category: g.category.trim(), items: splitList(g.items) }))
    .filter((g) => g.category && g.items.length > 0);
}

/** For the live resume preview. */
export function previewInputs(d: ProfileDraft): { header: ResumeHeaderInput; items: ResumeItemInput[] } {
  return {
    header: {
      name: d.name || "Your name",
      headline: d.headline,
      email: d.email,
      phone: d.phone,
      location: d.location,
      summary: d.summary,
      skillGroups: groupsOf(d),
    },
    items: d.items
      .filter((i) => i.title.trim())
      .map((i, idx) => ({ sourceId: `E${idx + 1}`, type: i.type, title: i.title, org: i.org, period: i.period, bullets: lines(i.details) })),
  };
}

interface ApiItem {
  sourceId?: string;
  type: string;
  title: string;
  org?: string | null;
  period?: string | null;
  bullets: string[];
  skills: string[];
}

const toDraftItem = (i: ApiItem): DraftItem => ({
  key: newKey(),
  type: (["work", "project", "education", "certification", "award", "society", "volunteer"].includes(i.type)
    ? i.type
    : "work") as ItemType,
  title: i.title ?? "",
  org: i.org ?? "",
  period: i.period ?? "",
  details: (i.bullets ?? []).join("\n"),
  skills: i.skills ?? [],
});

/** Merge what the AI read from an uploaded resume into the form. */
export function draftFromParsed(
  current: ProfileDraft,
  p: {
    name: string | null;
    headline: string | null;
    email: string | null;
    phone: string | null;
    location: string | null;
    summary: string | null;
    skillGroups: ResumeSkillGroup[];
    items: ApiItem[];
  }
): ProfileDraft {
  return {
    name: current.name || p.name || "",
    headline: current.headline || p.headline || "",
    email: current.email || p.email || "",
    phone: current.phone || p.phone || "",
    location: current.location || p.location || "",
    summary: p.summary || current.summary,
    skillGroups: p.skillGroups.length
      ? p.skillGroups.map((g) => ({ key: newKey(), category: g.category, items: g.items.join(", ") }))
      : current.skillGroups,
    items: p.items.length ? p.items.map(toDraftItem) : current.items,
  };
}

export interface LoadedProfile {
  draft: ProfileDraft;
  hasPhoto: boolean;
  onboarded: boolean;
}

export async function loadProfile(): Promise<LoadedProfile> {
  const res = await fetch("/api/profile");
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Couldn't load your profile.");
  const p = data.profile ?? {};
  return {
    hasPhoto: Boolean(p.hasPhoto),
    onboarded: Boolean(p.onboardedAt),
    draft: {
      name: data.name ?? "",
      headline: p.headline ?? "",
      email: p.email ?? "",
      phone: p.phone ?? "",
      location: p.location ?? "",
      summary: p.summary ?? "",
      skillGroups: ((p.skillGroups ?? []) as ResumeSkillGroup[]).map((g) => ({
        key: newKey(),
        category: g.category,
        items: g.items.join(", "),
      })),
      items: ((data.items ?? []) as ApiItem[]).filter((i) => i.type !== "gap_answer").map(toDraftItem),
    },
  };
}

async function send(url: string, method: string, body: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Couldn't save. Try again.");
  return data;
}

/** Save the header and every item (items replace the saved list). */
export async function saveProfile(d: ProfileDraft): Promise<void> {
  const blankToNull = (s: string) => (s.trim() ? s.trim() : null);
  await send("/api/profile/header", "PUT", {
    ...(d.name.trim() ? { name: d.name.trim() } : {}),
    headline: blankToNull(d.headline),
    email: blankToNull(d.email),
    phone: blankToNull(d.phone),
    location: blankToNull(d.location),
    summary: blankToNull(d.summary),
    skillGroups: groupsOf(d),
  });
  await send("/api/profile", "POST", {
    items: d.items
      .filter((i) => i.title.trim())
      .map((i) => ({ type: i.type, title: i.title.trim(), org: i.org.trim(), period: i.period.trim(), bullets: lines(i.details), skills: i.skills })),
  });
}

/** Problems that stop the profile from being saved, by field. */
export function validateDraft(d: ProfileDraft, step: "you" | "details"): string | null {
  if (step === "you") {
    if (!d.name.trim()) return "Enter your full name.";
    if (d.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) return "Check your email address.";
    return null;
  }
  if (!d.items.some((i) => i.title.trim())) return "Add at least one experience, project or education entry.";
  return null;
}
