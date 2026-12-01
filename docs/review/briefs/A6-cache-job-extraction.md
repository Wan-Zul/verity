# A6: Extract each job ad once

**Priority:** P1 · **Size:** S–M · **Branch:** `fix/A6-cache-extraction`
**Needs:** A5 (not strictly, but avoids merge conflicts in the routes)

## Goal
A job ad is sent to the AI for extraction once. Tailor, cover letter and
interview prep reuse the stored result until the ad text changes.

## Lesson
The same ad is extracted again in `tailor/route.ts:155`,
`cover-letter/route.ts:47` and `interview-prep/route.ts:71`. That is three
paid calls, three chances to time out, and three slightly different
requirement lists for one job, so the gap panel and the cover letter can
disagree. **Compute once, store, and key the stored result by a hash of its
input** so it is replaced when the input changes.

## Files
- `prisma/schema.prisma` + a new migration
- `src/server/context.ts`
- `src/app/api/tailor/route.ts`, `src/app/api/cover-letter/route.ts`, `src/app/api/interview-prep/route.ts`

## Steps
1. Schema, `Application`: add `jobExtracted Json?` and `jobHash String?`.
   Run `npx prisma migrate dev --name job_extraction_cache`. Commit the
   migration folder.
2. `context.ts`: export
   `getExtractedJob(userId: string, appId: string | null, adText: string): Promise<ExtractedJob>`.
   - `hash = createHash("sha256").update(adText).digest("hex")` (Node
     `crypto`).
   - If `appId` is set, load the application scoped by `userId` (as
     `loadApplication` does). If `jobHash === hash` and `jobExtracted` is
     present, return `ExtractedJobSchema.parse(jobExtracted)`.
   - Otherwise call `runAI` exactly as the routes do today, and save
     `{ jobExtracted, jobHash }` when `appId` is set.
3. Replace the three inline extraction calls with `getExtractedJob`. The
   ad slice length differs today (20000 in tailor, 8000 elsewhere). Use
   8000 everywhere, since the prompt only needs the top of the ad.
4. While in `tailor/route.ts`, delete its private `loadProfileItems`
   (lines 30-45) and import the identical one from `context.ts`. Use
   `itemsBlock` from `context.ts` instead of the inline copy (lines 164-169).

## Done when
- Tailoring, then generating a letter, then prep for the same application
  makes **one** `extract-job-ad` call (check the log on `/health`).
- Editing the ad text triggers a new extraction.
- `npm test` passes.

## Don't touch
The demo route. It is cached as a whole in P0-2.
