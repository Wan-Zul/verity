import { NextRequest, NextResponse } from "next/server";
import { extractJob } from "@/server/job-extract";
import { FriendlyAIError, RateLimitError } from "@/server/ai/client";
import { getCurrentUser } from "@/server/auth";
import { safeFetchText } from "@/server/safe-fetch";

const MAX_BYTES = 200_000;
const FETCH_TIMEOUT_MS = 6000;
const MAX_TEXT = 20_000;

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
  // Login gate: an unauthenticated caller must never make the server fetch.
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Log in to import a job link." },
      { status: 401 }
    );
  }

  let url = "";
  let text = "";
  try {
    const body = await req.json();
    url = typeof body.url === "string" ? body.url.trim() : "";
    // Ad text the user pasted or read from a screenshot: no fetch needed.
    text = typeof body.text === "string" ? body.text.slice(0, MAX_TEXT).trim() : "";
  } catch {
    /* fall through */
  }

  let pageText = text;
  if (!text) {
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url);
      if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
        throw new Error("bad protocol");
      }
    } catch {
      return NextResponse.json({ error: "Paste a full job link starting with http:// or https://" }, { status: 400 });
    }

    try {
      // Same failure message for every fetch/block result so the error
      // can't be used to scan ports or distinguish blocked URLs.
      pageText = htmlToText(
        await safeFetchText(parsedUrl, {
          timeoutMs: FETCH_TIMEOUT_MS,
          maxBytes: MAX_BYTES,
        })
      );
    } catch {
      return NextResponse.json(
        {
          error:
            "Couldn't open that page. Some job sites (Jobstreet, Indeed) block this. Take a screenshot of the ad and paste it into the job description instead.",
        },
        { status: 502 }
      );
    }
  }

  if (pageText.length < 120) {
    return NextResponse.json(
      {
        error: text
          ? "That's too little text to read. Paste the full job description or a screenshot of the whole ad."
          : "That page had too little text to read. Take a screenshot of the ad and paste it into the job description instead.",
      },
      { status: 422 }
    );
  }

  try {
    const result = await extractJob(user.id, pageText);
    if (result.data.requirements.length === 0) {
      return NextResponse.json(
        { error: "Couldn't find the job's requirements. Paste the full job description or a screenshot of the whole ad." },
        { status: 422 }
      );
    }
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
