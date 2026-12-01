import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runAI, FriendlyAIError, RateLimitError } from "@/server/ai/client";
import { loadPrompt } from "@/server/prompts";
import { loadApplication, loadProfileItems, itemsBlock } from "@/server/context";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";
import { ExtractedJobSchema } from "@/server/schemas";
import { factsTraceToItems } from "@/server/honesty-internal";

// Interview prep (SPEC P2): likely questions for the role with STAR answers
// drafted ONLY from the user's real profile items, editable by the user.

const StarAnswer = z.object({
  question: z.string().min(5),
  answer: z.object({
    situation: z.string(),
    task: z.string(),
    action: z.string(),
    result: z.string(),
    source_ids: z.array(z.string().regex(/^E\d+$/)).min(1),
  }),
});

const Result = z.object({ answers: z.array(StarAnswer).min(1).max(8) });

const StoredQA = z.object({
  question: z.string(),
  answer: z
    .object({
      situation: z.string(),
      task: z.string(),
      action: z.string(),
      result: z.string(),
      source_ids: z.array(z.string()),
    })
    .optional(),
  // free-form answer the user wrote/edited themselves
  freeAnswer: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  let body: { applicationId?: string };
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  if (!body.applicationId) {
    return NextResponse.json({ error: "Which application?" }, { status: 400 });
  }

  const app = await loadApplication(user.id, body.applicationId);
  if (!app) return NextResponse.json({ error: "Application not found." }, { status: 404 });

  const items = await loadProfileItems(user.id);
  if (items.length === 0) {
    return NextResponse.json(
      { error: "Your profile is empty. Add your experience first." },
      { status: 422 }
    );
  }

  try {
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

    const star = await runAI({
      userId: user.id,
      feature: "star-answers",
      system: loadPrompt("star-answers"),
      user: `Role: ${app.role} at ${app.company}\nRequirements:\n${requirements.map((r, i) => `${i + 1}. ${r}`).join("\n") || "(no stored ad — general questions for the role)"}\n\nProfile items:\n${itemsBlock(items)}`,
      schema: Result,
    });

    // Honesty gate: every STAR fact must come from the cited items.
    const answers = star.data.answers.filter((a) => {
      const facts = `${a.answer.situation} ${a.answer.task} ${a.answer.action} ${a.answer.result}`;
      return factsTraceToItems(facts, a.answer.source_ids, items).ok;
    });

    const questions = (answers.length > 0 ? answers : []).map((a) => ({
      question: a.question,
      answer: a.answer,
    }));

    await prisma.interviewPrep.upsert({
      where: { applicationId: app.id },
      create: { userId: user.id, applicationId: app.id, questions },
      update: { questions },
    });

    return NextResponse.json({
      questions,
      dropped: star.data.answers.length - answers.length,
      ai: { source: star.source, fallbackUsed: star.fallbackUsed },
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

// GET: saved prep for an application
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  const applicationId = new URL(req.url).searchParams.get("applicationId");
  if (!applicationId) return NextResponse.json({ error: "Which application?" }, { status: 400 });
  const prep = await prisma.interviewPrep.findFirst({
    where: { applicationId, userId: user.id },
  });
  const parsed = z.array(StoredQA).safeParse(prep?.questions ?? []);
  return NextResponse.json({ questions: parsed.success ? parsed.data : [] });
}

// PUT: save the user's edits (free-form answers)
export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  const body = z
    .object({
      applicationId: z.string().min(1),
      questions: z.array(StoredQA).max(30),
    })
    .safeParse(await req.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: "Check your answers and try again." }, { status: 400 });
  }
  const app = await loadApplication(user.id, body.data.applicationId);
  if (!app) return NextResponse.json({ error: "Application not found." }, { status: 404 });

  await prisma.interviewPrep.upsert({
    where: { applicationId: app.id },
    create: { userId: user.id, applicationId: app.id, questions: body.data.questions },
    update: { questions: body.data.questions },
  });
  return NextResponse.json({ ok: true });
}
