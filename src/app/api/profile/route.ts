import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db";
import { getCurrentUser } from "@/server/auth";
import { parseCVText } from "@/server/cv-parser";

export const dynamic = "force-dynamic";

// GET /api/profile — the user's profile + items
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  const profile = await prisma.profile.findUnique({ where: { userId: user.id } });
  const items = await prisma.profileItem.findMany({
    where: { userId: user.id },
    orderBy: [{ order: "asc" }],
  });
  return NextResponse.json({
    profile: profile ?? null,
    items: items.map((i) => ({
      sourceId: i.sourceId,
      type: i.type,
      title: i.title,
      org: i.org,
      period: i.period,
      bullets: i.bullets,
      skills: i.skills,
    })),
  });
}

const ItemSchema = z.object({
  type: z.enum(["work", "project", "society", "education", "volunteer", "gap_answer"]),
  title: z.string().trim().min(1),
  org: z.string().optional().default(""),
  period: z.string().optional().default(""),
  bullets: z.array(z.string()).default([]),
  skills: z.array(z.string()).default([]),
});

// POST /api/profile — replace all items (review-and-save flow) or parse pasted text
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  let body: { cvText?: string; items?: z.infer<typeof ItemSchema>[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Path A: paste/upload CV text → parse to items for review (not saved yet)
  if (typeof body.cvText === "string") {
    if (body.cvText.trim().length < 50) {
      return NextResponse.json(
        { error: "That text is too short to read as a CV — check the paste." },
        { status: 422 }
      );
    }
    if (body.cvText.length > 100_000) {
      return NextResponse.json({ error: "That CV text is too large." }, { status: 413 });
    }
    const parsed = parseCVText(body.cvText.slice(0, 100_000));
    if (parsed.length === 0) {
      return NextResponse.json(
        { error: "Couldn't find any experience in that text — check the format." },
        { status: 422 }
      );
    }
    return NextResponse.json({
      items: parsed.map((i) => ({
        sourceId: i.id,
        type: i.type,
        title: i.title,
        org: i.org,
        period: i.period,
        bullets: i.bullets,
        skills: i.skills,
      })),
    });
  }

  // Path B: save the reviewed items
  const parsedItems = z.array(ItemSchema).safeParse(body.items);
  if (!parsedItems.success) {
    return NextResponse.json(
      { error: "Some items are incomplete — every item needs a title." },
      { status: 400 }
    );
  }

  await prisma.$transaction([
    prisma.profileItem.deleteMany({ where: { userId: user.id } }),
    ...parsedItems.data.map((item, idx) =>
      prisma.profileItem.create({
        data: {
          userId: user.id,
          sourceId: `E${idx + 1}`,
          type: item.type,
          title: item.title,
          org: item.org,
          period: item.period,
          text: [item.title, item.org, item.period, ...item.bullets].join(" "),
          bullets: item.bullets,
          skills: item.skills,
          order: idx,
        },
      })
    ),
  ]);

  return NextResponse.json({ ok: true, count: parsedItems.data.length });
}
