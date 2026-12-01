// Safe outbound fetch for user-supplied URLs (SSRF guard).
// Rule: resolve the host, refuse private addresses, and check again after
// every redirect, because a public URL can redirect to a private one.
import { isIP as isIp } from "net";
import * as dns from "dns";
import { TextDecoder } from "util";

export class BlockedUrlError extends Error {
  constructor() {
    super("blocked private address");
    this.name = "BlockedUrlError";
  }
}

/**
 * True when the address is private, loopback, link-local, CGNAT, or
 * unspecified — i.e. never a legitimate destination for a user-supplied URL.
 */
export function isPrivateAddress(ip: string): boolean {
  if (isIp(ip) === 0) return true; // not an IP -> treat as unsafe

  // IPv6: normalize to lowercase, strip the zone index if present
  const raw = ip.toLowerCase().split("%")[0];

  // The same address can be written in several forms: check what it means,
  // not how it is written.

  // IPv4-mapped IPv6, dotted (::ffff:127.0.0.1) or hex (::ffff:7f00:1) —
  // convert the last 32 bits to a.b.c.d and check that IPv4 address.
  const v4FromTail = (v6: string): string | null => {
    const groups = v6.split(":").filter((g) => g !== "");
    if (groups.length < 2) return null;
    const hi = parseInt(groups[groups.length - 2], 16);
    const lo = parseInt(groups[groups.length - 1], 16);
    if (isNaN(hi) || isNaN(lo)) return null;
    return `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
  };

  if (raw.startsWith("::ffff:")) {
    const dotted = raw.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (dotted) return isPrivateAddress(dotted[1]);
    const v4 = v4FromTail(raw);
    if (v4) return isPrivateAddress(v4);
  }

  // NAT64 64:ff9b::/96 — the embedded IPv4 is the last 32 bits.
  if (raw.startsWith("64:ff9b:")) {
    const v4 = v4FromTail(raw);
    if (v4) return isPrivateAddress(v4);
  }

  if (raw.includes(":")) {
    // ::1 loopback, :: unspecified
    if (raw === "::1" || raw === "::") return true;
    // fc00::/7 unique-local (fc/fd prefix), fe80::/10 link-local
    const first = parseInt(raw.split(":")[0] || "0", 16);
    const group0 = isNaN(first) ? 0 : first;
    if ((group0 & 0xfe00) === 0xfc00) return true; // fc00::/7
    if ((group0 & 0xffc0) === 0xfe80) return true; // fe80::/10
    return false;
  }

  // IPv4
  const parts = raw.split(".").map((p) => parseInt(p, 10));
  if (parts.length !== 4 || parts.some((p) => isNaN(p) || p < 0 || p > 255)) {
    return true; // malformed -> unsafe
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10/8
  if (a === 127) return true; // 127/8
  if (a === 169 && b === 254) return true; // 169.254/16 (link-local + metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16/12
  if (a === 192 && b === 168) return true; // 192.168/16
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64/10 CGNAT
  if ((a & 0xf0) === 0xe0) return true; // 224.0.0.0/4 multicast
  if ((a & 0xf0) === 0xf0) return true; // 240.0.0.0/4 reserved (incl. 255.255.255.255)
  return false;
}

async function assertPublicHost(url: URL): Promise<void> {
  const results = await dns.promises.lookup(url.hostname, { all: true });
  if (results.length === 0) throw new BlockedUrlError();
  for (const r of results) {
    if (isPrivateAddress(r.address)) throw new BlockedUrlError();
  }
}

/**
 * Fetch a text body from a public-internet URL only.
 * - http/https, ports 80/443/none
 * - every host (including after each redirect) resolves to public addresses
 * - at most 3 redirects, followed manually so each hop is re-checked
 * - the abort timer covers DNS + fetch + the body read; the read stops
 *   (reader.cancel) once maxBytes is exceeded
 *
 * Known limit: DNS can change between the lookup and the fetch
 * (DNS rebinding). Acceptable for this project.
 */
export async function safeFetchText(
  url: URL,
  opts: { timeoutMs: number; maxBytes: number }
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs);
  try {
    let current = url;
    for (let hop = 0; hop <= 3; hop++) {
      // a. scheme and port
      if (current.protocol !== "http:" && current.protocol !== "https:") {
        throw new BlockedUrlError();
      }
      if (current.port !== "" && current.port !== "80" && current.port !== "443") {
        throw new BlockedUrlError();
      }

      // b. every resolved address must be public
      await assertPublicHost(current);

      // c. fetch without automatic redirects so each hop is checked
      const res = await fetch(current, {
        redirect: "manual",
        signal: controller.signal,
        headers: { "User-Agent": "VerityJobImport/1.0" },
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        if (!location) {
          res.body?.cancel();
          throw new Error("redirect without location");
        }
        if (hop === 3) {
          res.body?.cancel();
          throw new Error("too many redirects");
        }
        res.body?.cancel(); // don't hold the connection while redirecting
        current = new URL(location, current);
        continue;
      }

      if (!res.ok) {
        res.body?.cancel();
        throw new Error(`HTTP ${res.status}`);
      }

      // d. bounded stream read; the timer is still armed here
      const reader = res.body?.getReader();
      if (!reader) throw new Error("no body");
      const chunks: Uint8Array[] = [];
      let total = 0;
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          total += value.byteLength;
          if (total > opts.maxBytes) {
            await reader.cancel();
            break;
          }
          chunks.push(value);
        }
      } catch (e) {
        if (total === 0) throw e; // read error before any bytes
        // keep what we have
      }

      // e. decode what we read (a prefix is enough for job pages)
      const merged = new Uint8Array(total > opts.maxBytes ? opts.maxBytes : total);
      let offset = 0;
      for (const c of chunks) {
        const take = Math.min(c.byteLength, merged.byteLength - offset);
        merged.set(c.subarray(0, take), offset);
        offset += take;
        if (offset >= merged.byteLength) break;
      }
      return new TextDecoder("utf-8", { fatal: false }).decode(merged);
    }
    throw new BlockedUrlError(); // loop exhausted
  } finally {
    clearTimeout(timer);
  }
}
