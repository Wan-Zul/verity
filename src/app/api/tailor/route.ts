import { NextRequest, NextResponse } from "next/server";
import { runAI, FriendlyAIError, RateLimitError } from "@/server/ai/client";
import { loadPrompt } from "@/server/prompts";
import { parseCVText } from "@/server/cv-parser";
import { ExtractedJobSchema, TailoredCVSchema } from "@/server/schemas";
import { validateTailoredCV, computeGaps } from "@/server/honesty";

// Phase 2 vertical slice: paste CV text + job ad → honest tailored output.
// No login yet — a stable anonymous id for rate limiting (Phase 3 adds users).
const ANON_USER = "anon:phase2";

const MAX_TEXT = 20_000; // chars per input field

function fence(text: string): string {
  return `"""\n${text.slice(0, MAX_TEXT)}\n"""`;
}

export async function POST(req: NextRequest) {
  let cvText = "";
  let adText = "";
  try {
    const body = await req.json();
    cvText = typeof body.cvText === "string" ? body.cvText.trim() : "";
    adText = typeof body.adText === "string" ? body.adText.trim() : "";
  } catch {
    /* fall through to validation */
  }

  if (!cvText) {
    return NextResponse.json(
      { error: "Paste your CV text first." },
      { status: 400 }
    );
  }
  if (!adText) {
    return NextResponse.json(
      { error: "Paste the job ad first." },
      { status: 400 }
    );
  }

  // 1. Deterministic: parse the CV into numbered profile items (E1, E2…).
  const items = parseCVText(cvText);
  if (items.length === 0) {
    return NextResponse.json(
      { error: "Couldn't read any experience from that CV text — check the format." },
      { status: 422 }
    );
  }

  try {
    // 2. AI: extract the job ad's structured fields (AC1).
    const job = await runAI({
      userId: ANON_USER,
      feature: "extract-job-ad",
      system: loadPrompt("extract-job-ad"),
      user: `Job ad:\n${fence(adText)}`,
      schema: ExtractedJobSchema,
    });

    // 3. AI: tailor the CV from the numbered items (source IDs E1..En).
    const itemsBlock = items
      .map(
        (i) =>
          `${i.id} [${i.type}] ${i.title}${i.org ? ` — ${i.org}` : ""}${i.period ? ` (${i.period})` : ""}: ${i.bullets.join(" | ") || i.title}`
      )
      .join("\n");
    const tailored = await runAI({
      userId: ANON_USER,
      feature: "tailor-cv",
      system: loadPrompt("tailor-cv"),
      user: `Job requirements:\n${job.data.requirements.map((r, i) => `${i + 1}. ${r}`).join("\n")}\n\nProfile items:\n${itemsBlock}`,
      schema: TailoredCVSchema,
    });

    // 4. Deterministic honesty gate (AC2): drop unprovable bullets.
    const honesty = validateTailoredCV(tailored.data, items);
    const gaps = computeGaps(job.data.requirements, items, honesty.validBullets);

    return NextResponse.json({
      job: job.data,
      profileItems: items.map((i) => ({
        id: i.id,
        type: i.type,
        title: i.title,
        org: i.org,
        period: i.period,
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
    if (e instanceof RateLimitError) {
      return NextResponse.json({ error: e.message }, { status: 429 });
    }
    if (e instanceof FriendlyAIError) {
      // AC4: friendly message, never a crash or raw error.
      return NextResponse.json({ error: e.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "Something went wrong on our side. Your text is not saved — try again." },
      { status: 500 }
    );
  }
}
