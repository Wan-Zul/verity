import { NextRequest, NextResponse } from "next/server";
import { readFileSync } from "fs";
import { join } from "path";
import { runAI, FriendlyAIError } from "@/server/ai/client";
import { loadPrompt } from "@/server/prompts";
import { parseCVText } from "@/server/cv-parser";
import { ExtractedJobSchema, TailoredCVSchema } from "@/server/schemas";
import { validateTailoredCV, computeGaps } from "@/server/honesty";
import { clientKey } from "@/server/request";

// AC7 demo mode: a first-time visitor reaches a tailored CV result in at
// most 3 clicks, no signup, no personal data. Everything here is the built-in
// fake persona (test_data/cv_sample.txt + job_ads/job1.txt).

// shortcut: in-memory cache, lost on restart; fine for one container.
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
let cached: { body: unknown; at: number } | null = null;
let inflight: Promise<unknown> | null = null;

function sample(name: string): string {
  return readFileSync(join(process.cwd(), "test_data", name), "utf-8");
}

async function runDemo(req: NextRequest): Promise<unknown> {
  // Keyed per caller IP: one bot no longer blocks every visitor or drains
  // the shared ILMU budget.
  const demoUserId = `demo:${clientKey(req)}`;
  const items = parseCVText(sample("cv_sample.txt"));
  const adText = sample("job_ads/job1.txt");

  try {
    const job = await runAI({
      userId: demoUserId,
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
      userId: demoUserId,
      feature: "tailor-cv",
      system: loadPrompt("tailor-cv"),
      user: `Job requirements:\n${job.data.requirements.map((r, i) => `${i + 1}. ${r}`).join("\n")}\n\nProfile items:\n${itemsBlock}`,
      schema: TailoredCVSchema,
    });

    const honesty = validateTailoredCV(tailored.data, items);
    const gaps = computeGaps(job.data.requirements, items, honesty.validBullets);

    return {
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
    };
  } catch (e) {
    // Errors propagate as { error } bodies; the caller decides cacheability
    // (only 200 successes with bullets are cached).
    if (e instanceof FriendlyAIError) {
      return { error: e.message, status: 503 };
    }
    return { error: "Something went wrong. Try again.", status: 500 };
  }
}

// Split the internal { status, ...rest } marker from the body and respond
// with the right status code. Both the shared-run path and the final return
// go through this, so they can never drift apart.
function respond(body: unknown): NextResponse {
  if (body !== null && typeof body === "object" && "status" in body) {
    const { status, ...rest } = body as { status: number; [k: string]: unknown };
    return NextResponse.json(rest, { status: status ?? 200 });
  }
  return NextResponse.json(body);
}

export async function POST(req: NextRequest) {
  // Fresh cache: answer immediately, no AI call, no rate limit.
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return NextResponse.json(cached.body);
  }

  // Another visitor is already generating: wait for their result instead of
  // starting a second (paid) run.
  if (inflight) {
    const body = await inflight;
    return respond(body);
  }

  const p = runDemo(req).finally(() => {
    inflight = null;
  });
  inflight = p;
  const body = await p;

  // Cache only a real success so a failed AI run is retried on the next visit.
  const succeeded =
    body !== null &&
    typeof body === "object" &&
    !("error" in body) &&
    Array.isArray((body as { cv?: { bullets?: unknown[] } }).cv?.bullets) &&
    ((body as { cv: { bullets: unknown[] } }).cv.bullets.length > 0);
  if (succeeded) {
    cached = { body, at: Date.now() };
  }

  return respond(body);
}
