# A5: Make the AI client predictable

**Priority:** P1 · **Size:** M · **Branch:** `fix/A5-ai-client`

## Goal
Each AI call has a hard time limit, gets a useful retry, keeps the good
bullets when one is malformed, counts every paid call, tells the user what
actually failed, and leaves a record in the database.

## Lesson
An AI call is a network call to an unreliable service. Design for the bad
day:
- **Bound everything.** Today one tailor can take about 8 minutes (2
  calls × 2 attempts × 2 providers × 60 s), and the queue has no timeout.
  Users leave after about 20 seconds.
- **Tell the model what was wrong.** "Not valid JSON" teaches it nothing.
  "bullets[3].source_ids[0]: must look like E1" does.
- **Don't throw away 9 good results because of 1 bad one.**
- **Count what you pay for.** Retries and failed parses cost credit too.

## Files
- `src/server/ai/client.ts`
- `src/server/prompts.ts`
- `src/server/schemas.ts`
- `src/app/api/tailor/route.ts`, `src/app/api/demo/tailor/route.ts`
- `tests/ai-client.test.ts`

## Steps
1. **NaN-safe env.** Add `numEnv(name, fallback)`, which returns the
   fallback when `Number(value)` is not finite or ≤ 0. Use it for
   `AI_TIMEOUT_MS` and `AI_DAILY_BUDGET_REQUESTS` (lines 14, 17), and for
   the new `AI_TOTAL_DEADLINE_MS` (default 45000), `AI_QUEUE_WAIT_MS`
   (default 20000) and `AI_MAX_TOKENS` (default 2000).
2. **Request body.** Add `max_tokens`. When `AI_JSON_MODE === "true"`, add
   `response_format: { type: "json_object" }`. Leave it off by default,
   test it against ILMU, and report whether ILMU accepts it.
3. **Deadline.** In `runAI`, compute `deadline = started + AI_TOTAL_DEADLINE_MS`.
   Before every transport call, `remaining = deadline - Date.now()`. If it
   is under 3000, stop trying. Pass `Math.min(AI_TIMEOUT_MS, remaining)`
   as `timeoutMs`.
4. **Queue wait.** `acquire()` takes a timeout. If no slot frees within
   `AI_QUEUE_WAIT_MS`, remove the waiter from `waiting` and throw
   `new FriendlyAIError("Verity is busy with other requests. Try again in a minute.")`.
5. **Useful retry.** Keep the zod error from `safeParse`. The retry message
   becomes: `"Your JSON did not match the schema: " + first 3 issues as
   "path: message" + ". Return only the corrected JSON object."`
   (lines 280-282).
6. **Budget.** Increment the ILMU daily count **before every ILMU transport
   call**, not only after a success (line 252).
7. **Honest error.** Track why the last provider failed
   (`"unreachable"` or `"invalid"`). If the last failure was invalid
   output, throw `FriendlyAIError("The AI gave an answer we couldn't use. Try again; if it keeps happening, shorten the job ad.")`.
   Otherwise keep the current message.
8. **Per-bullet validation.**
   - In `schemas.ts`, add `LooseTailoredCVSchema`: the same shape, but
     `bullets: z.array(z.unknown())`. Add `normaliseSourceIds`, which
     upper-cases ids (`"e1"` → `"E1"`).
   - In both tailor routes, use the loose schema with `runAI`, then
     `safeParse` each bullet with `TailoredBulletSchema` (after
     normalising). Invalid bullets go to `droppedBullets` with reason
     "The AI returned this bullet in a broken format." Valid ones go to
     `validateTailoredCV`.
9. **Persist the log.**
   - In `appendLog`, keep only the last 500 entries in memory.
   - When `userId` is a real user id (no `:` and not `"demo"` or
     `"eval"`; anonymous keys look like `demo:<ip>` or `login:<ip>`), also run `prisma.aIRequestLog.create({ data })`
     with `.catch(() => {})`. Logging must never break a request. Import
     `prisma` from `@/server/db` lazily (`await import(...)`) so tests that
     mock the transport don't need a database.
10. **Prompt loader** (`prompts.ts`):
    - Sort by the numeric version:
      `Number(f.match(/\.v(\d+)\.md$/)![1])`.
    - Strip YAML front matter (`/^---[\s\S]*?---\s*/`) before returning.
    - Delete the unused `prompts/tailor-prompt.v1.md`. Check first with
      `grep -rn "tailor-prompt" src tests`.
11. **Tests** (`tests/ai-client.test.ts`, using `setTransport`):
    - A transport that never resolves → `runAI` rejects within
      `AI_TOTAL_DEADLINE_MS` + 1 s. Set the env low in the test.
    - Invalid then valid output → the second request's last message
      contains the zod path.
    - Invalid twice on every provider → the error message contains
      "couldn't use".
    - `loadPrompt` with fake files `x.v2.md` and `x.v10.md` returns v10.
      Use a temp dir, or skip if that needs too much refactoring and say so.

## Done when
`npm test` passes. A forced-invalid run shows the new message in the UI.
`/health` still shows the log.

## Don't touch
Provider order or fallback logic.
