import { z } from "zod";

// ---- Tracker statuses: the one list the API and UI share ----------------------

export const APPLICATION_STATUSES = [
  "Saved", // added, not sent yet
  "Applied",
  "Pending", // waiting to hear back
  "Interview",
  "Offer",
  "Hired",
  "Rejected",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

// ---- Profile ------------------------------------------------------------------

export const PROFILE_ITEM_TYPES = [
  "work",
  "project",
  "education",
  "certification",
  "award",
  "society",
  "volunteer",
  "gap_answer",
] as const;
export type ProfileItemType = (typeof PROFILE_ITEM_TYPES)[number];

export const SkillGroupSchema = z.object({
  category: z.string().trim().min(1).max(60),
  items: z.array(z.string().trim().min(1).max(120)).max(40),
});
export type SkillGroup = z.infer<typeof SkillGroupSchema>;

const nullableText = (max: number) => z.string().max(max).nullable().optional().default(null);

// What the AI reads out of an uploaded resume (never saved without review).
export const ResumeDraftSchema = z.object({
  name: nullableText(120),
  headline: nullableText(200),
  email: nullableText(200),
  phone: nullableText(40),
  location: nullableText(120),
  summary: nullableText(2000),
  skillGroups: z.array(SkillGroupSchema).max(20).default([]),
  items: z
    .array(
      z.object({
        type: z.enum(PROFILE_ITEM_TYPES),
        title: z.string().min(1).max(300),
        org: z.string().max(300).nullable().optional().default(""),
        period: z.string().max(60).nullable().optional().default(""),
        bullets: z.array(z.string().min(1).max(600)).max(15).default([]),
        skills: z.array(z.string().min(1).max(80)).max(30).default([]),
      })
    )
    .max(40)
    .default([]),
});
export type ResumeDraft = z.infer<typeof ResumeDraftSchema>;

// What the AI writes when asked to polish the master resume.
export const GeneratedResumeSchema = z.object({
  headline: z.string().min(1).max(200),
  summary: z.string().min(1).max(1500),
  items: z.array(
    z.object({
      source_id: z.string().regex(/^E\d+$/),
      bullets: z.array(z.string().min(1).max(600)).max(8),
    })
  ),
});
export type GeneratedResume = z.infer<typeof GeneratedResumeSchema>;

// ---- Job ad extraction (AC1) -------------------------------------------------

export const ExtractedJobSchema = z.object({
  company: z.string().nullable(),
  role: z.string().nullable(),
  location: z.string().nullable(),
  deadline: z
    .string()
    .nullable()
    .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), {
      message: "deadline must be an ISO date (YYYY-MM-DD) or null",
    }),
  requirements: z.array(z.string().min(1)).min(1),
  // contact details, when the ad prints them (older prompt versions omit them)
  companyEmail: z.string().nullable().optional().default(null),
  companyPhone: z.string().nullable().optional().default(null),
  companyAddress: z.string().nullable().optional().default(null),
});
export type ExtractedJob = z.infer<typeof ExtractedJobSchema>;

// ---- Tailored CV (AC2) --------------------------------------------------------

export const TailoredBulletSchema = z.object({
  text: z.string().min(1),
  source_ids: z.array(z.string().regex(/^E\d+$/, "source id must look like E1")),
  // Small models sometimes write "work" or "project" here; anything that isn't
  // education is shown with experience, so don't reject the whole resume for it.
  section: z.enum(["experience", "education"]).catch("experience"),
});

export const TailoredCVSchema = z.object({
  headline: z.string().min(1),
  summary: z.string().min(1),
  bullets: z.array(TailoredBulletSchema),
  skills: z.array(z.string().min(1)),
});
export type TailoredCV = z.infer<typeof TailoredCVSchema>;

// ---- Gap panel ----------------------------------------------------------------

export const GapItemSchema = z.object({
  requirement: z.string(),
  status: z.enum(["matched", "rephrased", "missing"]),
  source_ids: z.array(z.string()),
});
export type GapItem = z.infer<typeof GapItemSchema>;
