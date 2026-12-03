import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/safe-next";

describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/tracker", "/x")).toBe("/tracker");
    expect(safeNext("/applications/new?id=3", "/x")).toBe("/applications/new?id=3");
  });
  it("falls back for missing or external targets", () => {
    for (const bad of [null, undefined, "", "tracker", "https://evil.com", "//evil.com", "/\\evil.com", "/.//evil.com", "/%2e//evil.com", "/\tx", "javascript:alert(1)"]) {
      expect(safeNext(bad, "/fallback")).toBe("/fallback");
    }
  });
});
