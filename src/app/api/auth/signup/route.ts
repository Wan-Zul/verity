import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/server/db";
import { createSession, SESSION_COOKIE, sessionCookieOptions } from "@/server/auth";

const Body = z.object({
  name: z.string().trim().min(2, "Enter your name — it goes on your CV."),
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(6, "Passwords are at least 6 characters."),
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

  const email = parsed.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "That email already has an account. Log in instead." },
      { status: 409 }
    );
  }

  const passwordHash = await bcrypt.hash(parsed.password, 12);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      name: parsed.name,
      profile: { create: {} },
    },
  });

  const token = await createSession(user.id);
  const res = NextResponse.json({ user: { id: user.id, email: user.email, name: user.name } });
  res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return res;
}
