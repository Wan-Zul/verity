import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/server/db";
import { createSession, SESSION_COOKIE, sessionCookieOptions } from "@/server/auth";
import { clientKey } from "@/server/request";
import { checkRateLimit } from "@/server/ai/client";

// Compared against when the email doesn't exist so both paths run bcrypt
// (an attacker must not distinguish real emails by response time).
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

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

  if (!checkRateLimit(`login:${clientKey(req)}`)) {
    return NextResponse.json(
      { error: "Too many attempts. Wait a minute and try again." },
      { status: 429 }
    );
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.email.toLowerCase() },
  });
  const ok = await bcrypt.compare(parsed.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) {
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
