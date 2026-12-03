// Where to send the user after login/signup. Only same-site paths are allowed,
// so a crafted ?next= link cannot bounce people to another site (open redirect).
const BASE = "http://verity.invalid";

export function safeNext(next: string | null | undefined, fallback: string): string {
  if (!next || !next.startsWith("/")) return fallback;
  // "//evil.com" and "/\evil.com" are protocol-relative in browsers
  if (next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(next)) return fallback;
  // Check what the browser will actually resolve, not just the raw string:
  // "/.//evil.com" normalises to "//evil.com".
  let url: URL;
  try {
    url = new URL(next, BASE);
  } catch {
    return fallback;
  }
  if (url.origin !== BASE || url.pathname.startsWith("//")) return fallback;
  return url.pathname + url.search + url.hash;
}
