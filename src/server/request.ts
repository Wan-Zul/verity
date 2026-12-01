// Client identity for rate limiting, shared by P0-2 and P0-4.
// Behind the Cloudflare tunnel the real client IP is cf-connecting-ip;
// x-forwarded-for is the fallback; "unknown" is the last resort so callers
// never key on an undefined value.
import { NextRequest } from "next/server";

export function clientKey(req: NextRequest): string {
  const cf = req.headers.get("cf-connecting-ip");
  if (cf) return cf.trim();
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  return "unknown";
}
