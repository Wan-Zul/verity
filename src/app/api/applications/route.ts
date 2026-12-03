import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { Application } from "@prisma/client";
import { prisma } from "@/server/db";
import { getCurrentUser } from "@/server/auth";
import { APPLICATION_STATUSES } from "@/server/schemas";
import { loadResumeSource } from "@/server/resume-source";
import { buildResumeDoc, TailoredInput } from "@/lib/resume-doc";

export const dynamic = "force-dynamic";

const day = (d: Date | null) => d?.toISOString().slice(0, 10) ?? null;

function serialize(a: Application) {
  return {
    id: a.id,
    company: a.company,
    role: a.role,
    status: a.status,
    companyEmail: a.companyEmail,
    companyPhone: a.companyPhone,
    companyAddress: a.companyAddress,
    location: a.location,
    jobUrl: a.jobUrl,
    deadline: day(a.deadline),
    appliedAt: day(a.appliedAt),
    followUpAt: day(a.followUpAt),
    notes: a.notes,
    hasResume: a.tailoredCv !== null,
    tailoredAt: a.tailoredAt?.toISOString() ?? null,
    createdAt: a.createdAt.toISOString(),
  };
}

function reminders(a: Application, now: number): string[] {
  const out: string[] = [];
  if (a.deadline) {
    const days = Math.ceil((a.deadline.getTime() - now) / 86_400_000);
    if (days >= 0 && days <= 7) {
      out.push(days === 0 ? "Deadline today" : `Deadline in ${days} day${days > 1 ? "s" : ""}`);
    }
  }
  if (a.followUpAt && a.followUpAt.getTime() <= now && a.status === "Applied") {
    out.push(`Follow up: 7 days since you applied (${day(a.followUpAt)})`);
  }
  return out;
}

// GET /api/applications — the user's applications; ?id= returns one with its
// job text and tailored resume.
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  const id = new URL(req.url).searchParams.get("id");
  if (id) {
    const a = await prisma.application.findFirst({ where: { id, userId: user.id } });
    if (!a) return NextResponse.json({ error: "Job not found." }, { status: 404 });
    // The tailored resume as laid out in the PDF, for the View page preview.
    let resumeDoc = null;
    let hasPhoto = false;
    if (a.tailoredCv) {
      const src = await loadResumeSource(user.id);
      resumeDoc = buildResumeDoc(src.header, src.items, a.tailoredCv as unknown as TailoredInput);
      hasPhoto = src.photo !== null;
    }
    return NextResponse.json({
      resumeDoc,
      hasPhoto,
      application: {
        ...serialize(a),
        jobRawText: a.jobRawText,
        tailoredCv: a.tailoredCv,
        reminders: reminders(a, Date.now()),
      },
    });
  }

  const apps = await prisma.application.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });
  const now = Date.now();
  return NextResponse.json({
    applications: apps.map((a) => ({ ...serialize(a), reminders: reminders(a, now) })),
  });
}

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Deadline must be a date.");
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .optional()
    .transform((v) => (v ? v : null));

const Fields = {
  companyEmail: z
    .string()
    .trim()
    .max(200)
    .nullable()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || z.email().safeParse(v).success, "Enter a valid company email."),
  companyPhone: optionalText(40),
  companyAddress: optionalText(300),
  location: optionalText(120),
  jobUrl: optionalText(1000).refine(
    (v) => v === null || /^https?:\/\//i.test(v),
    "The job link must start with http:// or https://"
  ),
};

const CreateBody = z.object({
  company: z.string().trim().min(1, "Enter the company name.").max(200),
  role: z.string().trim().min(1, "Enter the job position.").max(200),
  status: z.enum(APPLICATION_STATUSES).default("Saved"),
  deadline: date.optional().nullable(),
  notes: z.string().max(2000).optional().default(""),
  jobRawText: z.string().max(20_000).optional().nullable(),
  ...Fields,
});

const firstIssue = (e: unknown) =>
  e instanceof z.ZodError ? e.issues[0]?.message ?? "Check the form and try again." : "Check the form and try again.";

