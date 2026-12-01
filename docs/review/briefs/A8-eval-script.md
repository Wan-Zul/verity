# A8: Measure honesty against the real model (stretch)

**Priority:** stretch · **Size:** M · **Branch:** `feat/A8-eval`
**Needs:** A1–A5, A7

## Goal
One command runs the real tailoring pipeline over the test data and writes
a report: how often the output fails to parse, how many bullets survive,
why bullets are dropped, and every surviving bullet next to its source so a
human can label it.

## Lesson
The tests use a fake transport, so they prove the *code* is right, not the
*model*. You can't claim "no hallucinated claims" without looking at real
output. **Measure, then claim.** A small labelled sample, even 30 bullets,
is a real number you can put in the pitch ("0 unsupported claims in 42
checked bullets"). The judges will trust that more than adjectives.

## Files
- `scripts/eval-honesty.ts` (new)
- `test_data/eval/` (new folder for reports, committed)
- `README.md` (one line on how to run it)

## Steps
1. The script, run as `npx tsx --env-file=.env scripts/eval-honesty.ts`:
   - For each file in `test_data/job_ads/`, for each CV in
     `[cv_sample.txt, cv_sample_ms.txt]`, for each language `en` and `ms`:
     run the same steps as the tailor route (extract → tailor → per-bullet
     parse → `validateTailoredCV` → `checkFreeText` on the summary). Import
     the real functions. Don't copy them.
   - Use `userId: "eval"`. Run sequentially so you don't hit the rate limit.
2. Write `test_data/eval/<YYYY-MM-DD>.md` with:
   - A summary table per run: provider, latency, parse ok?, bullets kept,
     bullets dropped, sentences flagged.
   - Drop reasons, grouped and counted.
   - A labelling table of every kept bullet: bullet | cited item text |
     `supported? (y/n)`, left blank for a human to fill in.
3. Fill in the labels yourself for one run, count the "n"s, and put the
   result at the top of the report.
4. Add one line to the README "Testing" section.

## Done when
A report exists in `test_data/eval/` with labels filled in for at least one
full run, and the headline number is at the top.

## Don't touch
Production code. If the eval finds a bug, write it down in the report and
tell the reviewer. Don't fix it in this branch.
