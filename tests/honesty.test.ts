import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import { parseCVText } from "@/server/cv-parser";
import { validateTailoredCV, computeGaps } from "@/server/honesty";
import { TailoredCV } from "@/server/schemas";

const CV = readFileSync(
  join(process.cwd(), "test_data", "cv_sample.txt"),
  "utf-8"
);

describe("cv-parser", () => {
  it("parses the sample CV into numbered items E1..En", () => {
    const items = parseCVText(CV);
    expect(items.length).toBeGreaterThanOrEqual(4);
    expect(items[0].id).toBe("E1");
    items.forEach((i) => expect(i.id).toMatch(/^E\d+$/));
    expect(items.some((i) => i.title.includes("Backend Developer Intern"))).toBe(true);
    expect(items.some((i) => i.title.includes("Peer Tutor"))).toBe(true);
    expect(items.some((i) => i.text.includes("Universiti Malaya"))).toBe(true);
  });

  it("extracts skills from the items", () => {
    const items = parseCVText(CV);
    const allSkills = items.flatMap((i) => i.skills);
    expect(allSkills).toContain("Node.js");
    expect(allSkills).toContain("PostgreSQL");
  });
});

describe("validateTailoredCV — the honesty gate (AC2)", () => {
  const items = parseCVText(CV);

  const cv = (bullets: TailoredCV["bullets"]): TailoredCV => ({
    headline: "Final-year CS student with backend internships",
    summary: "Node.js and PostgreSQL experience from two internships.",
    bullets,
    skills: ["Node.js", "PostgreSQL"],
  });

  it("keeps a bullet that cites real source IDs and real facts", () => {
    const finTech = items.find((i) => i.title.includes("Backend Developer Intern"))!;
    const r = validateTailoredCV(
      cv([
        {
          text: "Built 14 REST endpoints in Node.js for an internal reconciliation tool",
          source_ids: [finTech.id],
          section: "experience",
        },
      ]),
      items
    );
    expect(r.validBullets).toHaveLength(1);
    expect(r.droppedBullets).toHaveLength(0);
    expect(r.validatedSkills).toContain("Node.js");
  });

  it("DROPS a bullet citing a source ID that does not exist", () => {
    const r = validateTailoredCV(
      cv([
        {
          text: "Built REST endpoints in Node.js",
          source_ids: ["E99"],
          section: "experience",
        },
      ]),
      items
    );
    expect(r.validBullets).toHaveLength(0);
    expect(r.droppedBullets[0].reason).toMatch(/don't exist/);
  });

  it("DROPS a bullet with no source IDs", () => {
    const r = validateTailoredCV(
      cv([{ text: "Led a team of engineers", source_ids: [], section: "experience" }]),
      items
    );
    expect(r.validBullets).toHaveLength(0);
    expect(r.droppedBullets[0].reason).toMatch(/No source reference/);
  });

  it("DROPS a bullet claiming a skill the profile does not contain (Kafka)", () => {
    const finTech = items.find((i) => i.title.includes("Backend Developer Intern"))!;
    const r = validateTailoredCV(
      cv([
        {
          text: "Designed high-throughput Kafka pipelines for event streaming",
          source_ids: [finTech.id],
          section: "experience",
        },
      ]),
      items
    );
    expect(r.validBullets).toHaveLength(0);
    expect(r.droppedBullets[0].reason).toMatch(/kafka/i);
  });

  it("DROPS a bullet with an invented number (never in the profile)", () => {
    const finTech = items.find((i) => i.title.includes("Backend Developer Intern"))!;
    const r = validateTailoredCV(
      cv([
        {
          text: "Wrote 500 integration tests with pytest",
          source_ids: [finTech.id],
          section: "experience",
        },
      ]),
      items
    );
    expect(r.validBullets).toHaveLength(0);
    expect(r.droppedBullets[0].reason).toMatch(/500/);
  });

  it("DROPS a bullet naming an employer not in the profile (Google)", () => {
    const finTech = items.find((i) => i.title.includes("Backend Developer Intern"))!;
    const r = validateTailoredCV(
      cv([
        {
          text: "Interned at Google building search infrastructure",
          source_ids: [finTech.id],
          section: "experience",
        },
      ]),
      items
    );
    expect(r.validBullets).toHaveLength(0);
    expect(r.droppedBullets[0].reason).toMatch(/google/i);
  });

  it("filters skills not present in the profile", () => {
    const r = validateTailoredCV(
      cv([]),
      items
    );
    const cv2 = { ...cv([]), skills: ["Node.js", "Kubernetes"] };
    const r2 = validateTailoredCV(cv2, items);
    expect(r2.validatedSkills).toContain("Node.js");
    expect(r2.validatedSkills).not.toContain("Kubernetes");
    void r;
  });
});

describe("computeGaps — missing requirements never in the CV (AC2)", () => {
  const items = parseCVText(CV);
  const finTech = items.find((i) => i.title.includes("Backend Developer Intern"))!;

  it("marks a covered requirement matched with the bullet's source", () => {
    const valid = [
      {
        text: "Built REST endpoints in Node.js with PostgreSQL",
        sourceIds: [finTech.id],
        section: "experience" as const,
      },
    ];
    const gaps = computeGaps(
      ["Backend development in Node.js", "Familiarity with Kafka message queues"],
      items,
      valid
    );
    expect(gaps[0].status).toBe("matched");
    expect(gaps[0].sourceIds).toContain(finTech.id);
    expect(gaps[1].status).toBe("missing");
  });

  it("marks requirements covered only by profile items (not bullets) as rephrased", () => {
    const gaps = computeGaps(["Comfortable with Git workflows"], items, []);
    // Git appears in the profile items
    expect(gaps[0].status).toBe("rephrased");
    expect(gaps[0].sourceIds.length).toBeGreaterThan(0);
  });
});
