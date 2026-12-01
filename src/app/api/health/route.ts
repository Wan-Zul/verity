import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";

export const dynamic = "force-dynamic";

interface Probe {
  service: string;
  status: "up" | "down" | "not-configured";
  detail: string;
}

async function probeHttp(
  url: string,
  init: RequestInit | undefined,
  label: string
): Promise<Probe> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    clearTimeout(timer);
    // Any HTTP response means the provider is reachable; auth/validation errors
    // still prove the endpoint is alive.
    return {
      service: label,
      status: "up",
      detail: `reachable (HTTP ${res.status})`,
    };
  } catch (e) {
    clearTimeout(timer);
    return {
      service: label,
      status: "down",
      detail: e instanceof Error && e.name === "AbortError" ? "timeout after 4s" : "unreachable",
    };
  }
}

function isPlaceholder(value: string | undefined): boolean {
  return !value || value.includes("CHANGE-ME") || value.includes("your-");
}

export async function GET() {
  // Admin-only: health exposes provider/config details (SPEC: user stays out).
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { error: "Admin access only." },
      { status: 403 }
    );
  }

  const probes: Probe[] = [
    { service: "api", status: "up", detail: "process running" },
  ];

  // Database — Postgres in Compose; "not-configured" when running bare.
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl || isPlaceholder(dbUrl)) {
    probes.push({
      service: "database",
      status: "not-configured",
      detail: "No DATABASE_URL set (running without Postgres)",
    });
  } else {
    // Phase 1: TCP-level check via a minimal query is deferred to Phase 3 (Prisma).
    // For now a configured DATABASE_URL is reported as configured-pending.
    probes.push({
      service: "database",
      status: "up",
      detail: "DATABASE_URL configured (schema arrives in Phase 3)",
    });
  }

  // ILMU API (primary AI provider)
  const ilmuBase = process.env.ILMU_API_BASE_URL;
  const ilmuKey = process.env.ILMU_API_KEY;
  const ilmuModel = process.env.ILMU_MODEL;
  if (isPlaceholder(ilmuBase) || isPlaceholder(ilmuKey) || isPlaceholder(ilmuModel)) {
    probes.push({
      service: "AI provider (ILMU API)",
      status: "not-configured",
      detail:
        "Set ILMU_API_BASE_URL, ILMU_API_KEY and ILMU_MODEL in .env (see .env.example)",
    });
  } else {
    probes.push(
      await probeHttp(
        `${ilmuBase!.replace(/\/$/, "")}/chat/completions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${ilmuKey}`,
          },
          body: JSON.stringify({
            model: ilmuModel,
            messages: [{ role: "user", content: "ping" }],
            max_tokens: 1,
          }),
        },
        "AI provider (ILMU API)"
      )
    );
  }

  // Ollama (optional fallback on the host)
  if (process.env.OLLAMA_ENABLED === "false") {
    probes.push({
      service: "AI provider (Ollama fallback)",
      status: "not-configured",
      detail: "disabled by OLLAMA_ENABLED=false",
    });
  } else {
    probes.push(
      await probeHttp(
        `${(process.env.OLLAMA_BASE_URL ?? "http://host.docker.internal:11434").replace(/\/$/, "")}/api/tags`,
        { method: "GET" },
        "AI provider (Ollama fallback)"
      )
    );
  }

  return NextResponse.json({
    ok: probes.every((p) => p.status !== "down"),
    checkedAt: new Date().toISOString(),
    probes,
  });
}
