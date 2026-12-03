import { NextRequest, NextResponse } from "next/server";
import { extractJob } from "@/server/job-extract";
import { z } from "zod";
import { runAI, FriendlyAIError, RateLimitError } from "@/server/ai/client";
import { loadPrompt } from "@/server/prompts";
import { parseCVText, ProfileItem } from "@/server/cv-parser";
import { TailoredCVSchema } from "@/server/schemas";
import { validateTailoredCV, computeGaps, groundSummary } from "@/server/honesty";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";
import { loadProfileItems } from "@/server/resume-source";

const MAX_TEXT = 20_000;

const Body = z.object({
  cvText: z.string().optional(), // first-run: paste instead of saved profile
  adText: z.string().optional(),
  applicationId: z.string().optional(), // tailor in the context of a tracked job
  // AC3: answers to Missing items from a previous run
  gapAnswers: z
    .array(z.object({ requirement: z.string().min(1), answer: z.string().min(1) }))
    .optional()
    .default([]),
  // true = save confirmed gap answers as gap_answer profile items
  saveGapAnswers: z.boolean().optional().default(false),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Log in first — the tailor works from your saved profile." },
      { status: 401 }
    );
  }

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch (e) {
    const msg =
      e instanceof z.ZodError
        ? e.issues[0]?.message ?? "Check the form and try again."
        : "Check the form and try again.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  // Job source: an application (its stored raw text) or the pasted ad.
  let adText = body.adText ?? "";
  if (body.applicationId) {
    const app = await prisma.application.findFirst({
      where: { id: body.applicationId, userId: user.id },
    });
    if (!app) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }
    if (!adText.trim() && app.jobRawText) adText = app.jobRawText;
    if (!app.jobRawText && adText.trim()) {
      // persist the ad text with the application for future runs
      await prisma.application.update({
        where: { id: app.id },
        data: { jobRawText: adText.slice(0, MAX_TEXT) },
      });
    }
  }
  if (!adText.trim()) {
    return NextResponse.json({ error: "Paste the job ad first." }, { status: 400 });
  }

  // Profile source: saved DB items first; pasted text only when empty.
  let items = await loadProfileItems(user.id);
  let pastedFallback = false;
  if (items.length === 0 && body.cvText && body.cvText.trim()) {
    items = parseCVText(body.cvText.slice(0, MAX_TEXT));
    pastedFallback = true;
  }
  if (items.length === 0) {
    return NextResponse.json(
      {
        error:
          "Your profile is empty. Add your experience on the Profile page first.",
      },
      { status: 422 }
    );
  }

  // AC3: gap answers join the profile as new items for this run; optionally saved.
  const gapItems: ProfileItem[] = [];
  for (const ga of body.gapAnswers.slice(0, 20)) {
    const idx = items.length + gapItems.length + 1;
    gapItems.push({
      id: `E${idx}`,
      type: "gap_answer",
      title: ga.requirement.slice(0, 100),
      org: "Your answer",
      period: "",
      text: `${ga.requirement} ${ga.answer}`.slice(0, MAX_TEXT),
      bullets: [ga.answer.slice(0, MAX_TEXT)],
      skills: [],
    });
  }
  const allItems = [...items, ...gapItems];

  if (body.saveGapAnswers && gapItems.length > 0) {
    const last = await prisma.profileItem.findFirst({
      where: { userId: user.id },
      orderBy: { order: "desc" },
    });
    const baseOrder = (last?.order ?? -1) + 1;
    const maxSource = items.reduce(
      (m, i) => Math.max(m, Number(i.id.replace(/^E/, "")) || 0),
      0
    );
    await prisma.$transaction(
      body.gapAnswers.slice(0, 20).map((ga, i) =>
        prisma.profileItem.create({
          data: {
            userId: user.id,
            sourceId: `E${maxSource + 1 + i}`,
            type: "gap_answer",
            title: ga.requirement.slice(0, 100),
            org: "Your answer",
            period: "",
            text: `${ga.requirement} ${ga.answer}`.slice(0, MAX_TEXT),
            bullets: [ga.answer.slice(0, MAX_TEXT)],
            skills: [],
            order: baseOrder + i,
          },
        })
      )
    );
  }

  try {
    // 1. Extract the job ad (AC1).
    const job = await extractJob(user.id, adText, MAX_TEXT);

    // 2. Tailor from the numbered items.
    const itemsBlock = allItems
      .map(
        (i) =>
          `${i.id} [${i.type}] ${i.title}${i.org ? ` — ${i.org}` : ""}${i.period ? ` (${i.period})` : ""}: ${i.bullets.join(" | ") || i.title}`
      )
      .join("\n");
    // Skills the user listed in their profile's skill groups count as theirs.
    const profileRow = await prisma.profile.findUnique({ where: { userId: user.id }, select: { skillGroups: true, summary: true, headline: true } });
    const groupSkills = ((profileRow?.skillGroups as { items?: string[] }[] | null) ?? []).flatMap((g) => g.items ?? []);
    const tailored = await runAI({
      userId: user.id,
      feature: "tailor-cv",
      system: loadPrompt("tailor-cv"),
      user: `Job requirements:\n${job.data.requirements.map((r, i) => `${i + 1}. ${r}`).join("\n")}\n\nProfile items:\n${itemsBlock}${groupSkills.length ? `\n\nListed skills: ${groupSkills.join(", ")}` : ""}`,
      schema: TailoredCVSchema,
    });

    // 3. Honesty gate (AC2).
    const honesty = validateTailoredCV(tailored.data, allItems);
    const listed = new Set(groupSkills.map((g) => g.toLowerCase()));
    honesty.validatedSkills = tailored.data.skills.filter(
      (sk) => honesty.validatedSkills.includes(sk) || listed.has(sk.toLowerCase())
    );
    // The summary and headline cite no item, so check them against the whole
    // profile; fall back to what the user wrote themselves.
    const profileText = [
      ...allItems.map((i) => `${i.title} ${i.org} ${i.text} ${i.skills.join(" ")}`),
      groupSkills.join(" "),
      profileRow?.summary ?? "",
      profileRow?.headline ?? "",
    ].join(" ");
    const summary = groundSummary(tailored.data.summary, profileText) || profileRow?.summary || "";
    const headline = groundSummary(tailored.data.headline, profileText) || profileRow?.headline || "";
    const gaps = computeGaps(job.data.requirements, allItems, honesty.validBullets);

    // 4. Keep the validated resume with the job so the tracker can download it.
    if (body.applicationId) {
      await prisma.application.update({
        where: { id: body.applicationId },
        data: {
          tailoredCv: {
            headline,
            summary,
            bullets: honesty.validBullets.map((b) => ({ text: b.text, sourceIds: b.sourceIds })),
            skills: honesty.validatedSkills,
            gaps: gaps.map((g) => ({ requirement: g.requirement, status: g.status, sourceIds: g.sourceIds })),
          },
          tailoredAt: new Date(),
        },
      });
    }

    return NextResponse.json({
      job: job.data,
      profileItems: allItems.map((i) => ({
        id: i.id,
        type: i.type,
        title: i.title,
        org: i.org,
        period: i.period,
      })),
      pastedFallback,
      cv: {
        headline,
        summary,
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
      return NextResponse.json({ error: e.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "Something went wrong on our side. Try again." },
      { status: 500 }
    );
  }
}
