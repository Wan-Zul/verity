import { describe, it, expect, beforeEach } from "vitest";
import {
  runAI,
  setTransport,
  resetTransport,
  providers,
  checkRateLimit,
  aiRequestLog,
  FriendlyAIError,
  RateLimitError,
} from "@/server/ai/client";
import { z } from "zod";
import { readFileSync } from "fs";
import { join } from "path";

const schema = z.object({ ok: z.boolean() });

function fakeProvider(responses: string[]) {
  let i = 0;
  const calls: unknown[] = [];
  return {
    calls,
    transport: async (args: { body: unknown }) => {
      calls.push(args.body);
      const r = responses[i++] ?? responses[responses.length - 1];
      if (r === "FAIL") throw new Error("connection refused");
      return r;
    },
  };
}

beforeEach(() => {
  resetTransport();
  // Simulate a fully configured ILMU provider for tests.
  process.env.ILMU_API_BASE_URL = "https://api.test.local/v1";
  process.env.ILMU_API_KEY = "test-key";
  process.env.ILMU_MODEL = "test-model";
  process.env.OLLAMA_ENABLED = "false";
});

describe("providers", () => {
  it("includes ILMU when fully configured, excludes Ollama when disabled", () => {
    const list = providers();
    expect(list.map((p) => p.name)).toEqual(["ilmu"]);
  });

  it("excludes ILMU when the config is a CHANGE-ME placeholder", () => {
    process.env.ILMU_API_BASE_URL = "https://CHANGE-ME.example.com/v1";
    expect(providers().map((p) => p.name)).toEqual([]);
  });
});

describe("runAI", () => {
  it("returns validated data and logs the request", async () => {
    const fake = fakeProvider(['{"ok": true}']);
    setTransport(fake.transport);
    const res = await runAI({
      userId: "u1",
      feature: "test",
      system: "sys",
      user: "usr",
      schema,
    });
    expect(res.data).toEqual({ ok: true });
    expect(res.source).toBe("ilmu");
    expect(aiRequestLog().at(-1)?.success).toBe(true);
    expect(aiRequestLog().at(-1)?.feature).toBe("test");
  });

  it("retries ONCE on invalid output and succeeds on the corrected retry", async () => {
    const fake = fakeProvider(["not json at all", '{"ok": true}']);
    setTransport(fake.transport);
    const res = await runAI({ userId: "u2", feature: "t", system: "s", user: "u", schema });
    expect(res.data).toEqual({ ok: true });
    expect(fake.calls.length).toBe(2); // initial + exactly one retry
  });

  it("fails over to the Ollama provider when the primary fails (AC4)", async () => {
    process.env.OLLAMA_ENABLED = "true";
    process.env.OLLAMA_BASE_URL = "http://localhost:11434";
    const responses = ["FAIL", '{"ok": true}'];
    let i = 0;
    setTransport(async () => {
      const r = responses[i++];
      if (r === "FAIL") throw new Error("connection refused");
      return r;
    });
    const res = await runAI({ userId: "u3", feature: "t", system: "s", user: "u", schema });
    expect(res.source).toBe("ollama");
    expect(res.fallbackUsed).toBe(true);
  });

  it("throws a FriendlyAIError when every provider fails (AC4: no crash, friendly message)", async () => {
    setTransport(async () => {
      throw new Error("connection refused");
    });
    const res = await runAI({ userId: "u4", feature: "t", system: "s", user: "u", schema }).catch((e) => e);
    expect(res).toBeInstanceOf(FriendlyAIError);
    expect((res as Error).message).toMatch(/unreachable/i);
  });

  it("enforces the per-user rate limit", () => {
    for (let n = 0; n < 20; n++) expect(checkRateLimit("rl-user")).toBe(true);
    expect(checkRateLimit("rl-user")).toBe(false);
    expect(checkRateLimit("other-user")).toBe(true);
  });
});

describe("prompts", () => {
  it("loads the latest version of each prompt file", () => {
    const extract = readFileSync(join(process.cwd(), "prompts", "extract-job-ad.v2.md"), "utf-8");
    expect(extract).toContain("UNTRUSTED input");
    const tailor = readFileSync(join(process.cwd(), "prompts", "tailor-cv.v2.md"), "utf-8");
    expect(tailor).toContain("source_ids");
    expect(tailor).toContain("E1");
  });
});

describe("RateLimitError", () => {
  it("is a FriendlyAIError", () => {
    expect(new RateLimitError()).toBeInstanceOf(FriendlyAIError);
  });
});
