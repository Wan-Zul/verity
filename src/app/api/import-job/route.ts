import { NextRequest, NextResponse } from "next/server";
import { runAI, FriendlyAIError, RateLimitError } from "@/server/ai/client";
import { loadPrompt } from "@/server/prompts";
import { ExtractedJobSchema } from "@/server/schemas";

const MAX_BYTES = 200_000;
const FETCH_TIMEOUT_MS = 6000;


function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export async function POST(req: NextRequest) {
  let url = "";
  try {
    const body = await req.json();
    url = typeof body.url === "string" ? body.url.trim() : "";
  } catch {
    /* fall through */
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      throw new Error("bad protocol");
    }
  } catch {
    return NextResponse.json({ error: "Paste a full job link starting with http:// or https://" }, { status: 400 });
  }

  let pageText: string;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    const res = await fetch(parsedUrl, {
      signal: controller.signal,
      headers: { "User-Agent": "VerityJobImport/1.0" },
    });
    clearTimeout(timer);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const buf = await res.arrayBuffer();
    if (buf.byteLength > MAX_BYTES) {
      // Read a prefix only; job details are near the top of most pages.
      pageText = htmlToText(new TextDecoder().decode(buf.slice(0, MAX_BYTES)));
    } else {
      pageText = htmlToText(new TextDecoder().decode(buf));
    }
  } catch {
    return NextResponse.json(
      { error: "Couldn't open that page — paste the job description below instead." },
      { status: 502 }
    );
  }

  if (pageText.length < 120) {
    return NextResponse.json(
      { error: "That page had too little text to read — paste the job description instead." },
      { status: 422 }
    );
  }

  try {
    const result = await runAI({
      userId: "anon:import-job",
      feature: "extract-job-ad",
      system: loadPrompt("extract-job-ad"),
      user: `Job ad page text:\n"""\n${pageText.slice(0, 8000)}\n"""`,
      schema: ExtractedJobSchema,
    });
    return NextResponse.json({ ...result.data, source: result.source });
  } catch (e) {
    if (e instanceof RateLimitError) {
      return NextResponse.json({ error: e.message }, { status: 429 });
    }
    if (e instanceof FriendlyAIError) {
      return NextResponse.json(
        { error: "The AI service is unreachable right now — fill the form manually and try the link again later." },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: "Something went wrong. Try again." }, { status: 500 });
  }
}
