// The single AI gateway. No other module may call the Ilmu API or Ollama directly.
// Provider order: Ilmu Chat API (primary) → local Ollama (fallback), per SPEC §8.

const ILMU_API_BASE_URL = process.env.ILMU_API_BASE_URL ?? "";
const ILMU_API_KEY = process.env.ILMU_API_KEY ?? "";
const ILMU_MODEL = process.env.ILMU_MODEL ?? "";
const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL ?? "http://host.docker.internal:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? "llama3.1:8b-instruct-q4_K_M";
const REQUEST_TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS ?? 60_000);
const MAX_CONCURRENT = 2;
const DAILY_BUDGET = Number(process.env.AI_DAILY_BUDGET_REQUESTS ?? 200);

export type AISource = "ilmu" | "ollama";

export interface AIResult<T> {
  data: T;
  source: AISource;
  latencyMs: number;
  fallbackUsed: boolean;
}

export class FriendlyAIError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FriendlyAIError";
  }
}

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface ProviderConfig {
  name: AISource;
  url: string;
  model: string;
  headers: Record<string, string>;
}

function providers(): ProviderConfig[] {
  const list: ProviderConfig[] = [];
  if (ILMU_API_BASE_URL && ILMU_API_KEY && ILMU_MODEL) {
    list.push({
      name: "ilmu",
      url: `${ILMU_API_BASE_URL.replace(/\/$/, "")}/chat/completions`,
      model: ILMU_MODEL,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ILMU_API_KEY}`,
      },
    });
  }
  if (process.env.OLLAMA_ENABLED !== "false") {
    list.push({
      name: "ollama",
      url: `${OLLAMA_BASE_URL.replace(/\/$/, "")}/v1/chat/completions`,
      model: OLLAMA_MODEL,
      headers: { "Content-Type": "application/json" },
    });
  }
  return list;
}

// Minimal FIFO queue with a concurrency cap of 2.
let active = 0;
const waiting: (() => void)[] = [];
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

// Daily request budget against the free credit (in-memory; DB-backed in the full build).
const dailyCounts = new Map<string, { ilmu: number; ollama: number }>();
function todayKey() {
  return new Date().toISOString().slice(0, 10);
}
function overBudget(): boolean {
  return (dailyCounts.get(todayKey())?.ilmu ?? 0) >= DAILY_BUDGET;
}

export async function isAvailable(): Promise<{ name: AISource; ok: boolean }[]> {
  return providers().map((p) => ({ name: p.name, ok: true }));
}

async function callProvider(
  p: ProviderConfig,
  messages: ChatMessage[],
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(p.url, {
      method: "POST",
      headers: p.headers,
      signal: controller.signal,
      body: JSON.stringify({
        model: p.model,
        messages,
        temperature: 0.2,
        response_format: p.name === "ilmu" ? { type: "json_object" } : undefined,
      }),
    });
    if (!res.ok) throw new Error(`${p.name} HTTP ${res.status}`);
    const json = await res.json();
    return json.choices?.[0]?.message?.content ?? "";
  } finally {
    clearTimeout(timer);
  }
}

function extractJson(raw: string): unknown {
  // Strip markdown fences if the model wrapped the JSON.
  const text = raw.replace(/```(?:json)?\s*/g, "").replace(/```/g, "").trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("no JSON object found");
  return JSON.parse(text.slice(start, end + 1));
}

export async function runAI<T>(args: {
  feature: string;
  system: string;
  user: string;
  validate: (data: unknown) => T | null;
}): Promise<AIResult<T>> {
  const started = Date.now();
  const available = providers();

  for (const p of available) {
    if (p.name === "ilmu" && overBudget()) continue; // budget spent → go to fallback

    const release = await acquire();
    try {
      const base: ChatMessage[] = [
        { role: "system", content: args.system },
        { role: "user", content: args.user },
      ];
      let raw: string;
      try {
        raw = await callProvider(p, base);
      } catch {
        continue; // provider unreachable → try the next
      }

      // Validate; one retry with the failure reason appended.
      for (let attempt = 0; attempt < 2; attempt++) {
        let parsed: T | null = null;
        try {
          parsed = args.validate(extractJson(raw));
        } catch {
          parsed = null;
        }
        if (parsed !== null) {
          const day = dailyCounts.get(todayKey()) ?? { ilmu: 0, ollama: 0 };
          day[p.name]++;
          dailyCounts.set(todayKey(), day);
          return {
            data: parsed,
            source: p.name,
            latencyMs: Date.now() - started,
            fallbackUsed: p.name !== "ilmu",
          };
        }
        if (attempt === 0) {
          const retry: ChatMessage[] = [
            ...base,
            { role: "assistant", content: raw },
            {
              role: "user",
              content:
                "That output was not valid JSON matching the schema. Return only a corrected JSON object.",
            },
          ];
          try {
            raw = await callProvider(p, retry);
          } catch {
            break;
          }
        }
      }
    } finally {
      release();
    }
  }

  throw new FriendlyAIError(
    "The AI service is unreachable right now. Your work is saved — try again in a minute."
  );
}

export function aiStatus() {
  return {
    ilmuConfigured: Boolean(ILMU_API_BASE_URL && ILMU_API_KEY && ILMU_MODEL),
    ollamaConfigured: process.env.OLLAMA_ENABLED !== "false",
    ollamaUrl: OLLAMA_BASE_URL,
    ilmuModel: ILMU_MODEL || null,
    ollamaModel: OLLAMA_MODEL,
    dailyBudget: DAILY_BUDGET,
    ilmuUsedToday: dailyCounts.get(todayKey())?.ilmu ?? 0,
    queueActive: active,
  };
}
