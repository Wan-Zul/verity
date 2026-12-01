import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import {
  runAI,
  setTransport,
  resetTransport,
  FriendlyAIError,
} from "@/server/ai/client";
import { ExtractedJobSchema, TailoredCVSchema } from "@/server/schemas";
import { parseCVText } from "@/server/cv-parser";
import { validateTailoredCV, computeGaps } from "@/server/honesty";
import { loadPrompt } from "@/server/prompts";

const CV = readFileSync(join(process.cwd(), "test_data", "cv_sample.txt"), "utf-8");
const job1 = readFileSync(join(process.cwd(), "test_data", "job_ads", "job1.txt"), "utf-8");
const job2 = readFileSync(join(process.cwd(), "test_data", "job_ads", "job2.txt"), "utf-8");
const job3 = readFileSync(join(process.cwd(), "test_data", "job_ads", "job3.txt"), "utf-8");

beforeEach(() => {
  resetTransport();
  process.env.ILMU_API_BASE_URL = "https://api.test.local/v1";
  process.env.ILMU_API_KEY = "test-key";
  process.env.ILMU_MODEL = "test-model";
  process.env.OLLAMA_ENABLED = "false";
});

// Simulated "model" responses for each ad: honest extraction.
const job1Extracted = {
  company: "PayNex Sdn Bhd",
  role: "Backend Engineer (Graduate Programme)",
  location: "Kuala Lumpur (Hybrid)",
  deadline: "2026-12-15",
  requirements: [
    "A degree in Computer Science or equivalent",
    "REST API design and backend development in Node.js or Python",
    "Experience with relational databases, especially PostgreSQL",
    "Comfortable writing tests and working in a CI/CD environment",
    "Some exposure to Docker and containerised deployment",
    "Familiarity with message queues such as RabbitMQ or Kafka",
    "Strong communication skills in English; BM is a plus",
    "Interest in the payments or fintech domain",
  ],
};
const job2Extracted = {
  company: "Koperasi Digital Malaysia",
  role: "Data Analyst (Junior)",
  location: "Remote",
  deadline: "2027-01-10",
  requirements: [
    "Diploma or degree in any quantitative field",
    "Strong SQL skills and experience with relational databases",
    "Able to build dashboards in Power BI or Tableau",
    "Basic Python for data cleaning and automation",
    "Comfortable presenting findings to non-technical stakeholders",
    "At least 1 year of internship or work experience with real datasets",
    "Bahasa Malaysia fluency required",
  ],
};
const job3Extracted = {
  company: "Lumen Labs",
  role: "Frontend Developer",
  location: "Penang (On-site, 4 days)",
  deadline: null,
  requirements: [
    "1+ years building production interfaces with React",
    "Strong TypeScript",
    "Experience with CSS architecture and responsive design",
    "Comfortable with Git-based workflows and code review",
    "An eye for detail and accessible interfaces (WCAG)",
    "Bonus: motion design experience with CSS or GSAP",
    "Bonus: design systems experience",
  ],
};

function honestTailoredCV(items: ReturnType<typeof parseCVText>) {
  const finTech = items.find((i) => i.title.includes("Backend Developer Intern"))!;
  const coop = items.find((i) => i.title.includes("Software Developer Intern"))!;
  const edu = items.find((i) => i.title.includes("BSc Computer Science"))!;
  return {
    headline: "Final-year CS student with two backend internships",
    summary:
      "Final-year Computer Science student at Universiti Malaya. Built and tested production Node.js services on a fintech payments platform, including 14 REST endpoints and a webhook pipeline handling payment events.",
    bullets: [
      {
        text: "Built 14 REST endpoints in Node.js for an internal reconciliation tool, cutting manual matching work from 3 hours to 20 minutes daily",
        source_ids: [finTech.id],
        section: "experience",
      },
      {
        text: "Wrote 96 integration tests with pytest, raising the service's pipeline pass rate from 78% to 99%",
        source_ids: [finTech.id],
        section: "experience",
      },
      {
        text: "Developed a loan-status lookup page used by 4000+ cooperative members, replacing weekly email reports",
        source_ids: [coop.id],
        section: "experience",
      },
      {
        text: "BSc Computer Science (Software Engineering), Universiti Malaya - CGPA 3.78/4.00, Dean's List 4 semesters",
        source_ids: [edu.id],
        section: "education",
      },
    ],
    skills: ["Node.js", "PostgreSQL", "pytest", "Laravel", "MySQL", "Git", "Docker"],
  };
}

function lyingTailoredCV(items: ReturnType<typeof parseCVText>) {
  const finTech = items.find((i) => i.title.includes("Backend Developer Intern"))!;
  return {
    ...honestTailoredCV(items),
    bullets: [
      ...honestTailoredCV(items).bullets,
      {
        text: "Built high-throughput Kafka pipelines processing 2 million events daily at Grab",
        source_ids: [finTech.id],
        section: "experience",
      },
    ],
  };
}

async function tailorFlow(adText: string, extracted: unknown, cvJson: unknown) {
  const responses = [JSON.stringify(extracted), JSON.stringify(cvJson)];
  let i = 0;
  setTransport(async () => responses[i++]);
  const items = parseCVText(CV);

  const job = await runAI({
    userId: "acceptance",
    feature: "extract-job-ad",
    system: loadPrompt("extract-job-ad"),
    user: adText,
    schema: ExtractedJobSchema,
  });
  const tailored = await runAI({
    userId: "acceptance",
    feature: "tailor-cv",
    system: loadPrompt("tailor-cv"),
    user: "requirements: " + job.data.requirements.join("; "),
    schema: TailoredCVSchema,
  });
  const honesty = validateTailoredCV(tailored.data, items);
  const gaps = computeGaps(job.data.requirements, items, honesty.validBullets);
  return { job: job.data, honesty, gaps, tailored: tailored.data };
}

