import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db";
import { getCurrentUser } from "@/server/auth";

export const dynamic = "force-dynamic";

const Body = z.object({
  headline: z.string().max(200).optional().nullable(),
  summary: z.string().max(2000).optional().nullable(),
  email: z.string().email().optional().nullable(),
  phone: z.string().max(40).optional().nullable(),
  location: z.string().max(100).optional().nullable(),
  age: z.number().int().min(16).max(99).optional().nullable(),
});

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  let parsed: z.infer<typeof Body>;
  try {
    parsed = Body.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Check the fields and try again." }, { status: 400 });
  }

  await prisma.profile.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...parsed },
    update: parsed,
  });

  const profile = await prisma.profile.findUnique({ where: { userId: user.id } });
  return NextResponse.json({ profile });
}
