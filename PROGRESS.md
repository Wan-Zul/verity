# Project Progress

## Phase 2 — First vertical slice (branch: feature/phase2-slice, on top of feature/phase1-infra) ✅ COMPLETE

### Done
- [x] AI module v2 (`src/server/ai/client.ts`): ONE gateway — provider switch (ILMU primary via ILMU_API_BASE_URL/ILMU_API_KEY/ILMU_MODEL → Ollama optional), 60s timeout, ONE retry on invalid output (zod-validated), request queue max 2 concurrent, per-user rate limit (20/min), daily budget on the ILMU credit, AIRequestLog for every call (user, feature, model, provider, latency, success, fallback, error), injectable transport for tests, FriendlyAIError — provider failure never crashes
- [x] Prompts v2 as versioned files: `prompts/extract-job-ad.v2.md`, `prompts/tailor-cv.v2.md` (numbered E1..En items, source_ids rule, untrusted-input instruction); loader `src/server/prompts.ts` picks the latest version on disk
- [x] Zod schemas (`src/server/schemas.ts`): deadline must be ISO or null (guessed dates rejected), bullets require source_ids matching /^E\d+$/
- [x] CV parser (`src/server/cv-parser.ts`): plain text → numbered items E1..En (5 items from the sample CV: education, 2 internships, project, tutoring), skills extracted from a dictionary, header/contact block skipped
- [x] Honesty gate v2 (`src/server/honesty.ts`): source IDs must exist; every claim word AND number must appear in the cited items; invalid bullets DROPPED with a reason (shown as "Checked and left out"); skills filtered to the profile; gap panel computed deterministically (matched = covered by a surviving bullet, rephrased = covered by profile items, missing = neither — never in the CV body)
- [x] API route `POST /api/tailor` (`src/app/api/tailor/route.ts`): parse → extract → tailor → validate; 400 on missing input, 429 on rate limit, 503 with a friendly message when providers are down
- [x] Slice page `/tailor`: two paste areas (CV + ad), result view with bullets + "Sources: E2: Backend Developer Intern…" per bullet, dropped-bullets section with reasons, skills chips, gap panel with navy check / gold pencil / warning icon+label for matched/rephrased/missing, provider badge
- [x] Simplified the app to the Phase 2 scope: removed the Phase 3/4 pages (login/signup/profile/tracker/settings) and old sample-data modules — they get rebuilt properly in their phases; sidebar now Tailor + Health
- [x] Test data: `test_data/cv_sample.txt` (fake persona — safe to publish), `test_data/job_ads/job1-3.txt` (backend grad, data analyst, frontend)
- [x] Removed superseded v1 prompts' dependents; v1 prompt files kept for history

### Verification (this phase)
- **`npm test`: 30/30 passing** (vitest): AC1 (extraction company/role/deadline/null/5+ requirements for all 3 ads; non-ISO deadline rejected by schema), AC2 (honest output fully traced; LYING model's invented Kafka/Grab bullet dropped, requirement lands in Missing, never in the CV), AC4 (provider down + Ollama off → FriendlyAIError with no raw internals; primary down → Ollama fallback produces the result), plus queue/retry/rate-limit/log units and parser tests
- `npm run build` clean; live POST /api/tailor with real sample text → friendly 503 (no provider configured yet, as expected)
- Playwright: /tailor flow at 390px + 1440px — friendly-error state renders, 0px overflow; empty-state validation works
- The acceptance tests drive the flow with a MOCKED provider (injected transport), so they pass without the ILMU key — real-provider output quality gets verified at the checkpoint once you provide the key

### Known issues / open questions
- **Real ILMU endpoint/model/key still unknown** — once in `.env`, run the checkpoint: paste cv_sample.txt + job1.txt at /tailor and compare the output against the mocked expectations
- CV parser is heuristic (plain text); real-world CV formats vary — PDF/DOCX upload + AI-assisted parsing arrives in Phase 3
- computeGaps keyword matching is simple containment; refinements come with real model output
- AIRequestLog is in-memory (survives per process); moves to Postgres in Phase 3

## Next
- Phase 3: auth, master profile with CV upload, tailoring on the saved profile (AC3 answer-a-missing-item), PDF/DOCX export (AC5), demo mode (AC7)
