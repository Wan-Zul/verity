# A4: Fix gap answers, gap matching and skill detection

**Priority:** P1 · **Size:** S–M · **Branch:** `fix/A4-gap-logic`
**Needs:** A2

## Goal
A gap answer is evidence only for what the user actually wrote. A
requirement counts as "matched" only on its distinctive words. "Git" is not
detected inside "Digital".

## Lesson
**Don't let a claim prove itself.** When the user answers a Missing item,
`tailor/route.ts:116` (and `:143` when saving) stores the text as
`` `${requirement} ${answer}` ``. The requirement's own words, such as
"Kafka", become "evidence", even if the answer was "No, never used it".
Evidence should only come from what the user said.

The same mistake shows up in `computeGaps` (`honesty.ts:139-141`): one
shared word is enough to say "matched", so "Strong communication skills" is
matched by any bullet that contains "skills".

## Files
- `src/app/api/tailor/route.ts`
- `src/server/honesty.ts`
- `src/server/cv-parser.ts`
- `tests/ac3-gap-answers.test.ts`, `tests/claims.test.ts`

## Steps
1. Gap answers (`tailor/route.ts:108-120` and `:133-150`):
   - `text: ga.answer` (the answer only). Keep `title: ga.requirement`
     so the UI can show what it answered.
   - Skip answers that mean "no": trim and lowercase, then match
     `/^(no|nope|none|n\/a|-|tidak|tiada|belum)\.?$/`. Those requirements
     stay Missing.
   - Factor the item construction into one function used by both loops.
     Today the same object is written twice.
2. `computeGaps`: build distinctive tokens for each requirement with
   `tokens()` minus `STOPWORDS` minus `GENERIC` (from A2).
   - No distinctive tokens: `missing`.
   - `matched` when a valid bullet's token set contains at least
     `Math.min(2, distinctive.length)` of them.
   - `rephrased` with the same rule against items.
3. `cv-parser.ts` `findSkills` (lines 38-41): use `TECH_TERMS` from
   `claims.ts` and `tokenSet(text)`. A term matches when all its tokens are
   in the set.
4. Tests:
   - Answer "No" to "Kafka experience" → still Missing, no new item.
   - A bullet "Built Kafka consumers" citing a gap item whose answer is
     "I used RabbitMQ in a class project" → dropped.
   - "Strong communication skills" is **not** matched by "Improved test
     skills".
   - `parseCVText` on the sample CV does not list "Git" for the Koperasi
     Digital item (unless that item really mentions Git).

## Done when
`npm test` passes, including the updated AC3 tests.

## Don't touch
The gap panel UI.
