import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runAI, FriendlyAIError, RateLimitError } from "@/server/ai/client";
import { loadPrompt } from "@/server/prompts";
import { loadApplication, loadProfileItems, itemsBlock } from "@/server/context";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";
import { parseCVText } from "@/server/cv-parser";
import { ExtractedJobSchema } from "@/server/schemas";

// Cover letter for an application — same honesty rule as the CV:
// written only from the user's real profile items and the job's own details.

const Body = z.object({
  applicationId: z.string().min(1),
});

const Result = z.object({ text: z.string().min(1) });

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Which application is this for?" }, { status: 400 });
  }

  const app = await loadApplication(user.id, body.applicationId);
  if (!app) return NextResponse.json({ error: "Application not found." }, { status: 404 });

  const items = await loadProfileItems(user.id);
  if (items.length === 0 && app.jobRawText) {
    // no saved profile — fall back to parsing… but we need the profile, not the ad.
    return NextResponse.json(
      { error: "Your profile is empty. Add your experience on the Profile page first." },
      { status: 422 }
    );
  }

  try {
    // Extract the job's requirements from the stored ad text (if we haven't).
    let requirements: string[] = [];
    if (app.jobRawText) {
      const job = await runAI({
        userId: user.id,
        feature: "extract-job-ad",
        system: loadPrompt("extract-job-ad"),
        user: `Job ad:\n"""\n${app.jobRawText.slice(0, 8000)}\n"""`,
        schema: ExtractedJobSchema,
      });
      requirements = job.data.requirements;
    }

    const letter = await runAI({
      userId: user.id,
      feature: "cover-letter",
      system: loadPrompt("cover-letter"),
      user: `Job: ${app.role} at ${app.company}\nRequirements:\n${requirements.map((r, i) => `${i + 1}. ${r}`).join("\n") || "(ad text not stored — write generically about the role)"}\n\nProfile items:\n${itemsBlock(items)}`,
      schema: Result,
    });

    await prisma.coverLetter.upsert({
      where: { applicationId: app.id },
      create: { userId: user.id, applicationId: app.id, text: letter.data.text },
      update: { text: letter.data.text },
    });

    return NextResponse.json({
      text: letter.data.text,
      ai: { source: letter.source, fallbackUsed: letter.fallbackUsed },
    });
  } catch (e) {
    if (e instanceof RateLimitError) {
      return NextResponse.json({ error: e.message }, { status: 429 });
    }
    if (e instanceof FriendlyAIError) {
      return NextResponse.json({ error: e.message }, { status: 503 });
    }
    return NextResponse.json({ error: "Something went wrong. Try again." }, { status: 500 });
  }
}

// GET: the saved letter for an application
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  const applicationId = new URL(req.url).searchParams.get("applicationId");
  if (!applicationId) {
    return NextResponse.json({ error: "Which application?" }, { status: 400 });
  }
  const letter = await prisma.coverLetter.findFirst({
    where: { applicationId, userId: user.id },
  });
  return NextResponse.json({ letter: letter?.text ?? null });
}

// PUT: save the user's edits
export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  const body = z
    .object({ applicationId: z.string().min(1), text: z.string().min(1).max(20_000) })
    .safeParse(await req.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: "Check the letter and try again." }, { status: 400 });
  }
  const app = await loadApplication(user.id, body.data.applicationId);
  if (!app) return NextResponse.json({ error: "Application not found." }, { status: 404 });
  await prisma.coverLetter.upsert({
    where: { applicationId: app.id },
    create: { userId: user.id, applicationId: app.id, text: body.data.text },
    update: { text: body.data.text },
  });
  return NextResponse.json({ ok: true });
}

void parseCVText;
