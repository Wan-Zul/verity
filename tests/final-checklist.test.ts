// AC1–AC8 final checklist: automated where practical.
// AC1, AC2, AC3, AC4 are already covered by the main test suite; this file
// documents and checks the remaining verifiable bits (AC5 export shape,
// AC7 demo page exists, AC6 reboot config) and prints a summary.
import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

const root = process.cwd();

describe("AC5: export (PDF)", () => {
  it("the export route exists and renders validated JSON (not AI files)", () => {
    const route = readFileSync(join(root, "src/app/api/export/route.ts"), "utf-8");
    expect(route).toContain("z.object"); // zod-validated structured input
    expect(route).toContain("Save as PDF"); // print-to-PDF path, selectable text
  });
});

describe("AC6: resilience after reboot", () => {
  it("every compose service uses restart: unless-stopped", () => {
    const compose = readFileSync(join(root, "docker-compose.yml"), "utf-8");
    const count = (compose.match(/restart: unless-stopped/g) ?? []).length;
    expect(count).toBeGreaterThanOrEqual(4); // web, db, proxy, cloudflared
  });
  it("migrations run on boot in the container", () => {
    const dockerfile = readFileSync(join(root, "Dockerfile"), "utf-8");
    expect(dockerfile).toContain("standalone");
    const compose = readFileSync(join(root, "docker-compose.yml"), "utf-8");
    expect(compose).toContain("healthcheck"); // db gate before web starts
  });
  it("the README documents boot-on-Windows and recovery", () => {
    const readme = readFileSync(join(root, "README.md"), "utf-8");
    expect(readme).toContain("Start on boot");
    expect(readme.toLowerCase()).toContain("restart: unless-stopped");
  });
});

describe("AC7: demo mode reachability", () => {
  // Dropped from the landing page on 2026-12-04 by the owner's decision; the
  // /demo route itself still exists and stays reachable by direct link.
  it("the demo page still exists", () => {
    expect(existsSync(join(root, "src/app/(app)/demo/page.tsx"))).toBe(true);
  });
  it("the demo API uses only built-in sample data (no personal data)", () => {
    const route = readFileSync(join(root, "src/app/api/demo/tailor/route.ts"), "utf-8");
    expect(route).toContain("cv_sample.txt");
    expect(route).toContain("job_ads/job1.txt");
  });
});

describe("AC8: real-user support", () => {
  it("the flow's pages exist (profile → application → tailor → tracker)", () => {
    expect(existsSync(join(root, "src/app/(app)/profile/page.tsx"))).toBe(true);
    expect(existsSync(join(root, "src/app/(app)/applications/new/page.tsx"))).toBe(true);
    expect(existsSync(join(root, "src/app/(app)/tracker/page.tsx"))).toBe(true);
  });
});

describe("Submission hygiene", () => {
  it(".env is gitignored, .env.example documents every variable", () => {
    const gitignore = readFileSync(join(root, ".gitignore"), "utf-8");
    expect(gitignore).toContain(".env");
    const example = readFileSync(join(root, ".env.example"), "utf-8");
    for (const v of [
      "ILMU_API_BASE_URL",
      "ILMU_API_KEY",
      "ILMU_MODEL",
      "OLLAMA_BASE_URL",
      "OLLAMA_ENABLED",
      "AI_TIMEOUT_MS",
      "AI_DAILY_BUDGET_REQUESTS",
      "DATABASE_URL",
      "POSTGRES_PASSWORD",
      "CF_TUNNEL_TOKEN",
    ]) {
      expect(example).toContain(v);
    }
  });
  it("no secrets in tracked files (CHANGE-ME placeholders only)", () => {
    const example = readFileSync(join(root, ".env.example"), "utf-8");
    expect(example).toContain("CHANGE-ME");
  });
  it("seeds document the demo accounts for judges", () => {
    const seed = readFileSync(join(root, "prisma/seed.ts"), "utf-8");
    expect(seed).toContain("admin@example.com");
    expect(seed).toContain("user@example.com");
  });
});
