import { NextRequest, NextResponse } from "next/server";
import { readFileSync } from "fs";
import { join } from "path";
import { runAI } from "@/server/ai/client";

function prompt(name: string): string {
  return readFileSync(join(process.cwd(), "prompts", name), "utf-8");
}

function validateResponse(data: unknown): { html: string } | null {
  if (typeof data !== "object" || data === null) return null;
  const html = (data as Record<string, unknown>).html;
  if (typeof html !== "string" || html.trim().length === 0) return null;
  return { html };
}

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
      feature: "tailor-prompt",
      system: prompt("tailor-prompt.v1.md"),
      user: `Target job: ${jobContext || "not specified"}\n\nCurrent CV document:\n${currentHtml}\n\nEdit instruction from the user:\n${userPrompt}`,
      validate: validateResponse,
    });
    return NextResponse.json({ html: result.data.html, source: result.source });
  } catch {
    return NextResponse.json(
      {
        error:
          "The AI service is unreachable right now. Your document is saved — try again in a minute.",
      },
      { status: 503 }
    );
  }
}
