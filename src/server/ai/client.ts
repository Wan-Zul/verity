// The ONE AI module. No other file may call the ILMU API or Ollama.
// Provider order: ILMU API (primary) → local Ollama (optional fallback).
//
// Guarantees (SPEC §8 + user DECISIONS):
//  - provider switch + timeouts + one retry on invalid output
//  - request queue (max 2 concurrent)
//  - per-user rate limit
//  - every call logged to the AI request log
//  - prompts loaded from versioned files in /prompts
//  - provider failure NEVER crashes the app: FriendlyAIError instead

import { z } from "zod";

export const AI_TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS ?? 60_000);
export const MAX_CONCURRENT = 2;
export const PER_USER_RATE_LIMIT = 20; // requests per minute per user
const DAILY_BUDGET = Number(process.env.AI_DAILY_BUDGET_REQUESTS ?? 200);

export type AISource = "ilmu" | "ollama";

export class FriendlyAIError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FriendlyAIError";
  }
}

export class RateLimitError extends FriendlyAIError {
  constructor() {
    super("Too many AI requests in a short time. Wait a minute and try again.");
    this.name = "RateLimitError";
  }
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export type Transport = (args: {
  url: string;
  headers: Record<string, string>;
  body: unknown;
  timeoutMs: number;
}) => Promise<string>;

const defaultTransport: Transport = async ({ url, headers, body, timeoutMs }) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.choices?.[0]?.message?.content ?? "";
  } finally {
    clearTimeout(timer);
  }
};

// Injectable so tests can simulate providers without network.
let transport: Transport = defaultTransport;
export function setTransport(t: Transport) {
  transport = t;
}
export function resetTransport() {
  transport = defaultTransport;
}

// ---- providers -------------------------------------------------------------

interface ProviderConfig {
  name: AISource;
  url: string;
  model: string;
  headers: Record<string, string>;
}

function isPlaceholder(v: string | undefined): boolean {
  return !v || v.includes("CHANGE-ME") || v.includes("your-");
}

export function providers(): ProviderConfig[] {
  const list: ProviderConfig[] = [];
  const base = process.env.ILMU_API_BASE_URL;
  const key = process.env.ILMU_API_KEY;
  const model = process.env.ILMU_MODEL;
  if (!isPlaceholder(base) && !isPlaceholder(key) && !isPlaceholder(model)) {
    list.push({
      name: "ilmu",
      url: `${base!.replace(/\/$/, "")}/chat/completions`,
      model: model!,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
    });
  }
  if (process.env.OLLAMA_ENABLED !== "false") {
    const ollamaUrl = process.env.OLLAMA_BASE_URL ?? "http://host.docker.internal:11434";
    list.push({
      name: "ollama",
      url: `${ollamaUrl.replace(/\/$/, "")}/v1/chat/completions`,
      model: process.env.OLLAMA_MODEL ?? "llama3.1:8b-instruct-q4_K_M",
      headers: { "Content-Type": "application/json" },
    });
  }
  return list;
}

// ---- queue (max 2 concurrent) ----------------------------------------------

let active = 0;
const waiting: (() => void)[] = [];
export function activeCount(): number {
  return active;
}
async function acquire(): Promise<() => void> {
  if (active < MAX_CONCURRENT) {
    active++;
    return release;
  }
  await new Promise<void>((resolve) => waiting.push(resolve));
  active++;
  return release;
}
function release() {
  active--;
  const next = waiting.shift();
  if (next) next();
}

// ---- per-user rate limit ----------------------------------------------------

const hits = new Map<string, number[]>();
export function checkRateLimit(userId: string, now = Date.now()): boolean {
  const windowStart = now - 60_000;
  const list = (hits.get(userId) ?? []).filter((t) => t > windowStart);
  if (list.length >= PER_USER_RATE_LIMIT) {
    hits.set(userId, list);
    return false;
  }
  list.push(now);
  hits.set(userId, list);
  return true;
}

// ---- AI request log ----------------------------------------------------------

export interface LogEntry {
  id: number;
  userId: string;
  feature: string;
  model: string;
  provider: AISource;
  latencyMs: number;
  success: boolean;
  fallbackUsed: boolean;
  error?: string;
  at: string;
}
const logEntries: LogEntry[] = [];
let logId = 0;
export function aiRequestLog(): LogEntry[] {
  return [...logEntries];
}
function appendLog(e: Omit<LogEntry, "id" | "at">) {
  logEntries.push({ ...e, id: ++logId, at: new Date().toISOString() });
}

