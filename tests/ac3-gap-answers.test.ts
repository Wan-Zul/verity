import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import { parseCVText, ProfileItem } from "@/server/cv-parser";
import { validateTailoredCV, computeGaps } from "@/server/honesty";

// AC3: when the user answers a Missing item with real detail, the answer
// becomes a gap_answer profile item; a bullet built from it passes the
// honesty gate and the requirement moves out of Missing. When skipped,
// it stays Missing.

const CV = readFileSync(join(process.cwd(), "test_data", "cv_sample.txt"), "utf-8");
const items = parseCVText(CV);

const KAFKA_REQ = "Familiarity with message queues such as RabbitMQ or Kafka";
const ANSWER = "I set up RabbitMQ in my internship to buffer webhook events, handling about 5000 messages a day with a retry queue.";

describe("AC3: gap answers", () => {
  it("Kafka requirement is Missing before any answer", () => {
    const gaps = computeGaps([KAFKA_REQ], items, []);
    expect(gaps[0].status).toBe("missing");
  });

  it("an answered gap becomes a gap_answer item; a bullet from it passes the honesty gate", () => {
    const gapItem: ProfileItem = {
      id: `E${items.length + 1}`,
      type: "gap_answer",
      title: KAFKA_REQ,
      org: "Your answer",
      period: "",
      text: `${KAFKA_REQ} ${ANSWER}`,
      bullets: [ANSWER],
      skills: [],
    };
    const allItems = [...items, gapItem];

    // The CV the model would write from the answer:
    const cv = {
      headline: "Final-year CS student with backend internships",
      summary: "Node.js and PostgreSQL experience from two internships.",
      bullets: [
        {
          text: "Set up RabbitMQ to buffer webhook events, handling about 5000 messages a day with a retry queue",
          source_ids: [gapItem.id],
          section: "experience" as const,
        },
      ],
      skills: [],
    };

    const honesty = validateTailoredCV(cv, allItems);
    expect(honesty.validBullets).toHaveLength(1);
    expect(honesty.droppedBullets).toHaveLength(0);

    // And the requirement is no longer Missing:
    const gaps = computeGaps([KAFKA_REQ], allItems, honesty.validBullets);
    expect(gaps[0].status).not.toBe("missing");
    expect(gaps[0].sourceIds).toContain(gapItem.id);
  });

  it("a skipped answer stays Missing (never written into the CV)", () => {
    const gaps = computeGaps([KAFKA_REQ], items, []);
    expect(gaps[0].status).toBe("missing");
    expect(gaps[0].sourceIds).toEqual([]);
  });
});
