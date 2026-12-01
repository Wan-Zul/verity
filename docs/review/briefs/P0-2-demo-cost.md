# P0-2: Stop the demo from spending AI credit on every visit

**Priority:** stop-ship · **Size:** S · **Branch:** `fix/P0-2-demo-cost`
**Needs:** P0-1 (for `clientKey`)

## Goal
The demo answers from a cache after the first successful run. Anonymous
callers are rate-limited per IP, not as one shared user.

## Lesson
The demo always uses the same CV and the same job ad
(`test_data/cv_sample.txt`, `job_ads/job1.txt`). Same input means the same
kind of output, so paying for it on every page view is waste. Also, keying
the rate limit on the constant `"demo"` puts every visitor in one bucket:
one bot blocks everyone, and can burn the 200/day ILMU budget that real
users need. **Rate limits are keyed by who the caller is.** For anonymous
callers that means their IP.

## Files
- `src/app/api/demo/tailor/route.ts`
- `src/server/request.ts` (from P0-1)

## Steps
1. Add a module-level cache:
   `let cached: { body: unknown; at: number } | null = null;` and
   `let inflight: Promise<Response> | null = null;`.
2. Change `POST()` to `POST(req: NextRequest)`.
   - If `cached` exists and is younger than 24 h, return
     `NextResponse.json(cached.body)`. No AI call, no rate limit.
   - If `inflight` exists, await it and return a fresh
     `NextResponse.json` of the same body. This stops ten first visitors
     from starting ten runs.
   - Otherwise run the current logic with
     `userId: \`demo:${clientKey(req)}\`` in both `runAI` calls. Store the
     JSON body in `cached` **only when it is a success** (status 200 and
     `cv.bullets.length > 0`).
3. Add the comment
   `// shortcut: in-memory cache, lost on restart; fine for one container.`
4. Remove the unused `z` import and `void z` (lines 2 and 74).

## Done when
- First `POST /api/demo/tailor` calls the AI. The second returns in under
  50 ms (check the Network tab or the AI log on `/health`).
- A failed AI run is not cached: the next visit tries again.
- `npm test` passes.

## Don't touch
The demo page UI (U2/U6 change it).
