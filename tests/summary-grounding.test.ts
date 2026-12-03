import { describe, expect, it } from "vitest";
import { groundSummary } from "../src/server/honesty";

const profile =
  "Maintenance Engineering Intern Nestlé Manufacturing Logged and trended equipment downtime for two packing lines. " +
  "Bachelor of Mechanical Engineering with Honours UiTM. Vibration monitor ESP32 accelerometer. Root-cause analysis SolidWorks. Cut changeover from 45 to 30 minutes.";

describe("groundSummary", () => {
  it("drops a sentence that claims fields copied from the job ad", () => {
    const out = groundSummary(
      "Experienced in mechanical, electrical, and chemical engineering. Hands-on experience in root-cause analysis and SolidWorks.",
      profile
    );
    expect(out).toBe("Hands-on experience in root-cause analysis and SolidWorks.");
  });

  it("drops a sentence with a number the profile never mentions", () => {
    expect(groundSummary("Cut changeover from 45 to 20 minutes.", profile)).toBe("");
    expect(groundSummary("Cut changeover from 45 to 30 minutes.", profile)).toBe("Cut changeover from 45 to 30 minutes.");
  });

  it("does not split a sentence at a decimal point", () => {
    const withGpa = `${profile} CGPA 3.62.`;
    expect(groundSummary("Mechanical Engineering graduate (CGPA 3.62). Vibration monitor with ESP32.", withGpa)).toBe(
      "Mechanical Engineering graduate (CGPA 3.62). Vibration monitor with ESP32."
    );
  });

  it("keeps a headline made of profile words", () => {
    expect(groundSummary("Maintenance Engineering Intern, Vibration Monitor", profile)).toBe("Maintenance Engineering Intern, Vibration Monitor");
  });
});
