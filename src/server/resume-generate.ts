// The AI's polished resume, kept only where it traces to the user's own items.
import { ProfileItem } from "./cv-parser";
import { GeneratedResume } from "./schemas";
import { validateTailoredCV } from "./honesty";
import { numbersIn, unproven } from "./claims";

export interface PolishedResume {
  headline: string;
  summary: string;
  /** new bullets per item; an item whose bullets all failed keeps its own */
  items: { sourceId: string; bullets: string[] }[];
  droppedCount: number;
}

export function polishFromAI(
  ai: GeneratedResume,
  items: ProfileItem[],
  current: { headline?: string | null; summary?: string | null }
): PolishedResume {
  const honesty = validateTailoredCV(
    {
      headline: ai.headline,
      summary: ai.summary,
      bullets: ai.items.flatMap((it) => it.bullets.map((text) => ({ text, source_ids: [it.source_id], section: "experience" as const }))),
      skills: [],
    },
    items
  );
  const kept = new Map<string, string[]>();
  for (const b of honesty.validBullets) kept.set(b.sourceIds[0], [...(kept.get(b.sourceIds[0]) ?? []), b.text]);

  // A summary or headline with a number the profile never mentions is not used.
  const allText = items.map((i) => i.text).join(" ");
  const sourceNums = new Set(numbersIn(allText));
  const numbersOk = (t: string) => unproven(numbersIn(t), sourceNums).length === 0;

  return {
    headline: numbersOk(ai.headline) ? ai.headline.trim() : current.headline ?? "",
    summary: numbersOk(ai.summary) ? ai.summary.trim() : current.summary ?? "",
    items: items.map((i) => ({ sourceId: i.id, bullets: kept.get(i.id) ?? i.bullets })),
    droppedCount: honesty.droppedBullets.length,
  };
}
