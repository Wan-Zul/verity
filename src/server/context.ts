// Shared loaders for AI-feature routes (application + profile items).
import { prisma } from "./db";
import { ProfileItem } from "./cv-parser";

export interface AppWithContext {
  id: string;
  company: string;
  role: string;
  status: string;
  jobRawText: string | null;
}

export async function loadApplication(
  userId: string,
  applicationId: string
): Promise<AppWithContext | null> {
  const app = await prisma.application.findFirst({
    where: { id: applicationId, userId },
  });
  if (!app) return null;
  return {
    id: app.id,
    company: app.company,
    role: app.role,
    status: app.status,
    jobRawText: app.jobRawText,
  };
}

export async function loadProfileItems(userId: string): Promise<ProfileItem[]> {
  const items = await prisma.profileItem.findMany({
    where: { userId },
    orderBy: [{ order: "asc" }],
  });
  return items.map((i) => ({
    id: i.sourceId,
    type: i.type as ProfileItem["type"],
    title: i.title,
    org: i.org ?? "",
    period: i.period ?? "",
    text: i.text,
    bullets: i.bullets,
    skills: i.skills,
  }));
}

export function itemsBlock(items: ProfileItem[]): string {
  return items
    .map(
      (i) =>
        `${i.id} [${i.type}] ${i.title}${i.org ? ` — ${i.org}` : ""}${i.period ? ` (${i.period})` : ""}: ${i.bullets.join(" | ") || i.title}`
    )
    .join("\n");
}
