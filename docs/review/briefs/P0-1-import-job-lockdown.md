# P0-1: Lock down `/api/import-job`

**Priority:** stop-ship · **Size:** S–M · **Branch:** `fix/P0-1-import-job`

## Goal
Only logged-in users can import a job link, and only links to the public
internet. The page download is bounded in time and size.

## Lesson
When your server fetches a URL that a user typed, the request comes *from
inside your network*. Without checks, anyone can make Verity read
`http://localhost:3000/api/...`, `http://db:5432`, or the cloud metadata
address `169.254.169.254`, and the AI then summarises the result back to
them. This is called **SSRF** (server-side request forgery). The rule is:
resolve the host, refuse private addresses, and check again after every
redirect, because a public URL can redirect to a private one.

## Files
- `src/app/api/import-job/route.ts` (main change)
- `src/server/safe-fetch.ts` (new)
- `src/server/request.ts` (new: `clientKey(req)`, also used by P0-2 and P0-4)
- `tests/safe-fetch.test.ts` (new)

## Steps
1. At the top of `POST`, call `getCurrentUser()` from `@/server/auth`. If
   there is no user, return 401 `{ error: "Log in to import a job link." }`.
   Pass `user.id` as `userId` to `runAI` instead of `"anon:import-job"`
   (line 77).
2. Create `src/server/safe-fetch.ts` that exports:
   - `isPrivateAddress(ip: string): boolean`. True for IPv4 `0.0.0.0/8`,
     `10/8`, `127/8`, `169.254/16`, `172.16/12`, `192.168/16`, `100.64/10`,
     and IPv6 `::1`, `::`, `fc00::/7`, `fe80::/10`, and IPv4-mapped
     `::ffff:a.b.c.d` (check the embedded v4). Use `net.isIP` from Node.
   - `safeFetchText(url: URL, { timeoutMs, maxBytes }): Promise<string>`:
     a. Only `http:`/`https:`, and only ports 80, 443 or none.
     b. `dns.promises.lookup(host, { all: true })`. If **any** address is
        private, throw `new BlockedUrlError()`.
     c. `fetch(url, { redirect: "manual", signal })`. On a 3xx with a
        `location` header, resolve it against the current URL and repeat
        from (a). Allow at most 3 redirects.
     d. Read `res.body` with a reader, add up `value.byteLength`, and stop
        (`reader.cancel()`) once past `maxBytes`. **Keep the abort timer
        running until the body is read.** Clear it in `finally`.
     e. Decode with `TextDecoder` and return the text.
   - Known limit: DNS can change between the lookup and the fetch (DNS
     rebinding). Add a one-line comment saying so. It is acceptable for
     this project.
3. In the route, replace lines 42–66 with `safeFetchText(parsedUrl,
   { timeoutMs: FETCH_TIMEOUT_MS, maxBytes: MAX_BYTES })` and then
   `htmlToText`. Return the **same** 502 message for every failure,
   including a blocked URL, so the error can't be used to scan ports.
4. Create `src/server/request.ts` with
   `clientKey(req: NextRequest): string`. It returns
   `cf-connecting-ip`, else the first entry of `x-forwarded-for`, else
   `"unknown"`. (Not used here yet. P0-2 and P0-4 use it. Creating it now
   keeps those briefs small.)
5. Tests in `tests/safe-fetch.test.ts` for `isPrivateAddress`:
   `127.0.0.1`, `10.1.2.3`, `172.20.0.1`, `192.168.1.1`, `169.254.169.254`,
   `::1`, `::ffff:127.0.0.1`, `fd00::1` are private. `8.8.8.8`,
   `1.1.1.1`, `2606:4700::1111` are not.

## Done when
- Logged out: `POST /api/import-job` returns 401.
- Logged in with `{"url":"http://localhost:3000"}` or
  `{"url":"http://169.254.169.254/"}`: 502 with the normal message.
- Logged in with a real public job page: extraction still works.
- `npm test` passes, including the new test file.

## Don't touch
`htmlToText`, the prompt, or the AI client.
