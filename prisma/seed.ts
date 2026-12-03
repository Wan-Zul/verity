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

  await seedSampleData("user@example.com");
  // The admin account is for operations, not job hunting: skip onboarding.
  await prisma.profile.updateMany({
    where: { user: { email: "admin@example.com" }, onboardedAt: null },
    data: { onboardedAt: new Date() },
  });
}

const DAY = 86_400_000;

// A realistic profile and job hunt for the demo user so every screen has data.
// Only runs when that user has no profile items and no applications yet.
async function seedSampleData(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return;
  const [itemCount, appCount] = await Promise.all([
    prisma.profileItem.count({ where: { userId: user.id } }),
    prisma.application.count({ where: { userId: user.id } }),
  ]);
  if (itemCount > 0 || appCount > 0) return;

  await prisma.user.update({ where: { id: user.id }, data: { name: "Aina Sofea binti Rahman" } });
  await prisma.profile.upsert({
    where: { userId: user.id },
    create: { userId: user.id },
    update: {},
  });
  await prisma.profile.update({
    where: { userId: user.id },
    data: {
      headline: "Mechanical Engineer (Fresh Graduate)",
      email: "aina.sofea@example.com",
      phone: "+60 12-345 6789",
      location: "Shah Alam, Selangor",
      summary:
        "Mechanical Engineering graduate (UiTM, CGPA 3.41) focused on maintenance, reliability and process improvement. During a plant internship, logged and trended equipment downtime and helped cut changeover time on one packing line from 45 to 30 minutes. Final year project built a low-cost vibration monitor with an ESP32 that flagged bearing wear before failure.",
      skillGroups: [
        { category: "Engineering", items: ["Preventive maintenance", "Root-cause analysis", "5S", "Vibration analysis"] },
        { category: "Software", items: ["SolidWorks", "AutoCAD", "Python", "Microsoft Excel"] },
        { category: "Embedded", items: ["ESP32", "Arduino", "Sensor integration"] },
        { category: "Languages", items: ["Malay (native)", "English (professional)"] },
      ],
      onboardedAt: new Date(),
    },
  });

  const items = [
    {
      type: "work",
      title: "Maintenance Engineering Intern",
      org: "Nestlé Manufacturing, Shah Alam",
      period: "Mar 2026 - Aug 2026",
      bullets: [
        "Logged and trended equipment downtime for two packing lines and presented weekly reports to the maintenance lead.",
        "Helped cut changeover time on one packing line from 45 to 30 minutes by standardising the tool layout.",
        "Assisted scheduled preventive maintenance and kept service records for each activity.",
      ],
      skills: ["Preventive maintenance", "Microsoft Excel", "5S"],
    },
    {
      type: "project",
      title: "Low-cost Vibration Monitor for Rotating Equipment",
      org: "Final Year Project, Universiti Teknologi MARA",
      period: "2025 - 2026",
      bullets: [
        "Built a vibration monitor with an ESP32 and accelerometer that flagged bearing wear before failure.",
        "Compared readings against a handheld analyser and documented calibration in the project report.",
      ],
      skills: ["ESP32", "Vibration analysis", "Python"],
    },
    {
      type: "project",
      title: "Conveyor Guard Redesign",
      org: "Machine Design course, UiTM",
      period: "2025",
      bullets: ["Redesigned a conveyor guard in SolidWorks to meet clearance rules and reduce part count from 9 to 6."],
      skills: ["SolidWorks"],
    },
    {
      type: "education",
      title: "Bachelor of Mechanical Engineering with Honours",
      org: "Universiti Teknologi MARA (UiTM) · CGPA 3.41",
      period: "Oct 2022 - Oct 2026",
      bullets: ["Relevant coursework: Machine Design, Thermodynamics, Maintenance Engineering, Control Systems."],
      skills: [],
    },
    {
      type: "certification",
      title: "Certified Occupational Safety and Health Awareness",
      org: "NIOSH Malaysia",
      period: "2025",
      bullets: [],
      skills: [],
    },
    {
      type: "award",
      title: "Dean's List, four semesters",
      org: "Universiti Teknologi MARA",
      period: "2023 - 2026",
      bullets: [],
      skills: [],
    },
    {
      type: "society",
      title: "Treasurer, Mechanical Engineering Society",
      org: "UiTM Shah Alam",
      period: "2024 - 2025",
      bullets: ["Managed a RM 8,000 event budget for the annual engineering week."],
      skills: [],
    },
  ];
  await prisma.$transaction(
    items.map((it, idx) =>
      prisma.profileItem.create({
        data: {
          userId: user.id,
          sourceId: `E${idx + 1}`,
          order: idx,
          text: [it.title, it.org, it.period, ...it.bullets, ...it.skills].join(" "),
          ...it,
        },
      })
    )
  );

  const now = Date.now();
  const ago = (days: number) => new Date(now - days * DAY);
  const ahead = (days: number) => new Date(now + days * DAY);
  const tailored = (headline: string, ids: string[]) => ({
    headline,
    summary:
      "Mechanical Engineering graduate focused on maintenance and reliability. Logged and trended equipment downtime during a plant internship and built an ESP32 vibration monitor that flagged bearing wear.",
    bullets: [
      { text: "Logged and trended equipment downtime for two packing lines and presented weekly reports to the maintenance lead.", sourceIds: [ids[0]] },
      { text: "Built a vibration monitor with an ESP32 and accelerometer that flagged bearing wear before failure.", sourceIds: [ids[1]] },
    ],
    skills: ["Preventive maintenance", "Vibration analysis"],
    gaps: [],
  });

  const apps = [
    { company: "Intel Malaysia", role: "Equipment Engineer", status: "Interview", created: 66, applied: 64, deadline: null, email: "my.careers@intel.example", phone: "+60 4-859 0000", address: "Bayan Lepas Free Industrial Zone, Penang", cv: true },
    { company: "Petronas Chemicals", role: "Graduate Maintenance Engineer", status: "Rejected", created: 60, applied: 58, deadline: null, email: null, phone: null, address: "Kertih, Terengganu", cv: true },
    { company: "Western Digital", role: "Associate Process Engineer", status: "Pending", created: 52, applied: 50, deadline: null, email: "talent@wd.example", phone: null, address: "Batu Kawan, Penang", cv: true },
    { company: "Panasonic Appliances", role: "Production Engineer", status: "Offer", created: 45, applied: 44, deadline: null, email: "hr@panasonic.example", phone: "+60 3-5891 3000", address: "Shah Alam, Selangor", cv: true },
    { company: "Top Glove", role: "Facilities Engineer", status: "Applied", created: 38, applied: 37, deadline: null, email: null, phone: null, address: "Klang, Selangor", cv: false },
    { company: "Vitrox", role: "Mechanical Design Engineer", status: "Interview", created: 31, applied: 30, deadline: null, email: "careers@vitrox.example", phone: "+60 4-545 9988", address: "Batu Kawan, Penang", cv: true },
    { company: "Infineon Technologies", role: "Reliability Engineer", status: "Applied", created: 24, applied: 23, deadline: null, email: null, phone: null, address: "Melaka", cv: true },
    { company: "Sime Darby Plantation", role: "Mill Engineer Trainee", status: "Rejected", created: 21, applied: 20, deadline: null, email: null, phone: null, address: "Pulau Carey, Selangor", cv: false },
    { company: "Proton", role: "Manufacturing Engineer", status: "Pending", created: 16, applied: 15, deadline: null, email: "recruit@proton.example", phone: null, address: "Tanjung Malim, Perak", cv: true },
    { company: "Dyson Malaysia", role: "Graduate Engineer", status: "Hired", created: 70, applied: 69, deadline: null, email: "graduates@dyson.example", phone: null, address: "Senai, Johor", cv: true },
    { company: "Bosch", role: "Maintenance Engineer", status: "Applied", created: 9, applied: 8, deadline: ahead(3), email: null, phone: "+60 4-638 3000", address: "Bayan Lepas, Penang", cv: true },
    { company: "Flex", role: "Process Engineer", status: "Applied", created: 5, applied: 4, deadline: ahead(6), email: "jobs@flex.example", phone: null, address: "Senai, Johor", cv: false },
    { company: "Micron", role: "Equipment Engineer", status: "Saved", created: 2, applied: null, deadline: ahead(2), email: null, phone: null, address: "Batu Kawan, Penang", cv: false },
    { company: "Texas Instruments", role: "Test Engineer", status: "Saved", created: 1, applied: null, deadline: ahead(12), email: null, phone: null, address: "Kuala Lumpur", cv: false },
  ];
  for (const a of apps) {
    await prisma.application.create({
      data: {
        userId: user.id,
        company: a.company,
        role: a.role,
        status: a.status,
        companyEmail: a.email,
        companyPhone: a.phone,
        companyAddress: a.address,
        deadline: a.deadline,
        appliedAt: a.applied === null ? null : ago(a.applied),
        createdAt: ago(a.created),
        jobRawText: `${a.role} at ${a.company}. Requirements: degree in mechanical engineering, preventive maintenance, root-cause analysis, good English.`,
        tailoredCv: a.cv ? tailored(a.role, ["E1", "E2"]) : undefined,
        tailoredAt: a.cv ? ago(a.created) : null,
      },
    });
  }
  console.log(`Seeded sample profile and ${apps.length} jobs for ${email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
