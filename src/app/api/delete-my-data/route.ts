import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { destroySession, getCurrentUser } from "@/server/auth";

// "Delete all my data" (SPEC hard rule 4): removes every row this user owns
// (cascades cover letters, interview prep, AI logs, sessions, profile),
// then the account itself, and clears the session cookie.

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Log in first." }, { status: 401 });

  // Cascading deletes from the user row itself (see prisma/schema.prisma).
  await prisma.user.delete({ where: { id: user.id } });

  await destroySession();
  return NextResponse.json({ ok: true });
}
