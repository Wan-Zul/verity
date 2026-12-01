import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runAI, FriendlyAIError, RateLimitError } from "@/server/ai/client";
import { loadPrompt } from "@/server/prompts";

const ResponseSchema = z.object({ html: z.string().min(1) });

const ANON_USER = "anon:tailor-prompt";

export async function POST(req: NextRequest) {
  let userPrompt = "";
  let currentHtml = "";
  let jobContext = "";
  try {
    const body = await req.json();
    userPrompt = typeof body.prompt === "string" ? body.prompt.slice(0, 2000) : "";
    currentHtml = typeof body.html === "string" ? body.html.slice(0, 20000) : "";
    jobContext = typeof body.job === "string" ? body.job.slice(0, 1000) : "";
  } catch {
    /* fall through to validation */
  }
  if (!userPrompt.trim() || !currentHtml.trim()) {
    return NextResponse.json(
      { error: "Type what you want changed first." },
      { status: 400 }
    );
  }

  try {
    const result = await runAI({
      userId: ANON_USER,
      feature: "tailor-prompt",
      system: loadPrompt("tailor-prompt"),
      user: `Target job: ${jobContext || "not specified"}\n\nCurrent CV document:\n${currentHtml}\n\nEdit instruction from the user:\n${userPrompt}`,
      schema: ResponseSchema,
    });
    return NextResponse.json({ html: result.data.html, source: result.source });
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
