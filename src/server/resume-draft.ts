// Turn an uploaded resume into a profile draft the user reviews before saving.
// The model's output is checked against the resume text so it can't add an
// employer, a skill or a number that the resume never mentions.
import { runAI, AIResult } from "./ai/client";
import { loadPrompt } from "./prompts";
import { ResumeDraft, ResumeDraftSchema } from "./schemas";
import { groundedIn } from "./job-extract";
import { parseCVText } from "./cv-parser";

const digits = (s: string) => s.replace(/\D/g, "");

/** Drop anything the resume text doesn't support. Pure, so it is unit-tested. */
export function groundResumeDraft(d: ResumeDraft, text: string): ResumeDraft {
  const ok = groundedIn(text);
  const keep = (v: string | null) => (v && ok(v) ? v.trim() : null);
  const email = d.email?.trim().toLowerCase() ?? "";
  const phone = digits(d.phone ?? "");
  return {
    name: keep(d.name),
    headline: keep(d.headline),
    email: email && text.toLowerCase().includes(email) ? email : null,
    phone: phone.length >= 7 && digits(text).includes(phone) ? d.phone!.trim() : null,
    location: keep(d.location),
    summary: keep(d.summary),
    skillGroups: d.skillGroups
      .map((g) => ({ category: g.category, items: g.items.filter(ok) }))
      .filter((g) => g.items.length > 0),
    items: d.items
      .filter((i) => ok(i.title))
      .map((i) => ({
        ...i,
        org: i.org && ok(i.org) ? i.org : "",
        period: i.period && ok(i.period) ? i.period : "",
        bullets: i.bullets.filter(ok),
        skills: i.skills.filter(ok),
      })),
  };
}

/** The deterministic parser's result in draft shape (used when the AI is down). */
export function draftFromParser(text: string): ResumeDraft {
  return {
    name: null,
    headline: null,
    email: text.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0]?.toLowerCase() ?? null,
    phone: null,
    location: null,
    summary: null,
    skillGroups: [],
    items: parseCVText(text).map((i) => ({
      type: i.type === "unknown" || i.type === "gap_answer" ? "work" : i.type,
      title: i.title,
      org: i.org,
      period: i.period,
      bullets: i.bullets,
      skills: i.skills,
    })),
  };
}

export async function draftFromResume(userId: string, text: string): Promise<AIResult<ResumeDraft>> {
  const clipped = text.slice(0, 15_000);
  const result = await runAI({
    userId,
    feature: "parse-resume",
    system: loadPrompt("parse-resume"),
    user: `Resume text:\n"""\n${clipped}\n"""`,
    schema: ResumeDraftSchema,
  });
  return { ...result, data: groundResumeDraft(result.data, clipped) };
}
