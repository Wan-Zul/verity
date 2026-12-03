import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { getCurrentUser } from "@/server/auth";
import { loadResumeSource } from "@/server/resume-source";
import { renderResumePdf } from "@/server/resume-pdf";
import { buildResumeDoc, TailoredInput } from "@/lib/resume-doc";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Safe for a Content-Disposition filename on every OS.
const NOT_SAFE = new RegExp("[^\\p{L}\\p{N} ._-]+", "gu");
const fileSafe = (s: string) => s.replace(NOT_SAFE, " ").replace(/\s+/g, " ").trim().slice(0, 120);

// GET /api/resume/pdf[?applicationId=] — the master resume, or the one tailored to a job
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  const applicationId = new URL(req.url).searchParams.get("applicationId");
  let tailored: TailoredInput | null = null;
  let suffix = "";
  if (applicationId) {
    const app = await prisma.application.findFirst({
      where: { id: applicationId, userId: user.id },
      select: { tailoredCv: true, company: true, role: true },
    });
    if (!app) return NextResponse.json({ error: "Job not found." }, { status: 404 });
    if (!app.tailoredCv) {
      return NextResponse.json({ error: "Tailor your resume to this job first." }, { status: 404 });
    }
    tailored = app.tailoredCv as unknown as TailoredInput;
    suffix = ` ${app.company} ${app.role}`;
  }

  const src = await loadResumeSource(user.id);
  if (src.items.length === 0) {
    return NextResponse.json({ error: "Your profile is empty. Finish your profile first." }, { status: 422 });
  }
  const doc = buildResumeDoc(src.header, src.items, tailored);
  const pdf = await renderResumePdf(doc, src.photo);
  const name = fileSafe(`${doc.name} CV${suffix}`) || "Resume";
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${name}.pdf"; filename*=UTF-8''${encodeURIComponent(name)}.pdf`,
      "Cache-Control": "private, no-store",
    },
  });
}
