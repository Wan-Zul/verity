import { describe, expect, it } from "vitest";
import { buildDashboard, weekStart } from "../src/server/dashboard";

const now = new Date("2026-12-03T10:00:00Z"); // a Thursday
const app = (id: string, status: string, created: string, extra: Partial<{ deadline: Date; appliedAt: Date }> = {}) => ({
  id,
  company: "Co " + id,
  role: "Role " + id,
  status,
  deadline: extra.deadline ?? null,
  appliedAt: extra.appliedAt ?? null,
  createdAt: new Date(created),
});

describe("buildDashboard", () => {
  it("weekStart is the Monday of the week", () => {
    expect(weekStart(now).toISOString().slice(0, 10)).toBe("2026-11-30");
  });

  it("counts statuses, funnel stages, weekly applications, deadlines and recent jobs", () => {
    const d = buildDashboard(
      [
        app("a", "Saved", "2026-12-01", { deadline: new Date("2026-12-05") }),
        app("b", "Applied", "2026-11-20", { appliedAt: new Date("2026-12-01") }),
        app("c", "Interview", "2026-11-10", { appliedAt: new Date("2026-11-12") }),
        app("d", "Hired", "2026-10-01", { appliedAt: new Date("2026-10-02") }),
        app("e", "Rejected", "2026-11-25", { deadline: new Date("2026-12-04") }),
      ],
      now
    );
    expect(d.total).toBe(5);
    expect(d.counts.Saved).toBe(1);
    expect(d.funnel.map((f) => f.count)).toEqual([4, 2, 1, 1]);
    expect(d.weekly).toHaveLength(12);
    expect(d.weekly.at(-1)).toEqual({ weekStart: "2026-11-30", count: 1 });
    // Rejected jobs are closed, so only the saved job's deadline shows
    expect(d.deadlines.map((x) => x.id)).toEqual(["a"]);
    expect(d.recent[0].id).toBe("a");
  });
});
