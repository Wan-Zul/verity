// Deterministic honesty checks — code, not AI (DESIGN.md §6).
// A bullet may only ship if its claims trace back to the profile items it cites.

import { ExperienceItem } from "@/lib/types";

export interface HonestyResult {
  validBullets: { text: string; sourceItemIds: number[]; section: "experience" | "education" }[];
  flaggedBullets: { text: string; sourceItemIds: number[]; section: "experience" | "education"; reason: string }[];
}

const STOPWORDS = new Set([
  "the", "and", "for", "with", "from", "that", "this", "into", "over", "your",
  "our", "was", "were", "are", "have", "has", "had", "cutting", "raising",
  "daily", "weekly", "production", "internal", "service", "services", "used",
  "team", "work", "new", "including", "across", "through", "per", "plus",
]);

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#./-]+/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

function claims(text: string): string[] {
  return tokens(text).filter((t) => !/^\d+$/.test(t));
}

export function checkBullets(
  bullets: { text: string; sourceItemIds: number[]; section: "experience" | "education" }[],
  items: ExperienceItem[]
): HonestyResult {
  const byId = new Map(items.map((i) => [i.id, i]));
  const valid: HonestyResult["validBullets"] = [];
  const flagged: HonestyResult["flaggedBullets"] = [];

  for (const b of bullets) {
    const sources = b.sourceItemIds.map((id) => byId.get(id)).filter(Boolean) as ExperienceItem[];

    // Rule 1: every bullet must cite at least one real profile item.
    if (sources.length === 0) {
      flagged.push({ ...b, reason: "No source reference — every bullet must come from a profile item." });
      continue;
    }

    // Rule 2: each non-numeric claim word must appear in the cited items' text.
    const sourceText = sources
      .flatMap((s) => [s.title, s.org, s.description, ...s.bullets, ...s.skills])
      .join(" ")
      .toLowerCase();
    const unproven = claims(b.text).filter((c) => !sourceText.includes(c));
    if (unproven.length > 0) {
      flagged.push({
        ...b,
        reason: `Not found in your profile: ${unproven.slice(0, 3).join(", ")}`,
      });
      continue;
    }

    // Rule 3: numbers in the bullet must exist in the sources (no invented metrics).
    const nums = b.text.match(/\d+(?:[.,]\d+)?%?/g) ?? [];
    const numOk = nums.every((n) => {
      const bare = n.replace(/[.,%]/g, (m) => (m === "%" ? "" : "."));
      return sourceText.includes(n.replace("%", "")) || sourceText.includes(bare.replace(/\./g, ","));
    });
    if (!numOk) {
      flagged.push({ ...b, reason: "Contains a number that is not in the profile — check it." });
      continue;
    }

    valid.push({ text: b.text, sourceItemIds: b.sourceItemIds, section: b.section });
  }
  return { validBullets: valid, flaggedBullets: flagged };
}
