import { aiStatus } from "@/server/ai/client";

export const metadata = { title: "Health — Verity" };

export const dynamic = "force-dynamic";

export default async function HealthPage() {
  const s = aiStatus();
  const rows: { service: string; detail: string; state: "up" | "down" }[] = [
    { service: "Web app", detail: "running", state: "up" },
    {
      service: "AI provider (primary)",
      detail: s.ilmuConfigured ? `Ilmu Chat API, model ${s.ilmuModel}` : "Not configured (add ILMU_API_KEY to .env)",
      state: s.ilmuConfigured ? "up" : "down",
    },
    {
      service: "AI provider (fallback)",
      detail: `Ollama at ${s.ollamaUrl}, model ${s.ollamaModel}`,
      state: s.ollamaConfigured ? "up" : "down",
    },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl md:text-[28px] font-bold text-foreground">Health</h1>
      <p className="mt-2 text-muted-foreground">Current state of every service.</p>

      <table className="card-surface mt-6 w-full table-fixed text-left">
        <caption className="sr-only">Service status</caption>
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className="w-2/5 px-4 sm:px-6 py-3 font-bold text-foreground">
              Service
            </th>
            <th scope="col" className="px-4 sm:px-6 py-3 font-bold text-foreground">
              Detail
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.service} className="border-b border-border last:border-0">
              <td className="px-4 sm:px-6 py-4 text-foreground font-semibold align-top break-words">
                {r.service}
              </td>
              <td className="px-4 sm:px-6 py-4 align-top">
                <span className="inline-flex items-start gap-2 text-foreground max-w-full">
                  <span
                    aria-hidden="true"
                    className={`inline-block w-3 h-3 mt-1.5 rounded-full shrink-0 ${
                      r.state === "up" ? "bg-primary" : "bg-accent"
                    }`}
                  />
                  <span className="tabular break-words min-w-0">{r.detail}</span>
                </span>
                <span className="sr-only">
                  {r.state === "up" ? "running" : "not available"}
                </span>
              </td>
            </tr>
          ))}
          <tr className="border-b border-border last:border-0">
            <td className="px-4 sm:px-6 py-4 text-foreground font-semibold align-top">
              AI budget
            </td>
            <td className="px-4 sm:px-6 py-4 text-foreground tabular align-top">
              {s.ilmuUsedToday} of {s.dailyBudget} Ilmu requests used today
            </td>
          </tr>
          <tr>
            <td className="px-4 sm:px-6 py-4 text-foreground font-semibold align-top">
              AI queue
            </td>
            <td className="px-4 sm:px-6 py-4 text-foreground tabular align-top">
              {s.queueActive} active (max 2 concurrent)
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
