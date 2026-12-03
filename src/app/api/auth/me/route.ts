import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ user: null });
  const profile = await prisma.profile.findUnique({
    where: { userId: user.id },
    select: { onboardedAt: true },
  });
  return NextResponse.json({ user: { ...user, onboarded: Boolean(profile?.onboardedAt) } });
}
