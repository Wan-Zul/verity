import { z } from "zod";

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
});
export type ExtractedJob = z.infer<typeof ExtractedJobSchema>;

// ---- Tailored CV (AC2) --------------------------------------------------------

export const TailoredBulletSchema = z.object({
  text: z.string().min(1),
  source_ids: z.array(z.string().regex(/^E\d+$/, "source id must look like E1")),
  section: z.enum(["experience", "education"]),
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
