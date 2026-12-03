import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { runAI, FriendlyAIError, RateLimitError } from "@/server/ai/client";
import { loadPrompt } from "@/server/prompts";
import { GeneratedResumeSchema } from "@/server/schemas";
import { loadProfileItems } from "@/server/resume-source";
import { polishFromAI } from "@/server/resume-generate";
import { prisma } from "@/server/db";

export const dynamic = "force-dynamic";

// POST /api/resume/generate — AI writes headline, summary and bullets from the
// saved profile. Returns a draft only; the client saves it if the user accepts.
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  const items = (await loadProfileItems(user.id)).filter((i) => i.type !== "gap_answer");
  if (items.length === 0) {
    return NextResponse.json({ error: "Add your experience, projects or education first." }, { status: 422 });
  }
  const profile = await prisma.profile.findUnique({ where: { userId: user.id }, select: { headline: true, summary: true } });

  const block = items
    .map(
      (i) =>
        `${i.id} [${i.type}] ${i.title}${i.org ? `, ${i.org}` : ""}${i.period ? ` (${i.period})` : ""}\n` +
        (i.bullets.length ? i.bullets.map((b) => `  - ${b}`).join("\n") : "  - (no details)") +
        (i.skills.length ? `\n  skills: ${i.skills.join(", ")}` : "")
    )
    .join("\n");

  try {
    const result = await runAI({
      userId: user.id,
      feature: "generate-resume",
      system: loadPrompt("generate-resume"),
      user: `Current headline: ${profile?.headline ?? "(none)"}\n\nProfile items:\n${block}`,
      schema: GeneratedResumeSchema,
    });
    return NextResponse.json({ draft: polishFromAI(result.data, items, profile ?? {}) });
  } catch (e) {
    if (e instanceof RateLimitError) return NextResponse.json({ error: e.message }, { status: 429 });
    if (e instanceof FriendlyAIError) return NextResponse.json({ error: e.message }, { status: 503 });
    return NextResponse.json({ error: "Something went wrong on our side. Try again." }, { status: 500 });
  }
}