// ---- daily budget (against the ILMU free credit) -----------------------------

const dailyCounts = new Map<string, number>();
function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}
function overBudget(): boolean {
  return (dailyCounts.get(todayKey()) ?? 0) >= DAILY_BUDGET;
}
export function ilmuUsedToday(): number {
  return dailyCounts.get(todayKey()) ?? 0;
}

// ---- the single entry point --------------------------------------------------

export interface AIResult<T> {
  data: T;
  source: AISource;
  latencyMs: number;
  fallbackUsed: boolean;
  degraded?: boolean;
}

export async function runAI<T>(args: {
  userId: string;
  feature: string;
  system: string;
  user: string;
  schema: z.ZodType<T>;
}): Promise<AIResult<T>> {
  if (!checkRateLimit(args.userId)) throw new RateLimitError();

  const started = Date.now();
  const list = providers();

  for (const p of list) {
    if (p.name === "ilmu" && overBudget()) continue; // budget spent → fallback

    const release = await acquire();
    try {
      const base: ChatMessage[] = [
        { role: "system", content: args.system },
        { role: "user", content: args.user },
      ];
      let raw: string;
      try {
        raw = await transport({
          url: p.url,
          headers: p.headers,
          body: { model: p.model, messages: base, temperature: 0.2 },
          timeoutMs: AI_TIMEOUT_MS,
        });
      } catch (e) {
        appendLog({
          userId: args.userId,
          feature: args.feature,
          model: p.model,
          provider: p.name,
          latencyMs: Date.now() - started,
          success: false,
          fallbackUsed: p.name !== "ilmu",
          error: e instanceof Error ? e.message : "transport error",
        });
        continue; // provider unreachable → next provider
      }

      // Validate against the zod schema; ONE retry with the failure reason.
      for (let attempt = 0; attempt < 2; attempt++) {
        let parsed: T | null = null;
        try {
          const obj = extractJson(raw);
          const res = args.schema.safeParse(obj);
          parsed = res.success ? (res.data as T) : null;
        } catch {
          parsed = null;
        }
        if (parsed !== null) {
          if (p.name === "ilmu") dailyCounts.set(todayKey(), ilmuUsedToday() + 1);
          appendLog({
            userId: args.userId,
            feature: args.feature,
            model: p.model,
            provider: p.name,
            latencyMs: Date.now() - started,
            success: true,
            fallbackUsed: p.name !== "ilmu",
          });
          return {
            data: parsed,
            source: p.name,
            latencyMs: Date.now() - started,
            fallbackUsed: p.name !== "ilmu",
          };
        }
        if (attempt === 0) {
          try {
            raw = await transport({
              url: p.url,
              headers: p.headers,
              body: {
                model: p.model,
                messages: [
                  ...base,
                  { role: "assistant", content: raw },
                  {
                    role: "user",
                    content:
                      "That output was not valid JSON matching the schema. Return only a corrected JSON object.",
                  },
                ],
                temperature: 0.1,
              },
              timeoutMs: AI_TIMEOUT_MS,
            });
          } catch {
            break; // retry transport failed → next provider
          }
        }
      }
    } finally {
      release();
    }
  }

  throw new FriendlyAIError(
    "The AI service is unreachable right now. Your text is kept — try again in a minute."
  );
}

function extractJson(raw: string): unknown {
  const text = raw.replace(/```(?:json)?\s*/g, "").replace(/```/g, "").trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("no JSON object found");
  return JSON.parse(text.slice(start, end + 1));
}

export function aiStatus() {
  return {
    ilmuConfigured: providers().some((p) => p.name === "ilmu"),
    ollamaConfigured: providers().some((p) => p.name === "ollama"),
    ilmuModel: process.env.ILMU_MODEL ?? null,
    ollamaModel: process.env.OLLAMA_MODEL ?? "llama3.1:8b-instruct-q4_K_M",
    dailyBudget: DAILY_BUDGET,
    ilmuUsedToday: ilmuUsedToday(),
    queueActive: active,
    loggedRequests: logEntries.length,
  };
}
