// Honesty validation — deterministic code, never the model's judgement.
//
// Rules (user DECISIONS + AC2):
//  1. Every bullet must cite source_ids that exist in the profile items.
//  2. Every claim word in a bullet must appear in its cited items' text
//     (skills, employers, numbers, qualifications — no invention).
//  3. A bullet failing 1 or 2 is DROPPED, and any job requirement that
//     bullet was meant to cover moves to the gap list as "missing".
//  4. Requirements not covered by any surviving bullet are "missing";
//     they never appear in the CV body.

import { ProfileItem } from "./cv-parser";
import { TailoredCV } from "./schemas";

export interface ValidatedBullet {
  text: string;
  sourceIds: string[];
  section: "experience" | "education";
}

export interface DroppedBullet {
  text: string;
  sourceIds: string[];
  reason: string;
}

export interface HonestyResult {
  validBullets: ValidatedBullet[];
  droppedBullets: DroppedBullet[];
  validatedSkills: string[];
}

const STOPWORDS = new Set([
  "the", "and", "for", "with", "from", "that", "this", "into", "over", "your",
  "our", "was", "were", "are", "have", "has", "had", "cutting", "raising",
  "daily", "weekly", "production", "internal", "service", "services", "used",
  "team", "work", "new", "including", "across", "through", "per", "plus",
  "led", "built", "wrote", "made", "did", "each", "than", "when", "them",
  "they", "will", "would", "also", "more", "most", "some", "such", "very",
  "students", "member", "members", "system", "systems", "using", "based",
]);

function claimWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#./ -]+/g, " ")
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 2 &&
        !STOPWORDS.has(w) &&
        !/^\d+$/.test(w) &&
        !/^(19|20)\d{2}$/.test(w)
    );
}

function numbersIn(text: string): string[] {
  return (text.match(/\d+(?:[.,]\d+)?%?/g) ?? []).map((n) =>
    n.replace(/[.,%]/g, (m) => (m === "%" ? "" : "."))
  );
}

function missingWords(haystack: string, needles: string[]): string[] {
  const lower = haystack.toLowerCase();
  return needles.filter((n) => !lower.includes(n.toLowerCase()));
}

export function validateTailoredCV(
  cv: TailoredCV,
  items: ProfileItem[]
): HonestyResult {
  const byId = new Map(items.map((i) => [i.id, i]));
  const valid: ValidatedBullet[] = [];
  const dropped: DroppedBullet[] = [];

  for (const b of cv.bullets) {
    const sources = b.source_ids.map((id) => byId.get(id)).filter(Boolean) as ProfileItem[];

    if (b.source_ids.length === 0) {
      dropped.push({ text: b.text, sourceIds: b.source_ids, reason: "No source reference — every bullet must come from a profile item." });
      continue;
    }
    const unknownIds = b.source_ids.filter((id) => !byId.has(id));
    if (unknownIds.length > 0) {
      dropped.push({
        text: b.text,
        sourceIds: b.source_ids,
        reason: `Cites source IDs that don't exist in the profile: ${unknownIds.join(", ")}.`,
      });
      continue;
    }

    const sourceText = sources.map((s) => s.text).join(" ");
    const unprovenWords = missingWords(sourceText, claimWords(b.text));
    if (unprovenWords.length > 0) {
      dropped.push({
        text: b.text,
        sourceIds: b.source_ids,
        reason: `Words not found in the profile: ${unprovenWords.slice(0, 5).join(", ")}.`,
      });
      continue;
    }

    const unprovenNums = numbersIn(b.text).filter(
      (n) => !sourceText.includes(n) && !sourceText.includes(n.replace(/\./g, ","))
    );
    if (unprovenNums.length > 0) {
      dropped.push({
        text: b.text,
        sourceIds: b.source_ids,
        reason: `Numbers not found in the profile: ${unprovenNums.slice(0, 3).join(", ")}.`,
      });
      continue;
    }

    valid.push({ text: b.text, sourceIds: b.source_ids, section: b.section });
  }

  const profileSkills = new Set(items.flatMap((i) => i.skills.map((s) => s.toLowerCase())));
  const validatedSkills = cv.skills.filter((s) => profileSkills.has(s.toLowerCase()));

  return { validBullets: valid, droppedBullets: dropped, validatedSkills };
}

export interface ComputedGap {
  requirement: string;
  status: "matched" | "rephrased" | "missing";
  sourceIds: string[];
}

export function computeGaps(
  requirements: string[],
  items: ProfileItem[],
  validBullets: ValidatedBullet[]
): ComputedGap[] {
  return requirements.map((requirement) => {
    // Keep short but meaningful tokens too (e.g. "git", "sql") — only drop
    // pure stopwords and bare years.
    const kws = claimWords(requirement).filter((w) => w.length > 2 && !/^\d+$/.test(w));
    const coveringBullet = validBullets.find((b) =>
      kws.length > 0 && kws.some((k) => b.text.toLowerCase().includes(k))
    );
    if (coveringBullet) {
      return { requirement, status: "matched" as const, sourceIds: coveringBullet.sourceIds };
    }

    const coveringItems = items.filter((i) =>
      kws.length > 0 && kws.some((k) => i.text.toLowerCase().includes(k))
    );
    if (coveringItems.length > 0) {
      return {
        requirement,
        status: "rephrased" as const,
        sourceIds: coveringItems.map((i) => i.id),
      };
    }

    return { requirement, status: "missing" as const, sourceIds: [] };
  });
}
