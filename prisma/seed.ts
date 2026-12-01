// Seed the demo accounts (run: npx prisma db seed or npx tsx prisma/seed.ts)
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const accounts = [
    { email: "admin@example.com", name: "Verity Admin", password: "admin12345", role: "admin" },
    { email: "user@example.com", name: "Verity User", password: "user12345", role: "user" },
  ];

  for (const a of accounts) {
    const passwordHash = await bcrypt.hash(a.password, 12);
    await prisma.user.upsert({
      where: { email: a.email },
      update: { role: a.role, passwordHash, name: a.name },
      create: {
        email: a.email,
        passwordHash,
        name: a.name,
        role: a.role,
        profile: { create: {} },
      },
    });
    console.log(`Seeded ${a.role}: ${a.email} / ${a.password}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