const sentStatuses = new Set(["Applied", "Pending", "Interview", "Offer", "Hired"]);

// POST /api/applications — add one (sets appliedAt + followUpAt once it is sent)
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  let body: z.infer<typeof CreateBody>;
  try {
    body = CreateBody.parse(await req.json());
  } catch (e) {
    return NextResponse.json({ error: firstIssue(e) }, { status: 400 });
  }

  const now = new Date();
  const sent = sentStatuses.has(body.status);
  const app = await prisma.application.create({
    data: {
      userId: user.id,
      company: body.company,
      role: body.role,
      status: body.status,
      companyEmail: body.companyEmail,
      companyPhone: body.companyPhone,
      companyAddress: body.companyAddress,
      location: body.location,
      jobUrl: body.jobUrl,
      deadline: body.deadline ? new Date(body.deadline + "T23:59:59") : null,
      appliedAt: sent ? now : null,
      // 7-day follow-up (SPEC Flow C) while the status is Applied.
      followUpAt: body.status === "Applied" ? new Date(now.getTime() + 7 * 86_400_000) : null,
      notes: body.notes,
      jobRawText: body.jobRawText ?? null,
    },
  });

  return NextResponse.json({ application: serialize(app) }, { status: 201 });
}

const PatchBody = z.object({
  company: z.string().trim().min(1, "Enter the company name.").max(200).optional(),
  role: z.string().trim().min(1, "Enter the job position.").max(200).optional(),
  status: z.enum(APPLICATION_STATUSES).optional(),
  deadline: date.nullable().optional(),
  notes: z.string().max(2000).optional(),
  jobRawText: z.string().max(20_000).nullable().optional(),
  clearFollowUp: z.boolean().optional(),
  companyEmail: Fields.companyEmail,
  companyPhone: Fields.companyPhone,
  companyAddress: Fields.companyAddress,
  location: Fields.location,
  jobUrl: Fields.jobUrl,
});

// PATCH /api/applications?id=… — edit fields; a status change manages appliedAt/followUpAt
export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing job id." }, { status: 400 });

  let raw: Record<string, unknown>;
  let body: z.infer<typeof PatchBody>;
  try {
    raw = await req.json();
    body = PatchBody.parse(raw);
  } catch (e) {
    return NextResponse.json({ error: firstIssue(e) }, { status: 400 });
  }

  const existing = await prisma.application.findFirst({ where: { id, userId: user.id } });
  if (!existing) return NextResponse.json({ error: "Job not found." }, { status: 404 });

  const now = new Date();
  const data: Record<string, unknown> = {};
  if (body.status) {
    data.status = body.status;
    if (sentStatuses.has(body.status) && !existing.appliedAt) {
      data.appliedAt = now;
      if (body.status === "Applied") data.followUpAt = new Date(now.getTime() + 7 * 86_400_000);
    }
  }
  if (body.company !== undefined) data.company = body.company;
  if (body.role !== undefined) data.role = body.role;
  if (body.deadline !== undefined) {
    data.deadline = body.deadline ? new Date(body.deadline + "T23:59:59") : null;
  }
  if (body.notes !== undefined) data.notes = body.notes;
  if (body.jobRawText !== undefined) data.jobRawText = body.jobRawText;
  if (body.clearFollowUp) data.followUpAt = null;
  // optional text fields: only touch the ones the client actually sent
  for (const k of ["companyEmail", "companyPhone", "companyAddress", "location", "jobUrl"] as const) {
    if (k in raw) data[k] = body[k];
  }

  const app = await prisma.application.update({ where: { id }, data });
  return NextResponse.json({ application: serialize(app) });
}

// DELETE /api/applications?id=…
export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing job id." }, { status: 400 });

  const existing = await prisma.application.findFirst({ where: { id, userId: user.id } });
  if (!existing) return NextResponse.json({ error: "Job not found." }, { status: 404 });

  await prisma.application.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
