# A2: Check the words that make claims, not every word

**Priority:** P1 · **Size:** M · **Branch:** `fix/A2-claim-set`
**Needs:** A1

## Goal
The gate checks the parts of a sentence that can be *false*: numbers, names,
tools, things the job asked for, and leadership or scale words. Ordinary
verbs and adjectives are free, so honest rephrasing survives. The same
check works when the resume is in Bahasa Malaysia (A7) and the profile is
in English.

## Lesson
Today the gate needs *every* non-stopword to appear in the source. That
fights the prompt, which asks the model to rephrase. So someone grew the
stopword list until bullets passed, and in doing so let "led", "team",
"members" and "built" through unchecked. Now "Led a team of 8" can't be
caught, but "Wrote" vs "Developed" gets dropped.

A better rule asks **what could be a lie?** A number. A company. A tool. A
title or an award. Leading people. A skill the job wants and the profile
doesn't have. Check those strictly and let the rest go. This also makes the
check language-independent: "PayNex", "Node.js" and "14" are the same in
English and Malay.

## Files
- `src/server/claims.ts`
- `src/server/honesty.ts`
- `src/server/cv-parser.ts` (move `SKILL_DICTIONARY` out)
- `tests/claims.test.ts`

## Steps
1. Move `SKILL_DICTIONARY` from `cv-parser.ts:31-36` into `claims.ts` as
   `TECH_TERMS`. Extend it with: Flutter, Dart, Kotlin, Swift, Vue,
   Angular, Next.js, Spring, Django, Flask, FastAPI, Firebase, GCP, Azure,
   Linux, TensorFlow, PyTorch, Tableau, "Power BI", Excel, Golang, GraphQL,
   Jira, Agile, Scrum. Store each as its `tokens()` form.
2. Add `LEAD_CONCEPTS`, a list of concept groups with English and Malay
   forms. A claim of any word in a group is proven by any word of the same
   group in the source:
   ```ts
   [
     ["led", "lead", "leading", "headed", "mengetuai", "memimpin", "ketua"],
     ["managed", "manage", "managing", "mengurus", "menguruskan", "pengurus"],
     ["team", "teams", "pasukan"],
     ["mentored", "mentor", "coached", "tutored", "membimbing", "mentor"],
     ["founded", "founder", "co-founded", "mengasaskan", "pengasas"],
     ["president", "chairperson", "presiden", "pengerusi"],
     ["award", "awarded", "winner", "won", "champion", "anugerah", "johan", "pemenang"],
     ["scholarship", "biasiswa"],
     ["certified", "certificate", "certification", "sijil", "bertauliah"],
   ]
   ```
3. Export `claimTokens(text: string, opts: { jobTerms: Set<string> }): string[]`,
   which returns the union of:
   - every `numberTokens(text)`
   - tokens in `TECH_TERMS` (multi-word terms count when all their tokens
     appear)
   - **proper nouns**: words that start with a capital letter in the
     *original* text and are not the first word of a sentence. Lowercase
     them through `tokens()`.
   - tokens in `opts.jobTerms`. These are the requirement words the model
     is most tempted to sneak in.
   - any token from a `LEAD_CONCEPTS` group. Return it as `concept:<index>`
     so the check can use the group.
4. Export `checkClaims(text, sourceText, opts)`, which returns
   `{ ok, unproven: string[] }`. A `concept:i` claim is proven when the
   source has any token in group `i`. Every other claim needs the exact
   token.
5. `jobTerms` = tokens of all job requirements, minus `STOPWORDS`, minus a
   `GENERIC` set: experience, skills, skill, strong, good, knowledge,
   ability, understanding, familiarity, years, year, degree, related,
   field, excellent, working, preferred, required, plus, pengalaman,
   kemahiran, pengetahuan, berkebolehan, tahun, ijazah. (A4 reuses this
   `GENERIC` set.)
6. `validateTailoredCV(cv, items, requirements)` gets a new `requirements`
   parameter, which it uses to build `jobTerms`. Update both callers:
   `src/app/api/tailor/route.ts:179` and
   `src/app/api/demo/tailor/route.ts:48`. Replace the word and number
   checks with one `checkClaims` call. Reason text:
   `Not found in the cited profile items: ${unproven.slice(0, 5).join(", ")}.`
   Show concepts by their first word ("led"), not `concept:0`.
7. `factsTraceToItems` (used for STAR answers) uses `checkClaims` too,
   with the job terms when the route has them.
8. Shrink `STOPWORDS` back to real function words (the, and, for, with, …).
   It no longer needs to hide "led", "team", "built" and so on.
9. Tests:
   - "Led a team of 8 at PayNex" citing an item that says "Built 8 APIs
     at PayNex" → unproven `led`, `team`
   - "Developed 14 REST endpoints in Node.js" citing "Built 14 REST
     endpoints in Node.js" → ok (verb rephrased)
   - "Mengetuai pasukan 5 orang" citing "Led a team of 5 volunteers" → ok
   - With requirement "Experience with Kafka", the bullet "Built Kafka
     consumers" citing an item without Kafka → unproven `kafka`
   - "Membina 14 REST endpoint dalam Node.js" citing the Node.js item → ok

## Done when
- New tests pass, existing honesty tests pass or are updated **with a
  comment saying why** the old expectation was wrong.
- Running the demo shows the same or more bullets kept as before.

## Don't touch
The prompt files. Malay *output* is A7. This brief only makes the checker
ready for it.
