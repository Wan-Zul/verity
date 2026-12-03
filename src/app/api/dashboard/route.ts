import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { getCurrentUser } from "@/server/auth";
import { buildDashboard } from "@/server/dashboard";

export const dynamic = "force-dynamic";

// GET /api/dashboard — counts, weekly activity, funnel, deadlines, recent jobs
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });
  const apps = await prisma.application.findMany({
    where: { userId: user.id },
    select: { id: true, company: true, role: true, status: true, deadline: true, appliedAt: true, createdAt: true },
  });
  const profile = await prisma.profile.findUnique({ where: { userId: user.id }, select: { headline: true } });
  const itemCount = await prisma.profileItem.count({ where: { userId: user.id } });
  return NextResponse.json({
    name: user.name,
    headline: profile?.headline ?? null,
    profileItems: itemCount,
    ...buildDashboard(apps),
  });
}
