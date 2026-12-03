import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { MAX_RESUME_BYTES, extractResumeText, sniffResume } from "@/server/resume-text";
import { draftFromParser, draftFromResume } from "@/server/resume-draft";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// POST /api/resume/parse — multipart "file" (PDF or DOCX) → profile draft. Saves nothing.
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  if (Number(req.headers.get("content-length") ?? 0) > MAX_RESUME_BYTES + 64_000) {
    return NextResponse.json({ error: "The resume must be 5 MB or smaller." }, { status: 413 });
  }
  let file: File | null = null;
  try {
    const f = (await req.formData()).get("file");
    file = f instanceof File ? f : null;
  } catch {
    /* handled below */
  }
  if (!file) return NextResponse.json({ error: "Choose your resume file." }, { status: 400 });
  if (file.size > MAX_RESUME_BYTES) {
    return NextResponse.json({ error: "The resume must be 5 MB or smaller." }, { status: 413 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffResume(bytes);
  if (!kind) {
    return NextResponse.json({ error: "Upload a PDF or Word (.docx) file." }, { status: 415 });
  }

  let text = "";
  try {
    text = (await extractResumeText(bytes, kind)).replace(/[ \t]+\n/g, "\n").trim();
  } catch (e) {
    // the file's text is never logged, only why reading it failed
    console.error("resume parse failed:", kind, e instanceof Error ? e.message : e);
    return NextResponse.json(
      { error: "Couldn't read that file. Save it again as a PDF, or fill in the form instead." },
      { status: 422 }
    );
  }
  if (text.length < 200) {
    return NextResponse.json(
      { error: "This file looks like a scanned image, so there's no text to read. Fill in the form instead." },
      { status: 422 }
    );
  }

  try {
    const result = await draftFromResume(user.id, text);
    return NextResponse.json({ draft: result.data, degraded: false });
  } catch {
    // AI down or rate-limited: the plain parser still gives the user a start.
    return NextResponse.json({ draft: draftFromParser(text), degraded: true });
  }
}
