import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/server/db";
import { createSession, SESSION_COOKIE, sessionCookieOptions } from "@/server/auth";

const Body = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export async function POST(req: NextRequest) {
  let parsed: z.infer<typeof Body>;
  try {
    parsed = Body.parse(await req.json());
  } catch (e) {
    const msg =
      e instanceof z.ZodError
        ? e.issues[0]?.message ?? "Check the form and try again."
        : "Check the form and try again.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.email.toLowerCase() },
  });
  const valid =
    user && (await bcrypt.compare(parsed.password, user.passwordHash));
  if (!user || !valid) {
    // Same message for unknown email and wrong password (no account probing).
    return NextResponse.json(
      { error: "That email and password don't match. Check and try again." },
      { status: 401 }
    );
  }

  const token = await createSession(user.id);
  const res = NextResponse.json({ user: { id: user.id, email: user.email, name: user.name } });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return res;
}
