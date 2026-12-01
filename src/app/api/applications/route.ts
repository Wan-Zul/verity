import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db";
import { getCurrentUser } from "@/server/auth";

export const dynamic = "force-dynamic";

const STATUSES = [
  "Saved", // job added, no tailored CV yet
  "Pending", // tailored CV created, resume not sent yet
  "Applied",
  "Assessment",
  "Interview",
  "Offer",
  "Rejected",
] as const;

function serialize(a: {
  id: string;
  company: string;
  role: string;
  status: string;
  deadline: Date | null;
  appliedAt: Date | null;
  followUpAt: Date | null;
  notes: string;
  cvVersionId: string | null;
  createdAt: Date;
}) {
  return {
    id: a.id,
    company: a.company,
    role: a.role,
    status: a.status,
    deadline: a.deadline?.toISOString().slice(0, 10) ?? null,
    appliedAt: a.appliedAt?.toISOString().slice(0, 10) ?? null,
    followUpAt: a.followUpAt?.toISOString().slice(0, 10) ?? null,
    notes: a.notes,
    cvVersionId: a.cvVersionId,
  };
}

// GET /api/applications — the user's applications + reminder flags
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  const apps = await prisma.application.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  const now = Date.now();
  return NextResponse.json({
    applications: apps.map((a) => {
      const reminders: string[] = [];
      if (a.deadline) {
        const days = Math.ceil((a.deadline.getTime() - now) / 86_400_000);
        if (days >= 0 && days <= 7) {
          reminders.push(days === 0 ? "Deadline today" : `Deadline in ${days} day${days > 1 ? "s" : ""}`);
        }
      }
      if (a.followUpAt && a.followUpAt.getTime() <= now && a.status === "Applied") {
        reminders.push(`Follow up — 7 days since you applied (${a.followUpAt.toISOString().slice(0, 10)})`);
      }
      return { ...serialize(a), reminders };
    }),
  });
}

const CreateBody = z.object({
  company: z.string().trim().min(1, "Enter the company name."),
  role: z.string().trim().min(1, "Enter the job title."),
  status: z.enum(STATUSES).default("Saved"),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Deadline must be a date.")
    .optional()
    .nullable(),
  notes: z.string().max(2000).optional().default(""),
  jobRawText: z.string().max(20_000).optional().nullable(),
});

// POST /api/applications — add one (sets appliedAt + followUpAt when Applied)
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  let body: z.infer<typeof CreateBody>;
  try {
    body = CreateBody.parse(await req.json());
  } catch (e) {
    const msg =
      e instanceof z.ZodError
        ? e.issues[0]?.message ?? "Check the form and try again."
        : "Check the form and try again.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const now = new Date();
  const app = await prisma.application.create({
    data: {
      userId: user.id,
      company: body.company,
      role: body.role,
      status: body.status,
      deadline: body.deadline ? new Date(body.deadline + "T23:59:59") : null,
      appliedAt: body.status === "Applied" ? now : null,
      // 7-day follow-up (SPEC Flow C): set when the status becomes Applied.
      followUpAt: body.status === "Applied" ? new Date(now.getTime() + 7 * 86_400_000) : null,
      notes: body.notes,
      jobRawText: body.jobRawText ?? null,
    },
  });

  return NextResponse.json({ application: serialize(app) }, { status: 201 });
}

const PatchBody = z.object({
  status: z.enum(STATUSES).optional(),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
  notes: z.string().max(2000).optional(),
  cvVersionId: z.string().nullable().optional(),
  clearFollowUp: z.boolean().optional(),
});

// PATCH /api/applications/[id] — status change (manages appliedAt/followUpAt), edits
export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing application id." }, { status: 400 });

  let body: z.infer<typeof PatchBody>;
  try {
    body = PatchBody.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Check the changes and try again." }, { status: 400 });
  }

  const existing = await prisma.application.findFirst({ where: { id, userId: user.id } });
  if (!existing) {
    return NextResponse.json({ error: "Application not found." }, { status: 404 });
  }

  const now = new Date();
  const data: Record<string, unknown> = {};
  if (body.status) {
    data.status = body.status;
    if (body.status === "Applied" && !existing.appliedAt) {
      data.appliedAt = now;
      data.followUpAt = new Date(now.getTime() + 7 * 86_400_000);
    }
  }
  if (body.deadline !== undefined) {
    data.deadline = body.deadline ? new Date(body.deadline + "T23:59:59") : null;
  }
  if (body.notes !== undefined) data.notes = body.notes;
  if (body.cvVersionId !== undefined) data.cvVersionId = body.cvVersionId;
  if (body.clearFollowUp) data.followUpAt = null;

  const app = await prisma.application.update({ where: { id }, data });
  return NextResponse.json({ application: serialize(app) });
}

// DELETE /api/applications?id=…
export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing application id." }, { status: 400 });

  const existing = await prisma.application.findFirst({ where: { id, userId: user.id } });
  if (!existing) {
    return NextResponse.json({ error: "Application not found." }, { status: 404 });
  }

  await prisma.application.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
