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
import { claimWords, numbersIn, unproven, tokenSet } from "./claims";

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
    const sourceTokens = tokenSet(sourceText);
    const unprovenWords = unproven(claimWords(b.text), sourceTokens);
    if (unprovenWords.length > 0) {
      dropped.push({
        text: b.text,
        sourceIds: b.source_ids,
        reason: `Words not found in the profile: ${unprovenWords.slice(0, 5).join(", ")}.`,
      });
      continue;
    }

    const sourceNumbers = new Set(numbersIn(sourceText));
    const unprovenNums = unproven(numbersIn(b.text), sourceNumbers);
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
  const bulletTokens = validBullets.map((b) => tokenSet(b.text));
  const itemTokens = items.map((i) => tokenSet(i.text));
  return requirements.map((requirement) => {
    // Keep short but meaningful tokens too (e.g. "git", "sql") — only drop
    // pure stopwords and bare years.
    const kws = claimWords(requirement).filter((w) => w.length > 2 && !/^\d+$/.test(w));
    const coveringIdx = bulletTokens.findIndex((t) =>
      kws.length > 0 && kws.some((k) => t.has(k))
    );
    if (coveringIdx >= 0) {
      return { requirement, status: "matched" as const, sourceIds: validBullets[coveringIdx].sourceIds };
    }

    const coveringItems = items.filter((_, i) =>
      kws.length > 0 && kws.some((k) => itemTokens[i].has(k))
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

// Plain résumé connectives a summary may use without the profile saying them.
const SUMMARY_WORDS = new Set([
  "experience", "experienced", "background", "strong", "solid", "skilled", "skills",
  "hands", "hands-on", "knowledge", "proven", "focus", "focused", "passionate", "keen",
  "interest", "interested", "eager", "ability", "able", "graduate", "fresh", "recent",
  "seeking", "looking", "contribute", "apply", "applying", "practical", "proficient",
  "proficiency", "familiar", "demonstrated", "including", "engineer", "engineering",
  "student", "degree", "detail", "oriented", "motivated", "career", "opportunity",
]);

/**
 * Keep only the sentences of an AI headline/summary whose words and numbers all
 * appear somewhere in the profile. A summary is free prose with no source ids,
 * so it is checked against everything the user wrote, not one item.
 */
export function groundSummary(text: string, profileText: string): string {
  const source = tokenSet(profileText);
  const numbers = new Set(numbersIn(profileText));
  // A sentence ends at . ! ? followed by a space, so "CGPA 3.62" stays whole.
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(
      (s) =>
        s &&
        unproven(claimWords(s).filter((w) => !SUMMARY_WORDS.has(w)), source).length === 0 &&
        unproven(numbersIn(s), numbers).length === 0
    )
    .join(" ");
}
