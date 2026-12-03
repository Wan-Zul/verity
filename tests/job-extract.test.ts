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
  companyEmail: null,
  companyPhone: null,
  companyAddress: null,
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

describe("groundJob contact details", () => {
  const adWithContact = ad + " Send your CV to Careers@Xsolla.com or call +60 3-2711 0000. Office: Menara KL, Jalan Sultan Ismail, Kuala Lumpur.";
  it("keeps contact details printed in the ad", () => {
    const g = groundJob(
      { ...job, companyEmail: "careers@xsolla.com", companyPhone: "+60 3 2711 0000", companyAddress: "Menara KL, Jalan Sultan Ismail, Kuala Lumpur" },
      adWithContact
    );
    expect(g.companyEmail).toBe("careers@xsolla.com");
    expect(g.companyPhone).toBe("+60 3 2711 0000");
    expect(g.companyAddress).toBe("Menara KL, Jalan Sultan Ismail, Kuala Lumpur");
  });
  it("drops invented contact details", () => {
    const g = groundJob(
      { ...job, companyEmail: "hr@xsolla.com", companyPhone: "+60 3 9999 1234", companyAddress: "Bangsar South" },
      adWithContact
    );
    // the invented email is replaced by the one actually printed in the ad
    expect(g.companyEmail).toBe("careers@xsolla.com");
    expect(g.companyPhone).toBeNull();
    expect(g.companyAddress).toBeNull();
  });
  it("finds the email in the ad when the model missed it, and never invents one", () => {
    expect(groundJob({ ...job, companyEmail: null }, adWithContact).companyEmail).toBe("careers@xsolla.com");
    expect(groundJob({ ...job, companyEmail: "hr@xsolla.com" }, ad).companyEmail).toBeNull();
  });
});
