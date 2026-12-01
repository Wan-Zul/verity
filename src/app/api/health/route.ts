import { NextResponse } from "next/server";
import { aiStatus } from "@/server/ai/client";

export async function GET() {
  const s = aiStatus();
  const rows = [
    { service: "Web app", detail: "running" },
    {
      service: "AI provider (primary)",
      detail: s.ilmuConfigured ? `Ilmu Chat API, model ${s.ilmuModel}` : "not configured",
      state: s.ilmuConfigured ? "up" : "down",
    },
    {
      service: "AI provider (fallback)",
      detail: `Ollama at ${s.ollamaUrl}, model ${s.ollamaModel}`,
      state: s.ollamaConfigured ? "up" : "down",
    },
    {
      service: "AI budget",
      detail: `${s.ilmuUsedToday} of ${s.dailyBudget} Ilmu requests used today`,
    },
    { service: "AI queue", detail: `${s.queueActive} active (max 2 concurrent)` },
  ];
  return NextResponse.json(rows);
}
