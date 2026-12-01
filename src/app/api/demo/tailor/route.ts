import { NextResponse } from "next/server";
import { z } from "zod";
import { readFileSync } from "fs";
import { join } from "path";
import { runAI, FriendlyAIError } from "@/server/ai/client";
import { loadPrompt } from "@/server/prompts";
import { parseCVText } from "@/server/cv-parser";
import { ExtractedJobSchema, TailoredCVSchema } from "@/server/schemas";
import { validateTailoredCV, computeGaps } from "@/server/honesty";

// AC7 demo mode: a first-time visitor reaches a tailored CV result in at
// most 3 clicks, no signup, no personal data. Everything here is the built-in
// fake persona (test_data/cv_sample.txt + job_ads/job1.txt).

const DEMO_USER = "demo";

function sample(name: string): string {
  return readFileSync(join(process.cwd(), "test_data", name), "utf-8");
}

export async function POST() {
  const items = parseCVText(sample("cv_sample.txt"));
  const adText = sample("job_ads/job1.txt");

  try {
    const job = await runAI({
      userId: DEMO_USER,
      feature: "extract-job-ad",
      system: loadPrompt("extract-job-ad"),
      user: `Job ad:\n"""\n${adText.slice(0, 8000)}\n"""`,
      schema: ExtractedJobSchema,
    });

    const itemsBlock = items
      .map(
        (i) =>
          `${i.id} [${i.type}] ${i.title}${i.org ? ` — ${i.org}` : ""}${i.period ? ` (${i.period})` : ""}: ${i.bullets.join(" | ") || i.title}`
      )
      .join("\n");
    const tailored = await runAI({
      userId: DEMO_USER,
      feature: "tailor-cv",
      system: loadPrompt("tailor-cv"),
      user: `Job requirements:\n${job.data.requirements.map((r, i) => `${i + 1}. ${r}`).join("\n")}\n\nProfile items:\n${itemsBlock}`,
      schema: TailoredCVSchema,
    });

    const honesty = validateTailoredCV(tailored.data, items);
    const gaps = computeGaps(job.data.requirements, items, honesty.validBullets);

    return NextResponse.json({
      job: job.data,
      profileItems: items.map((i) => ({
        id: i.id, type: i.type, title: i.title, org: i.org, period: i.period,
      })),
      cv: {
        headline: tailored.data.headline,
        summary: tailored.data.summary,
        bullets: honesty.validBullets,
        droppedBullets: honesty.droppedBullets,
        skills: honesty.validatedSkills,
      },
      gaps,
      ai: {
        source: tailored.source,
        latencyMs: tailored.latencyMs,
        fallbackUsed: tailored.fallbackUsed,
      },
    });
  } catch (e) {
    if (e instanceof FriendlyAIError) {
      return NextResponse.json({ error: e.message }, { status: 503 });
    }
    void z;
    return NextResponse.json({ error: "Something went wrong. Try again." }, { status: 500 });
  }
}
