# A3: Check the headline, summary and cover letter too

**Priority:** P1 · **Size:** M · **Branch:** `fix/A3-check-all-text`
**Needs:** A2

## Goal
No AI-written sentence reaches the user unchecked. Unprovable sentences are
removed from the resume, and flagged in the cover letter, with a reason
the user can act on.

## Lesson
The headline and summary are the first thing a recruiter reads, and today
they skip the gate entirely (`src/app/api/tailor/route.ts:193-194`,
`src/app/api/demo/tailor/route.ts:57-58`). The cover letter is not
checked either (`src/app/api/cover-letter/route.ts:57-63`), although its
header comment says "same honesty rule". **A guarantee with an exception
is not a guarantee.** When you claim "every line is backed", find every
place text leaves the model and put the gate there.

## Files
- `src/server/claims.ts` (add `checkFreeText`)
- `src/server/schemas.ts`
- `src/app/api/tailor/route.ts`, `src/app/api/demo/tailor/route.ts`
- `src/app/api/cover-letter/route.ts`
- `src/app/(app)/applications/new/page.tsx` (show flags; keep the change small, since U4 splits this file later)
- `tests/claims.test.ts`

## Steps
1. `claims.ts`: export `splitSentences(text)` (split on `.`, `!`, `?` followed
   by whitespace; keep decimals like `3.5` intact) and
   `checkFreeText(text, items, opts): { kept: string; flagged: { sentence: string; unproven: string[] }[] }`.
   The source is the **union** of all items' text, plus `opts.allow`
   (company and role names from the job, which a letter may mention).
   `kept` is the text with flagged sentences removed.
2. Tailor and demo routes: run `checkFreeText` on `headline` and `summary`.
   - Summary: return `kept`. Add `cv.flaggedSentences` to the response.
   - Headline: if any part is flagged, fall back to the profile headline
     (`prisma.profile.findUnique`), or to `""` in the demo. Add the
     headline's flags to `flaggedSentences`.
3. Cover letter route:
   - Fix the guard at line 35: `if (items.length === 0)`. Today an empty
     profile with no stored ad still generates a letter from nothing.
   - Run `checkFreeText` on `letter.data.text` with
     `allow: [app.company, app.role]`. **Don't remove** sentences from a
     letter (that breaks its flow). Save the full text and return
     `flagged` so the UI can highlight those sentences for the user to edit.
4. `schemas.ts:23`: add `.min(1)` to `source_ids`. This makes the schema
   match the prompt's rule. (The route already drops these bullets. The
   schema should say the same thing.)
5. UI (`applications/new/page.tsx`): under the resume, if
   `flaggedSentences.length > 0`, show a `role="status"` note:
   "We left out N sentence(s) we couldn't match to your profile." with a
   disclosure listing them. In the cover-letter tab, list the flagged
   sentences above the editor with the same wording. Reuse the existing
   "Checked and left out" styling (around lines 597-611).
6. Tests: a summary with "5 years at Google" against the sample CV is
   flagged. A letter mentioning the job's own company name is not flagged.

## Done when
- Demo and real tailor responses include `flaggedSentences` (an empty array
  when clean).
- A cover letter request with an empty profile returns 422.
- `npm test` passes.

## Don't touch
The prompts. Better prompts reduce flags, but the gate must not depend on
them.
