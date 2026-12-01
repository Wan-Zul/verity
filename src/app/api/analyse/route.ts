import { NextRequest, NextResponse } from "next/server";
import { readFileSync } from "fs";
import { join } from "path";
import { runAI } from "@/server/ai/client";
import { checkBullets } from "@/server/honesty";
import {
  sampleProfile,
  sampleJobExtracted,
  sampleGapPanel,
  sampleCVVersion,
} from "@/lib/sample-data";

function prompt(name: string): string {
  return readFileSync(join(process.cwd(), "prompts", name), "utf-8");
}

interface ExtractedJob {
  company: string | null;
  role: string | null;
  location: string | null;
  deadline: string | null;
  requirements: string[];
}

function validateJob(data: unknown): ExtractedJob | null {
  if (typeof data !== "object" || data === null) return null;
  const d = data as Record<string, unknown>;
  if (!Array.isArray(d.requirements)) return null;
  const reqs = d.requirements.filter((r): r is string => typeof r === "string");
  if (reqs.length === 0) return null;
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);
  return {
    company: str(d.company),
    role: str(d.role),
    location: str(d.location),
    deadline: str(d.deadline),
    requirements: reqs,
  };
}

interface AIBullet {
  text: string;
  source_item_ids: number[];
  section: string;
}

function validateCV(data: unknown): {
  headline: string;
  summary: string;
  bullets: { text: string; sourceItemIds: number[]; section: "experience" | "education" }[];
  skills: string[];
} | null {
  if (typeof data !== "object" || data === null) return null;
  const d = data as Record<string, unknown>;
  if (typeof d.headline !== "string" || typeof d.summary !== "string") return null;
  if (!Array.isArray(d.bullets) || d.bullets.length === 0) return null;
  const bullets = (d.bullets as AIBullet[])
    .filter((b) => b && typeof b.text === "string" && Array.isArray(b.source_item_ids))
    .map((b) => ({
      text: b.text,
      sourceItemIds: b.source_item_ids.filter((n) => typeof n === "number"),
      section: b.section === "education" ? ("education" as const) : ("experience" as const),
    }));
  if (bullets.length === 0) return null;
  const skills = Array.isArray(d.skills)
    ? d.skills.filter((s): s is string => typeof s === "string")
    : [];
  return { headline: d.headline, summary: d.summary, bullets, skills };
}

// Gap panel is computed deterministically from requirements vs profile, not by the model.
function computeGaps(job: ExtractedJob) {
  const skillsText = sampleProfile.experience
    .flatMap((i) => [i.title, i.org, ...i.skills, ...i.bullets])
    .join(" ")
    .toLowerCase();
  const keyword = (r: string) =>
    r
      .toLowerCase()
      .replace(/[^a-z0-9+#. ]+/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 3 && !["with", "such", "that", "your", "have", "plus", "some", "strong"].includes(w))
      .slice(0, 3);
  return job.requirements.map((requirement) => {
    const kws = keyword(requirement);
    const hit = kws.some((k) => skillsText.includes(k));
    return {
      requirement,
      status: hit ? ("matched" as const) : ("missing" as const),
      sourceItemIds: sampleProfile.experience
        .filter((i) =>
          kws.some((k) =>
            `${i.title} ${i.org} ${i.skills.join(" ")} ${i.bullets.join(" ")}`
              .toLowerCase()
              .includes(k)
          )
        )
        .map((i) => i.id),
    };
  });
}

export async function POST(req: NextRequest) {
  let adText = "";
  try {
    const body = await req.json();
    adText = typeof body.adText === "string" ? body.adText : "";
  } catch {
    /* fall through to empty */
  }
  if (!adText.trim()) {
    return NextResponse.json({ error: "Paste a job ad first." }, { status: 400 });
  }

  try {
    const jobResult = await runAI({
      feature: "extract-job-ad",
      system: prompt("extract-job-ad.v1.md"),
      user: `Job ad:\n"""\n${adText.slice(0, 8000)}\n"""`,
      validate: validateJob,
    });

    const cvResult = await runAI({
      feature: "tailor-cv",
      system: prompt("tailor-cv.v1.md"),
      user: `Job requirements:\n${jobResult.data.requirements.map((r, i) => `${i + 1}. ${r}`).join("\n")}\n\nExperience items (id, title, org, skills, bullets):\n${sampleProfile.experience
        .map(
          (i) =>
            `[${i.id}] ${i.title} at ${i.org} (${i.start}–${i.end}). Skills: ${i.skills.join(", ")}. Bullets: ${i.bullets.join(" | ")}`
        )
        .join("\n")}`,
      validate: validateCV,
    });

    // Honesty gate: bullets without a traceable source never reach the CV.
    const honesty = checkBullets(cvResult.data.bullets, sampleProfile.experience);
    const gaps = computeGaps(jobResult.data);

    return NextResponse.json({
      job: jobResult.data,
      gaps,
      cv: {
        headline: cvResult.data.headline,
        summary: cvResult.data.summary,
        bullets: honesty.validBullets.map((b, i) => ({
          id: `b${i}`,
          ...b,
          section: b.section,
        })),
        flagged: honesty.flaggedBullets,
        skills: cvResult.data.skills,
      },
      ai: {
        source: cvResult.source,
        latencyMs: cvResult.latencyMs,
        fallbackUsed: cvResult.fallbackUsed,
      },
    });
  } catch {
    // AC4: AI down → serve the demo result with a flag, never a crash or blank page.
    return NextResponse.json({
      job: sampleJobExtracted,
      gaps: sampleGapPanel,
      cv: {
        ...sampleCVVersion,
        bullets: sampleCVVersion.bullets.map((b) => ({
          id: b.id,
          text: b.text,
          sourceItemIds: b.sourceItemIds,
          section: b.section,
        })),
        flagged: [],
      },
      ai: { source: "sample-fallback" as const, degraded: true },
    });
  }
}
