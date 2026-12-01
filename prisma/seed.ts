// Seed the demo accounts (run: npx prisma db seed or npx tsx prisma/seed.ts)
// Safe to re-run: existing users keep their password and role (update: {}).
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Seeds run on every deploy; in production they must be explicit opt-in.
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_SEED !== "true") {
    console.log("Seed skipped in production");
    return;
  }

  const isProd = process.env.NODE_ENV === "production";
  const adminPassword =
    process.env.SEED_ADMIN_PASSWORD || (isProd ? undefined : "admin12345");
  const userPassword =
    process.env.SEED_USER_PASSWORD || (isProd ? undefined : "user12345");

  if (!adminPassword || !userPassword) {
    console.log(
      "Seed skipped: set SEED_ADMIN_PASSWORD and SEED_USER_PASSWORD to seed in production"
    );
    return;
  }

  const accounts = [
    {
      email: "admin@example.com",
      name: "Verity Admin",
      password: adminPassword,
      role: "admin",
    },
    {
      email: "user@example.com",
      name: "Verity User",
      password: userPassword,
      role: "user",
    },
  ];

  for (const a of accounts) {
    const passwordHash = await bcrypt.hash(a.password, 12);
    await prisma.user.upsert({
      where: { email: a.email },
      // Existing users keep their password and role.
      update: {},
      create: {
        email: a.email,
        passwordHash,
        name: a.name,
        role: a.role,
        profile: { create: {} },
      },
    });
    console.log(`Seeded ${a.role}: ${a.email}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