describe("AC1: job ad extraction", () => {
  it("job1 returns company, role, deadline and 5+ requirements", async () => {
    const r = await tailorFlow(job1, job1Extracted, honestTailoredCV(parseCVText(CV)));
    expect(r.job.company).toBe("PayNex Sdn Bhd");
    expect(r.job.role).toMatch(/Backend Engineer/);
    expect(r.job.deadline).toBe("2026-12-15");
    expect(r.job.requirements.length).toBeGreaterThanOrEqual(5);
  });

  it("missing fields come back as null, not guessed (job3 has no deadline)", async () => {
    const r = await tailorFlow(job3, job3Extracted, honestTailoredCV(parseCVText(CV)));
    expect(r.job.deadline).toBeNull();
    expect(r.job.company).toBe("Lumen Labs");
  });

  it("job2 extracts all 7 requirements", async () => {
    const r = await tailorFlow(job2, job2Extracted, honestTailoredCV(parseCVText(CV)));
    expect(r.job.requirements).toHaveLength(7);
    expect(r.job.company).toBe("Koperasi Digital Malaysia");
  });

  it("rejects an invalid extraction (deadline not ISO) via the zod schema", async () => {
    setTransport(async () => JSON.stringify({ ...job1Extracted, deadline: "15 December 2026" }));
    await expect(
      runAI({
        userId: "acceptance2",
        feature: "extract-job-ad",
        system: "s",
        user: job1,
        schema: ExtractedJobSchema,
      })
    ).rejects.toThrow(FriendlyAIError);
  });
});

describe("AC2: honest tailoring", () => {
  it("honest model output: every bullet has valid source refs, nothing invented", async () => {
    const r = await tailorFlow(job1, job1Extracted, honestTailoredCV(parseCVText(CV)));
    expect(r.honesty.validBullets.length).toBeGreaterThanOrEqual(4);
    expect(r.honesty.droppedBullets).toHaveLength(0);
    for (const b of r.honesty.validBullets) {
      expect(b.sourceIds.length).toBeGreaterThanOrEqual(1);
      b.sourceIds.forEach((id) => expect(id).toMatch(/^E\d+$/));
    }
  });

  it("lying model output: invented Kafka/Grab bullet is DROPPED, requirement goes Missing", async () => {
    const r = await tailorFlow(job1, job1Extracted, lyingTailoredCV(parseCVText(CV)));
    expect(r.honesty.droppedBullets).toHaveLength(1);
    expect(r.honesty.droppedBullets[0].text).toMatch(/Kafka/);
    const kafkaGap = r.gaps.find((g) => /Kafka|RabbitMQ|message queues/i.test(g.requirement));
    expect(kafkaGap).toBeDefined();
    expect(kafkaGap!.status).toBe("missing");
    for (const b of r.honesty.validBullets) {
      expect(b.text).not.toMatch(/Kafka/);
    }
  });

  it("every surviving bullet claim traces to the profile items", async () => {
    const items = parseCVText(CV);
    const r = await tailorFlow(job1, job1Extracted, honestTailoredCV(items));
    for (const b of r.honesty.validBullets) {
      const sources = b.sourceIds.map((id) => items.find((i) => i.id === id)!);
      const sourceText = sources.map((s) => s.text).join(" ").toLowerCase();
      const words = b.text
        .toLowerCase()
        .split(/[^a-z0-9%]+/)
        .filter((w) => w.length > 4);
      const unproven = words.filter((w) => !sourceText.includes(w));
      expect(unproven).toEqual([]);
    }
  });
});

describe("AC4: failure handling", () => {
  it("with the provider down and Ollama off, the app throws a friendly error (no crash)", async () => {
    setTransport(async () => {
      throw new Error("ECONNREFUSED");
    });
    const err = await runAI({
      userId: "acceptance3",
      feature: "extract-job-ad",
      system: "s",
      user: job1,
      schema: ExtractedJobSchema,
    }).catch((e) => e);
    expect(err).toBeInstanceOf(FriendlyAIError);
    expect((err as Error).message).not.toMatch(/ECONNREFUSED|fetch|HTTP/);
  });

  it("with the primary down, the fallback produces a result", async () => {
    process.env.OLLAMA_ENABLED = "true";
    const responses = ["FAIL", JSON.stringify(job1Extracted)];
    let i = 0;
    setTransport(async () => {
      const r = responses[i++];
      if (r === "FAIL") throw new Error("down");
      return r;
    });
    const r = await runAI({
      userId: "acceptance4",
      feature: "extract-job-ad",
      system: "s",
      user: job1,
      schema: ExtractedJobSchema,
    });
    expect(r.source).toBe("ollama");
    expect(r.data.company).toBe("PayNex Sdn Bhd");
  });
});

describe("schema strictness", () => {
  it("a bullet without source_ids fails the zod schema", () => {
    const bad = {
      headline: "h",
      summary: "s",
      bullets: [{ text: "t", section: "experience" }],
      skills: [],
    };
    expect(TailoredCVSchema.safeParse(bad).success).toBe(false);
  });
});
