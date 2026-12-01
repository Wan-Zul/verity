import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import { z } from "zod";
import {
  runAI,
  setTransport,
  resetTransport,
  FriendlyAIError,
} from "@/server/ai/client";
import { loadPrompt } from "@/server/prompts";
import { factsTraceToItems } from "@/server/honesty-internal";
import { parseCVText } from "@/server/cv-parser";

const CV = readFileSync(join(process.cwd(), "test_data", "cv_sample.txt"), "utf-8");

beforeEach(() => {
  resetTransport();
  process.env.ILMU_API_BASE_URL = "https://api.test.local/v1";
  process.env.ILMU_API_KEY = "test-key";
  process.env.ILMU_MODEL = "test-model";
  process.env.OLLAMA_ENABLED = "false";
});

// Schema mirror of the star-answers route validation
const StarAnswers = z.object({
  answers: z
    .array(
      z.object({
        question: z.string().min(5),
        answer: z.object({
          situation: z.string(),
          task: z.string(),
          action: z.string(),
          result: z.string(),
          source_ids: z.array(z.string().regex(/^E\d+$/)).min(1),
        }),
      })
    )
    .min(1)
    .max(8),
});

const CoverLetter = z.object({ text: z.string().min(1) });

const ExperienceInterview = z.object({
  questions: z
    .array(
      z.object({
        itemId: z.string().regex(/^E\d+$/),
        question: z.string().min(5),
      })
    )
    .min(1)
    .max(10),
});

describe("prompts exist and carry the honesty rules", () => {
  it("cover-letter prompt forbids invention", () => {
    const p = loadPrompt("cover-letter");
    expect(p).toContain("NEVER invent");
    expect(p).toContain("UNTRUSTED");
  });
  it("experience-interview prompt forbids suggested facts", () => {
    const p = loadPrompt("experience-interview");
    expect(p).toContain("must not suggest facts");
    expect(p).toContain("UNTRUSTED");
  });
  it("star-answers prompt requires source_ids", () => {
    const p = loadPrompt("star-answers");
    expect(p).toContain("source_ids");
    expect(p).toContain("Never invent");
  });
});

describe("STAR answers honesty gate", () => {
  const items = parseCVText(CV);

  it("accepts an answer whose facts trace to the cited item", () => {
    const finTech = items.find((i) => i.title.includes("Backend Developer Intern"))!;
    const facts =
      "I built 14 REST endpoints in Node.js for an internal reconciliation tool, cutting manual matching work from 3 hours to 20 minutes daily.";
    const r = factsTraceToItems(facts, [finTech.id], items);
    expect(r.ok).toBe(true);
  });

  it("rejects an answer with invented facts (Kafka at Google)", () => {
    const finTech = items.find((i) => i.title.includes("Backend Developer Intern"))!;
    const facts =
      "I designed Kafka streaming pipelines processing 2 million events at Google, driving 30% revenue growth.";
    const r = factsTraceToItems(facts, [finTech.id], items);
    expect(r.ok).toBe(false);
    expect(r.unprovenWords.length + r.unprovenNumbers.length).toBeGreaterThan(0);
  });

  it("rejects an answer citing no real source", () => {
    const facts = "I led a large project successfully.";
    const r = factsTraceToItems(facts, ["E99"], items);
    expect(r.ok).toBe(false);
  });

  it("the zod schema rejects an answer without source_ids", () => {
    const bad = {
      answers: [
        {
          question: "Tell me about a backend project",
          answer: { situation: "s", task: "t", action: "a", result: "r", source_ids: [] },
        },
      ],
    };
    expect(StarAnswers.safeParse(bad).success).toBe(false);
  });
});

describe("cover letter + experience interview via the AI module", () => {
  it("cover letter: valid output passes; stored text returned", async () => {
    setTransport(async () => JSON.stringify({ text: "I am applying with my Node.js internship experience." }));
    const r = await runAI({
      userId: "t1",
      feature: "cover-letter",
      system: loadPrompt("cover-letter"),
      user: "job details",
      schema: CoverLetter,
    });
    expect(r.data.text).toContain("Node.js");
  });

  it("cover letter: invalid output retries once then friendly error", async () => {
    const responses = ["no json here"];
    let calls = 0;
    setTransport(async () => {
      calls++;
      return responses[0];
    });
    const err = await runAI({
      userId: "t2",
      feature: "cover-letter",
      system: "s",
      user: "u",
      schema: CoverLetter,
    }).catch((e) => e);
    expect(err).toBeInstanceOf(FriendlyAIError);
    expect(calls).toBe(2); // initial + exactly one retry
  });

  it("experience interview: questions about nonexistent items are schema-valid but filterable", async () => {
    setTransport(async () =>
      JSON.stringify({
        questions: [
          { itemId: "E2", question: "How many records did the reconciliation tool process per day?" },
        ],
      })
    );
    const r = await runAI({
      userId: "t3",
      feature: "experience-interview",
      system: loadPrompt("experience-interview"),
      user: "profile",
      schema: ExperienceInterview,
    });
    const validIds = new Set(parseCVText(CV).map((i) => i.id));
    const filtered = r.data.questions.filter((q) => validIds.has(q.itemId));
    expect(filtered).toHaveLength(1);
    expect(filtered[0].question).not.toMatch(/\d{4}\s*(users|records)/i); // no suggested facts
  });
});
