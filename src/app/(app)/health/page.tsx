import { headers } from "next/headers";
import { getCurrentUser } from "@/server/auth";

export const dynamic = "force-dynamic";

interface Probe {
  service: string;
  status: "up" | "down" | "not-configured";
  detail: string;
}

async function getProbes(baseUrl: string): Promise<{ probes: Probe[]; forbidden: boolean }> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return { probes: [], forbidden: true };
  }
  try {
    const res = await fetch(`${baseUrl}/api/health`, { cache: "no-store" });
    const data = await res.json();
    return { probes: data.probes ?? [], forbidden: false };
  } catch {
    return {
      probes: [{ service: "api", status: "down", detail: "health endpoint unreachable" }],
      forbidden: false,
    };
  }
}

const statusIcon: Record<string, { label: string; cls: string }> = {
  up: { label: "Running", cls: "text-primary" },
  down: { label: "Down", cls: "text-warning" },
  "not-configured": { label: "Not configured", cls: "text-muted-foreground" },
};

export default async function HealthPage() {
  const h = headers();
  const host = h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  const { probes, forbidden } = await getProbes(`${proto}://${host}`);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl md:text-[28px] font-bold text-foreground">Health</h1>
      <p className="mt-2 text-muted-foreground">Current state of every service.</p>

      {forbidden ? (
        <p className="card-surface mt-6 p-6 text-foreground font-semibold">
          Admin access only. Log in with an admin account to see service status.
        </p>
      ) : (
      <table className="card-surface mt-6 w-full table-fixed text-left">
        <caption className="sr-only">Service status</caption>
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className="w-2/5 px-4 sm:px-6 py-3 font-bold text-foreground">
              Service
            </th>
            <th scope="col" className="px-4 sm:px-6 py-3 font-bold text-foreground">
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {probes.map((p) => {
            const meta = statusIcon[p.status] ?? statusIcon.down;
            return (
              <tr key={p.service} className="border-b border-border last:border-0">
                <td className="px-4 sm:px-6 py-4 text-foreground font-semibold align-top break-words">
                  {p.service}
                </td>
                <td className="px-4 sm:px-6 py-4 align-top">
                  <span className="inline-flex items-start gap-2 text-foreground max-w-full">
                    <span
                      aria-hidden="true"
                      className={`inline-block w-3 h-3 mt-1.5 rounded-full shrink-0 ${
                        p.status === "up"
                          ? "bg-primary"
                          : p.status === "down"
                            ? "bg-warning"
                            : "bg-muted-foreground/40"
                      }`}
                    />
                    <span className="min-w-0">
                      <span className={`font-semibold ${meta.cls}`}>{meta.label}</span>
                      <span className="block text-sm text-muted-foreground break-words tabular">
                        {p.detail}
                      </span>
                    </span>
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      )}
    </div>
  );
}
