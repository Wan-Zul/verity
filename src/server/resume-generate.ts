// The AI's polished resume, kept only where it traces to the user's own items.
import { ProfileItem } from "./cv-parser";
import { GeneratedResume } from "./schemas";
import { groundSummary, validateTailoredCV } from "./honesty";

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

  // Headline and summary keep only sentences whose words and numbers the profile says.
  const profileText = [
    ...items.map((i) => `${i.title} ${i.org} ${i.text} ${i.skills.join(" ")}`),
    current.headline ?? "",
    current.summary ?? "",
  ].join(" ");

  return {
    headline: groundSummary(ai.headline, profileText) || current.headline || "",
    summary: groundSummary(ai.summary, profileText) || current.summary || "",
    items: items.map((i) => ({ sourceId: i.id, bullets: kept.get(i.id) ?? i.bullets })),
    droppedCount: honesty.droppedBullets.length,
  };
}
