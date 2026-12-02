// The single home of tokenizing and claim matching (A1). Both honesty gates
// ask the same question — "does the source say this word or number?" — so
// they must split text the same way: whole tokens, never substrings
// ("javascript" must not prove "java", "14" must not prove "4").
import { ProfileItem } from "./cv-parser";

// Constructor form because tsconfig sets no "target" (tsc then defaults to
// ES5, which rejects the /u flag on a regex literal).
const SPLIT = new RegExp("[^\\p{L}\\p{N}+#.%]+", "u");

export function tokens(text: string): string[] {
  const joined = text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/(\d),(?=\d{3}\b)/g, "$1");
  const out: string[] = [];
  for (const piece of joined.split(SPLIT)) {
    let p = piece.replace(/^\.+/, "").replace(/\.+$/, "");
    if (p.endsWith("+") && /^\d+(\.\d+)?$/.test(p.slice(0, -1))) {
      p = p.slice(0, -1); // "4000+" → "4000", but keep "c++"
    }
    if (p.length > 0) out.push(p);
  }
  return out;
}

export function numberTokens(text: string): string[] {
  return tokens(text)
    .filter((t) => /^\d+(\.\d+)?%?$/.test(t))
    .map((t) => t.replace(/%$/, ""));
}

export function tokenSet(text: string): Set<string> {
  return new Set(tokens(text));
}

/** Claims from `claims` that do NOT appear in `source` (token membership). */
export function unproven(claims: string[], source: Set<string>): string[] {
  return claims.filter((c) => !source.has(c));
}

export const STOPWORDS = new Set([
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
  return tokens(text).filter(
    (w) =>
      w.length > 2 &&
      !STOPWORDS.has(w) &&
      !/^\d+$/.test(w) &&
      !/^(19|20)\d{2}$/.test(w)
  );
}

export function numbersIn(text: string): string[] {
  return numberTokens(text);
}

/** Words from `needles` that do NOT appear in `haystack` (token match). */
export function missingWords(haystack: string, needles: string[]): string[] {
  return unproven(needles, tokenSet(haystack));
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
  const unprovenNumbers = unproven(numbersIn(text), new Set(numbersIn(sourceText)));
  return { ok: unprovenWords.length === 0 && unprovenNumbers.length === 0, unprovenWords, unprovenNumbers };
}
