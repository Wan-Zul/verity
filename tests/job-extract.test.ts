import { describe, it, expect } from "vitest";
import { groundJob } from "../src/server/job-extract";

// From a real Lever ad where qwen2.5:3b invented generic requirements.
const ad = `Xsolla Junior Business Development Manager, South East Asia (SEA) Kuala Lumpur
QUALIFICATIONS Required Bachelor's degree from a four-year university. 3–4 years of experience
in business development in the gaming industry. Excellent English communication skills, both
written and verbal. Strong negotiation skills and experience closing deals.`;

const job = {
  company: "Xsolla",
  role: "Junior Business Development Manager, South East Asia (SEA)",
  location: "Kuala Lumpur",
  deadline: null,
  requirements: [
    "3–4 years of experience in business development in the gaming industry",
    "Strong negotiation skills",
    "Excellent English communication skill", // singular of "skills": kept
    "Bachelor's degree in Business Administration", // invented field
    "5 years of experience in business development", // wrong number
  ],
};

describe("groundJob", () => {
  it("keeps only requirements whose words and numbers are in the ad", () => {
    expect(groundJob(job, ad).requirements).toEqual([
      "3–4 years of experience in business development in the gaming industry",
      "Strong negotiation skills",
      "Excellent English communication skill",
    ]);
  });

  it("clears header fields the ad does not support", () => {
    const g = groundJob({ ...job, company: "Xsolla Gaming Ltd", location: "Penang" }, ad);
    expect(g.company).toBeNull();
    expect(g.location).toBeNull();
    expect(g.role).toBe(job.role);
  });
});
