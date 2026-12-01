// Shared claim-scanning helpers for the honesty gates (used by honesty.ts
// and the AI-feature routes).
import { ProfileItem } from "./cv-parser";

const STOPWORDS = new Set([
  "the", "and", "for", "with", "from", "that", "this", "into", "over", "your",
  "our", "was", "were", "are", "have", "has", "had", "cutting", "raising",
  "daily", "weekly", "production", "internal", "service", "services", "used",
  "team", "work", "new", "including", "across", "through", "per", "plus",
  "led", "built", "wrote", "made", "did", "each", "than", "when", "them",
  "they", "will", "would", "also", "more", "most", "some", "such", "very",
  "students", "member", "members", "system", "systems", "using", "based",
  "what", "which", "while", "about", "after", "before", "during", "where",
  "situation", "task", "action", "result", "answer", "interview", "role",
]);

export function claimWords(text: string): string[] {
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

export function numbersIn(text: string): string[] {
  return (text.match(/\d+(?:[.,]\d+)?%?/g) ?? []).map((n) =>
    n.replace(/[.,%]/g, (m) => (m === "%" ? "" : "."))
  );
}

/** Words from `needles` that do NOT appear in `haystack` (case-insensitive). */
export function missingWords(haystack: string, needles: string[]): string[] {
  const lower = haystack.toLowerCase();
  return needles.filter((n) => !lower.includes(n.toLowerCase()));
}

/** Validate that every fact in `text` traces to the cited profile items. */
export function factsTraceToItems(
  text: string,
  sourceIds: string[],
  items: ProfileItem[]
): { ok: boolean; unprovenWords: string[]; unprovenNumbers: string[] } {
  const byId = new Map(items.map((i) => [i.id, i]));
  const sources = sourceIds.map((id) => byId.get(id)).filter(Boolean) as ProfileItem[];
  if (sources.length === 0) {
    return { ok: false, unprovenWords: [], unprovenNumbers: [] };
  }
  const sourceText = sources.map((s) => s.text).join(" ");
  const unprovenWords = missingWords(sourceText, claimWords(text));
  const unprovenNumbers = numbersIn(text).filter(
    (n) => !sourceText.includes(n) && !sourceText.includes(n.replace(/\./g, ","))
  );
  return { ok: unprovenWords.length === 0 && unprovenNumbers.length === 0, unprovenWords, unprovenNumbers };
}
