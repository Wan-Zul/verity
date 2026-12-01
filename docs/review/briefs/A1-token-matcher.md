# A1: Replace substring matching with token matching

**Priority:** P1 · **Size:** M · **Branch:** `fix/A1-token-matcher`

## Goal
One shared tokenizer decides "does the source say this word or number?"
by comparing **whole tokens**, not substrings. One copy of the helpers,
not two.

## Lesson
`"javascript".includes("java")` is `true`. So is `"14".includes("4")`, and
`"digital".includes("git")`. The honesty gate (`src/server/honesty.ts:63-66`,
`:104-106`) uses `includes`, so a bullet saying "4 engineers" passes if the
source says "14 REST endpoints". For any check that protects a promise you
make to users, **compare the same units on both sides**: split both texts
into tokens with the same function, then check set membership.

Second lesson: `honesty.ts` and `honesty-internal.ts` contain the same code
twice, and they have already drifted apart (the stopword lists differ).
Duplicated rules will disagree eventually. Keep one copy.

## Files
- `src/server/claims.ts` (new: the single home of tokenizing and matching)
- `src/server/honesty.ts`
- `src/server/honesty-internal.ts` (becomes a 1-line re-export, or delete it
  and update the two importers: `src/app/api/interview-prep/route.ts:9`,
  `tests/ai-features.test.ts:12`)
- `tests/claims.test.ts` (new)

## Steps
1. In `src/server/claims.ts` export `tokens(text: string): string[]`:
   1. `text.normalize("NFKC").toLowerCase()`
   2. Join thousands separators: replace `/(\d),(?=\d{3}\b)/g` with `"$1"`,
      so "4,000" becomes "4000".
   3. Split on `/[^\p{L}\p{N}+#.%]+/u` (keeps letters in any language,
      digits, and `+ # . %`).
   4. For each piece, strip leading and trailing `.` and trailing `+` when
      the rest is digits (`4000+` → `4000`, but keep `c++`). Drop empty
      pieces.
   - Examples: `"Node.js,"` → `node.js`; `"C++/C#"` → `c++`, `c#`;
     `"tool."` → `tool`; `"Python/Django"` → `python`, `django`;
     `"3.5"` → `3.5`; `"20%"` → `20%`.
2. Export `numberTokens(text)`: tokens matching `/^\d+(\.\d+)?%?$/`, with
   `%` removed. Years (`/^(19|20)\d{2}$/`) are still checked, which is a
   change from today. A made-up year is a made-up claim.
3. Export `tokenSet(text): Set<string>` and
   `unproven(claims: string[], source: Set<string>): string[]`, which is
   simple set membership.
4. Move `STOPWORDS`, `claimWords`, `numbersIn`, `missingWords` and
   `factsTraceToItems` into `claims.ts`, rewritten on top of `tokens()`.
   Keep `claimWords` behaviour otherwise the same for now (A2 changes
   *which* words count as claims). Use the longer stopword list, from
   `honesty-internal.ts:5-15`.
5. In `honesty.ts`, delete the local copies (lines 33-66) and import from
   `claims.ts`. In `validateTailoredCV`, build `tokenSet(sourceText)` once
   per bullet and use `unproven`. The number check (lines 104-106) also
   uses the token set.
6. `computeGaps` keeps its logic for now (A4 changes it), but uses tokens
   instead of `includes`.
7. Tests in `tests/claims.test.ts`. Each is one `expect`:
   - "Java" is unproven against "JavaScript developer"
   - "4" is unproven against "14 REST endpoints"
   - "git" is unproven against "Koperasi Digital Malaysia"
   - "tool." is proven against "an internal tool, used daily"
   - "4,000 users" is proven against "4000 users"
   - "Python/Django" is proven against "Python, Django"
   - "c++" is proven against "C++ and C#"

## Done when
- All new tests pass, and **all existing tests in `tests/honesty.test.ts`
  and `tests/ac3-gap-answers.test.ts` still pass**. If one fails, read why
  before changing the test. It may have been passing because of a
  substring match.
- Only one definition of `claimWords` exists (`grep -rn "function claimWords" src`).

## Don't touch
Prompts, routes (except the import path in interview-prep).
