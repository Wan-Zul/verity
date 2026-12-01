import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runAI, FriendlyAIError, RateLimitError } from "@/server/ai/client";
import { loadPrompt } from "@/server/prompts";
import { loadProfileItems, itemsBlock } from "@/server/context";
import { getCurrentUser } from "@/server/auth";

// Experience interview (SPEC P1): the AI asks follow-up questions to make a
// vague bullet specific. Answers are saved to the profile ONLY when the
// user confirms (POST /api/profile with the enriched bullet, done by the UI).

const Body = z.object({
  itemId: z.string().regex(/^E\d+$/).optional(), // focus on one item
});

const Result = z.object({
  questions: z
    .array(
      z.object({
        itemId: z.string().regex(/^E\d+$/),
        question: z.string().min(5),
      })
    )
    .min(1)
    .max(10),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  let body: z.infer<typeof Body> = {};
  try {
    body = Body.parse(await req.json());
  } catch {
    /* itemId optional */
  }

  const items = await loadProfileItems(user.id);
  if (items.length === 0) {
    return NextResponse.json(
      { error: "Your profile is empty. Add your experience first." },
      { status: 422 }
    );
  }

  const focus = body.itemId
    ? items.filter((i) => i.id === body.itemId)
    : items;
  if (focus.length === 0) {
    return NextResponse.json({ error: "That profile item wasn't found." }, { status: 404 });
  }

  try {
    const result = await runAI({
      userId: user.id,
      feature: "experience-interview",
      system: loadPrompt("experience-interview"),
      user: `Profile items:\n${itemsBlock(focus)}`,
      schema: Result,
    });

    // Only questions about items the user actually has.
    const validIds = new Set(items.map((i) => i.id));
    const questions = result.data.questions.filter((q) => validIds.has(q.itemId));

    return NextResponse.json({ questions });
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
