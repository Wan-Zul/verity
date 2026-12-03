import { describe, it, expect } from "vitest";
import { sniffImage } from "../src/server/image";
import { sniffResume } from "../src/server/resume-text";
import { groundResumeDraft, draftFromParser } from "../src/server/resume-draft";
import { buildResumeDoc } from "../src/lib/resume-doc";
import { TailoredCVSchema } from "../src/server/schemas";
import { polishFromAI } from "../src/server/resume-generate";
import { buildDashboard, weekStart } from "../src/server/dashboard";
import { renderResumePdf } from "../src/server/resume-pdf";
import { APPLICATION_STATUSES, ResumeDraftSchema } from "../src/server/schemas";
import type { ProfileItem } from "../src/server/cv-parser";

const bytes = (...b: number[]) => new Uint8Array(b);

describe("upload type checks use the file's bytes", () => {
  it("photos: JPEG and PNG only", () => {
    expect(sniffImage(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(sniffImage(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png");
    expect(sniffImage(new TextEncoder().encode("RIFF....WEBP"))).toBeNull();
    expect(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });
  it("resumes: PDF and DOCX only", () => {
    expect(sniffResume(new TextEncoder().encode("%PDF-1.7 ..."))).toBe("pdf");
    const docx = Uint8Array.from([0x50, 0x4b, 3, 4].concat(Array.from(new TextEncoder().encode("....word/document.xml"))));
    expect(sniffResume(docx)).toBe("docx");
    const zip = Uint8Array.from([0x50, 0x4b, 3, 4].concat(Array.from(new TextEncoder().encode("....evil.exe"))));
    expect(sniffResume(zip)).toBeNull();
    expect(sniffResume(new TextEncoder().encode("plain text resume"))).toBeNull();
  });
});

const resumeText = `NUR ALIYAH
Process Engineer (Fresh Graduate)
Temerloh, Pahang · +60 11-2893 2824 · aliyah@example.com
WORK EXPERIENCE
Engineering Intern, Agroz Group, Selangor Aug 2025 - Oct 2025
Built and kept a daily equipment and process data log used by the maintenance team.
SKILLS
Programming: Python, SQL`;

describe("groundResumeDraft", () => {
  it("keeps what the resume says and drops what it doesn't", () => {
    const draft = ResumeDraftSchema.parse({
      name: "Nur Aliyah",
      headline: "Process Engineer (Fresh Graduate)",
      email: "aliyah@example.com",
      phone: "+60 11-2893 2824",
      location: "Temerloh, Pahang",
      summary: null,
      skillGroups: [{ category: "Programming", items: ["Python", "SQL", "Kubernetes"] }],
      items: [
        {
          type: "work",
          title: "Engineering Intern",
          org: "Agroz Group, Selangor",
          period: "Aug 2025 - Oct 2025",
          bullets: [
            "Built and kept a daily equipment and process data log used by the maintenance team.",
            "Cut downtime by 40% across 12 sites.", // invented
          ],
        },
        { type: "work", title: "Senior Engineer at Intel", org: "", period: "", bullets: [] }, // invented
      ],
    });
    const g = groundResumeDraft(draft, resumeText);
    expect(g.email).toBe("aliyah@example.com");
    expect(g.phone).toBe("+60 11-2893 2824");
    expect(g.skillGroups[0].items).toEqual(["Python", "SQL"]);
    expect(g.items).toHaveLength(1);
    expect(g.items[0].bullets).toHaveLength(1);
  });

  it("the plain parser fallback still returns a draft", () => {
    const d = draftFromParser(resumeText);
    expect(d.email).toBe("aliyah@example.com");
    expect(ResumeDraftSchema.safeParse(d).success).toBe(true);
  });
});

const items = [
  { sourceId: "E1", type: "work", title: "Engineering Intern", org: "Agroz Group", period: "2025", bullets: ["Kept a data log."] },
  { sourceId: "E2", type: "project", title: "Smart Irrigation", org: "UniMAP", period: "2026", bullets: ["Cut water use by 70%."] },
  { sourceId: "E3", type: "education", title: "BEng Agricultural Engineering", org: "UniMAP", period: "2026", bullets: [] },
  { sourceId: "E4", type: "award", title: "1st Place, Final Year Festival", org: "UniMAP", period: "2026", bullets: [] },
];
const header = {
  name: "Nur Aliyah",
  headline: "Process Engineer",
  email: "a@example.com",
  phone: "+60 11",
  location: "Penang",
  summary: "Graduate engineer.",
  skillGroups: [{ category: "Programming", items: ["Python", "SQL"] }],
};

describe("buildResumeDoc", () => {
  it("master resume: fresh graduate leads with projects, lists awards", () => {
    const doc = buildResumeDoc(header, items);
    expect(doc.sections.map((s) => s.title)).toEqual(["Projects", "Work experience", "Education", "Awards and leadership"]);
    expect(doc.contact).toEqual(["Penang", "+60 11", "a@example.com"]);
  });

  it("tailored resume: uses tailored text, cited items first, wanted skills first", () => {
    const doc = buildResumeDoc(header, items, {
      headline: "Data Engineer",
      summary: "Tailored summary.",
      bullets: [{ text: "Logged process data daily.", sourceIds: ["E1"] }],
      skills: ["SQL"],
    });
    expect(doc.headline).toBe("Data Engineer");
    expect(doc.summary).toBe("Tailored summary.");
    const work = doc.sections.find((s) => s.title === "Work experience");
    expect(work?.kind === "entries" && work.entries[0].bullets).toEqual(["Logged process data daily."]);
    expect(doc.skillGroups[0].items).toEqual(["SQL", "Python"]);
  });
});

describe("polishFromAI", () => {
  const cvItems: ProfileItem[] = [
    { id: "E1", type: "project", title: "Smart Irrigation", org: "UniMAP", period: "2026", text: "Smart Irrigation UniMAP 2026 Cut water use by 70% on a chilli farm", bullets: ["Cut water use by 70% on a chilli farm"], skills: [] },
  ];
  it("keeps grounded bullets and refuses invented numbers", () => {
    const out = polishFromAI(
      {
        headline: "Process Engineer",
        summary: "Engineer who improved yield by 95%.", // 95 is not in the profile
        items: [{ source_id: "E1", bullets: ["Cut water use by 70% on a chilli farm.", "Saved RM 50000 in water costs."] }],
      },
      cvItems,
      { summary: "Old summary." }
    );
    expect(out.summary).toBe("Old summary.");
    expect(out.items[0].bullets).toEqual(["Cut water use by 70% on a chilli farm."]);
    expect(out.droppedCount).toBe(1);
  });
});

describe("buildDashboard", () => {
  const now = new Date("2026-12-03T10:00:00Z");
  const d = (s: string) => new Date(s);
  const apps = [
    { id: "1", company: "A", role: "r", status: "Applied", deadline: d("2026-12-05"), appliedAt: d("2026-12-01"), createdAt: d("2026-12-01") },
    { id: "2", company: "B", role: "r", status: "Interview", deadline: null, appliedAt: d("2026-11-20"), createdAt: d("2026-11-19") },
    { id: "3", company: "C", role: "r", status: "Hired", deadline: null, appliedAt: d("2026-10-01"), createdAt: d("2026-10-01") },
    { id: "4", company: "D", role: "r", status: "Saved", deadline: d("2026-12-20"), appliedAt: null, createdAt: d("2026-12-02") },
    { id: "5", company: "E", role: "r", status: "Rejected", deadline: d("2026-12-04"), appliedAt: d("2026-11-02"), createdAt: d("2026-11-02") },
  ];
  it("counts, funnel, weekly and deadlines", () => {
    const r = buildDashboard(apps, now);
    expect(r.total).toBe(5);
    expect(r.counts.Applied).toBe(1);
    expect(Object.keys(r.counts)).toEqual([...APPLICATION_STATUSES]);
    expect(r.funnel.map((f) => f.count)).toEqual([4, 2, 1, 1]);
    expect(r.weekly).toHaveLength(12);
    expect(r.weekly[11]).toEqual({ weekStart: "2026-11-30", count: 1 });
    expect(r.weekly.reduce((n, w) => n + w.count, 0)).toBe(4);
    expect(r.deadlines.map((x) => x.id)).toEqual(["1"]); // rejected and far-off ones excluded
    expect(r.recent[0].id).toBe("4");
  });
  it("weeks start on Monday", () => {
    expect(weekStart(new Date("2026-12-06T23:00:00Z")).toISOString().slice(0, 10)).toBe("2026-11-30");
  });
});

describe("resume PDF", () => {
  it("renders a real PDF file", async () => {
    const buf = await renderResumePdf(buildResumeDoc(header, items), null);
    expect(Buffer.from(buf).subarray(0, 5).toString()).toBe("%PDF-");
  }, 30_000);
});

describe("TailoredCVSchema", () => {
  it("keeps a resume whose bullet uses an unknown section, filing it under experience", () => {
    const r = TailoredCVSchema.parse({
      headline: "h",
      summary: "s",
      bullets: [{ text: "t", source_ids: ["E1"], section: "work" }, { text: "u", source_ids: ["E2"], section: "education" }],
      skills: [],
    });
    expect(r.bullets.map((b) => b.section)).toEqual(["experience", "education"]);
  });
});
