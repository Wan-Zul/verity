import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { getCurrentUser } from "@/server/auth";

export const dynamic = "force-dynamic";

// POST /api/profile/complete — finish onboarding (needs at least one profile item)
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  const count = await prisma.profileItem.count({ where: { userId: user.id } });
  if (count === 0) {
    return NextResponse.json(
      { error: "Add at least one experience, project or education entry first." },
      { status: 422 }
    );
  }
  await prisma.profile.upsert({
    where: { userId: user.id },
    create: { userId: user.id, onboardedAt: new Date() },
    update: { onboardedAt: new Date() },
  });
  return NextResponse.json({ ok: true });
}
