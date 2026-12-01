// Deterministic CV text parser → numbered profile items (E1, E2, …).
// Phase 2 scope: plain-text CVs. PDF/DOCX upload arrives in Phase 3 and
// will feed the same ProfileItem shape.

export interface ProfileItem {
  id: string; // "E1", "E2", …
  type: "work" | "project" | "society" | "education" | "volunteer" | "gap_answer" | "unknown";
  title: string;
  org: string;
  period: string;
  text: string; // title + org + period + bullets + skills, one blob for matching
  bullets: string[];
  skills: string[];
}

const SECTION_KEYWORDS: Array<[ProfileItem["type"], RegExp]> = [
  ["education", /education|academic|qualification/i],
  ["work", /work experience|employment|professional experience|experience/i],
  ["project", /project/i],
  ["society", /society|leadership|volunteer|extracurricular|community/i],
  ["volunteer", /volunteer/i],
];

function detectType(line: string): ProfileItem["type"] {
  for (const [type, re] of SECTION_KEYWORDS) {
    if (re.test(line)) return type;
  }
  return "unknown";
}

const SKILL_DICTIONARY = [
  "Node.js", "Express", "React", "TypeScript", "JavaScript", "Java", "Python",
  "PostgreSQL", "MySQL", "MongoDB", "Redis", "SQL", "Docker", "Kubernetes",
  "AWS", "Git", "REST", "API", "CI/CD", "pytest", "Laravel", "PHP", "Figma",
  "PWA", "Kafka", "RabbitMQ", "Tailwind", "HTML", "CSS", "C++", "C#",
  "leadership", "teaching", "writing",
];

function findSkills(text: string): string[] {
  const lower = text.toLowerCase();
  return SKILL_DICTIONARY.filter((s) => lower.includes(s.toLowerCase()));
}

/**
 * Parse a pasted plain-text CV into numbered items.
 * Heuristic: a heading line (short, often ALL CAPS or Title Case, ends with
 * no punctuation) followed by entry blocks; an entry starts at a line that
 * looks like "Title — Org" or "Title at Org" with an optional period line.
 */
export function parseCVText(cvText: string): ProfileItem[] {
  const lines = cvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // Skip the header/contact block: everything before the first section
  // heading (name, address, email, phone — not experience items).
  let firstHeadingSeen = false;
  const bodyLines: string[] = [];
  for (const line of lines) {
    const isHeading =
      line.length <= 40 &&
      !/[.;:]$/.test(line) &&
      (line === line.toUpperCase() || detectType(line) !== "unknown") &&
      !/@|http/.test(line) &&
      !/·/.test(line);
    if (isHeading) firstHeadingSeen = true;
    if (firstHeadingSeen) bodyLines.push(line);
  }
  lines.splice(0, lines.length, ...bodyLines);

  const items: ProfileItem[] = [];
  let currentType: ProfileItem["type"] = "unknown";
  let current: { title: string; org: string; period: string; bullets: string[] } | null = null;

  const flush = () => {
    if (!current) return;
    const text = [current.title, current.org, current.period, ...current.bullets].join(" ");
    items.push({
      id: `E${items.length + 1}`,
      type: currentType,
      title: current.title,
      org: current.org,
      period: current.period,
      text,
      bullets: current.bullets,
      skills: findSkills(text),
    });
    current = null;
  };

  for (const line of lines) {
    const isHeading =
      line.length <= 40 &&
      !/[.;:]$/.test(line) &&
      (line === line.toUpperCase() || detectType(line) !== "unknown") &&
      !/@|http/.test(line);

    if (isHeading) {
      const t = detectType(line);
      if (t !== "unknown" || line === line.toUpperCase()) {
        flush();
        currentType = t === "unknown" ? currentType : t;
        continue;
      }
    }

    // Entry start: "Title — Org (Period)", "Title - Org", "Title at Org".
    // An entry line is SHORT (a header, not a sentence), has no leading verb
    // clause, and either ends with a parenthesised period or the org part
    // contains no period marker. Bullets ("Built 14 REST endpoints — ...")
    // are longer and start with a verb, so they don't qualify.
    const entryMatch = line.match(
      /^(.{3,60}?)(?:\s+[—–-]\s+|\s+at\s+)(.{3,60})$/
    );
    const periodMatch = line.match(
      /\(([^()]{3,40})\)|\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s*\d{4}\s*[–—-]\s*((Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s*\d{4}|Present)/i
    );

    const looksLikeEntryHeader =
      entryMatch !== null &&
      line.length <= 100 &&
      (periodMatch !== null || entryMatch[2].length <= 45);

    if (looksLikeEntryHeader) {
      flush(); // a new entry header always starts a new item
      const period = line.match(/\(([^)]+)\)/)?.[1] ?? "";
      current = {
        title: entryMatch[1].replace(/\([^)]*\)/, "").trim(),
        org: entryMatch[2].replace(/\([^)]*\)/, "").trim(),
        period,
        bullets: [],
      };
      continue;
    }

    if (periodMatch && current && current.bullets.length === 0 && !entryMatch) {
      current.period = periodMatch[1] ?? line;
      continue;
    }

    if (current) {
      current.bullets.push(line);
    } else {
      // A bullet before any recognised entry: attach under the section.
      current = { title: line.slice(0, 60), org: "", period: "", bullets: [] };
    }
  }
  flush();
  return items;
}
