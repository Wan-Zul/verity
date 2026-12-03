// One resume layout for the preview sheet and the PDF, modelled on a single-
// column ATS resume: header, summary, grouped skills, then entry sections and
// short list sections. Pure: no React, no server imports.

export interface ResumeSkillGroup {
  category: string;
  items: string[];
}

export interface ResumeItemInput {
  sourceId: string;
  type: string;
  title: string;
  org?: string | null;
  period?: string | null;
  bullets: string[];
}

export interface ResumeHeaderInput {
  name: string;
  headline?: string | null;
  email?: string | null;
  phone?: string | null;
  location?: string | null;
  summary?: string | null;
  skillGroups?: ResumeSkillGroup[] | null;
}

/** The validated tailored CV as /api/tailor returns it. */
export interface TailoredInput {
  headline: string;
  summary: string;
  bullets: { text: string; sourceIds: string[] }[];
  skills: string[];
}

export interface ResumeEntry {
  title: string;
  subtitle: string;
  period: string;
  bullets: string[];
}

export type ResumeSection =
  | { kind: "entries"; title: string; entries: ResumeEntry[] }
  | { kind: "list"; title: string; lines: string[] };

export interface ResumeDoc {
  name: string;
  headline: string;
  contact: string[];
  summary: string;
  skillGroups: ResumeSkillGroup[];
  sections: ResumeSection[];
}

const clean = (s: string | null | undefined) => (s ?? "").trim();
const joinLine = (...parts: (string | null | undefined)[]) =>
  parts.map(clean).filter(Boolean).join(", ");

export function buildResumeDoc(
  header: ResumeHeaderInput,
  items: ResumeItemInput[],
  tailored?: TailoredInput | null
): ResumeDoc {
  // Tailored bullets replace an item's own bullets; items they cite rank first.
  const tailoredBy = new Map<string, string[]>();
  for (const b of tailored?.bullets ?? []) {
    const id = b.sourceIds[0];
    if (!id) continue;
    tailoredBy.set(id, [...(tailoredBy.get(id) ?? []), b.text]);
  }
  const ranked = tailored
    ? [...items].sort((a, b) => Number(tailoredBy.has(b.sourceId)) - Number(tailoredBy.has(a.sourceId)))
    : items;

  const entriesOf = (...types: string[]): ResumeEntry[] =>
    ranked
      .filter((i) => types.includes(i.type))
      .map((i) => ({
        title: clean(i.title),
        subtitle: clean(i.org),
        period: clean(i.period),
        bullets: tailoredBy.get(i.sourceId) ?? i.bullets.map(clean).filter(Boolean),
      }));
  const linesOf = (...types: string[]) =>
    ranked.filter((i) => types.includes(i.type)).map((i) => joinLine(i.title, i.org, i.period));

  const work = entriesOf("work");
  const projects = entriesOf("project");
  const workSection: ResumeSection = { kind: "entries", title: "Work experience", entries: work };
  const projectSection: ResumeSection = { kind: "entries", title: "Projects", entries: projects };
  // Fresh graduates lead with projects; people with a work history lead with work.
  const lead = work.length >= 2 ? [workSection, projectSection] : [projectSection, workSection];

  const all: ResumeSection[] = [
    ...lead,
    { kind: "entries", title: "Education", entries: entriesOf("education") },
    { kind: "list", title: "Certifications", lines: linesOf("certification") },
    { kind: "list", title: "Awards and leadership", lines: linesOf("award", "society", "volunteer") },
  ];
  const sections = all.filter((s) => (s.kind === "entries" ? s.entries.length > 0 : s.lines.length > 0));

  // Skills the job asked for move to the front of their group.
  const wanted = new Set((tailored?.skills ?? []).map((s) => s.toLowerCase()));
  const skillGroups = (header.skillGroups ?? [])
    .map((g) => ({
      category: clean(g.category),
      items: [...g.items].sort((a, b) => Number(wanted.has(b.toLowerCase())) - Number(wanted.has(a.toLowerCase()))),
    }))
    .filter((g) => g.category && g.items.length > 0);

  return {
    name: clean(header.name),
    headline: clean(tailored?.headline) || clean(header.headline),
    contact: [header.location, header.phone, header.email].map(clean).filter(Boolean),
    summary: clean(tailored?.summary) || clean(header.summary),
    skillGroups,
    sections,
  };
}
