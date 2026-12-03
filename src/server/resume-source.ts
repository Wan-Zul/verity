// Everything a resume needs for one user, read from the database.
import { prisma } from "./db";
import type { ResumeHeaderInput, ResumeItemInput, ResumeSkillGroup } from "@/lib/resume-doc";
import type { ProfileItem as CvItem } from "./cv-parser";

export interface ResumeSource {
  header: ResumeHeaderInput;
  items: ResumeItemInput[];
  photo: { data: Buffer; format: "jpg" | "png" } | null;
}

export async function loadResumeSource(userId: string): Promise<ResumeSource> {
  const [user, profile, items] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { name: true, email: true } }),
    prisma.profile.findUnique({ where: { userId } }),
    prisma.profileItem.findMany({ where: { userId }, orderBy: { order: "asc" } }),
  ]);
  return {
    header: {
      name: user.name,
      headline: profile?.headline,
      email: profile?.email ?? user.email,
      phone: profile?.phone,
      location: profile?.location,
      summary: profile?.summary,
      skillGroups: (profile?.skillGroups as ResumeSkillGroup[] | null) ?? [],
    },
    items: items
      .filter((i) => i.type !== "gap_answer")
      .map((i) => ({ sourceId: i.sourceId, type: i.type, title: i.title, org: i.org, period: i.period, bullets: i.bullets })),
    photo:
      profile?.photo && profile.photoMime
        ? { data: Buffer.from(profile.photo), format: profile.photoMime === "image/png" ? "png" : "jpg" }
        : null,
  };
}

/** Profile items in the shape the AI prompts and honesty gate use (E1, E2…). */
export async function loadProfileItems(userId: string): Promise<CvItem[]> {
  const items = await prisma.profileItem.findMany({ where: { userId }, orderBy: [{ order: "asc" }] });
  return items.map((i) => ({
    id: i.sourceId,
    type: i.type as CvItem["type"],
    title: i.title,
    org: i.org ?? "",
    period: i.period ?? "",
    text: i.text,
    bullets: i.bullets,
    skills: i.skills,
  }));
}
