# Project Progress

## Phase 6 — AI features + hardening (branch: feature/phase6-ai-features) ✅ COMPLETE

### Done
- **Cover letter** (SPEC P1): `/api/cover-letter` — generated only from the saved profile items + the application's stored job details, editable and saved per application; three tabs now live in step 3 of the application flow (Resume / Cover letter / Interview prep)
- **Interview prep** (SPEC P2): `/api/interview-prep` — likely questions for the role with STAR answers drafted only from real profile items, each answer carrying source_ids; a deterministic honesty gate (factsTraceToItems) drops any answer whose facts don't trace to the cited items; user answers editable and saved per application
- **Experience interview** (SPEC P1): `/api/experience-interview` — AI follow-up questions to make vague bullets specific and measurable; questions never suggest facts the profile lacks; answers join the profile ONLY on explicit confirm ("Add my answers to the profile")
- Prompts as versioned files: `prompts/cover-letter.v1.md`, `experience-interview.v1.md`, `star-answers.v1.md` (all with never-invent + untrusted-input rules); shared claim-scan helpers in `src/server/honesty-internal.ts`
- Prisma: CoverLetter + InterviewPrep models (cascade on user/application delete) + migration
- **Hardening:** `/api/delete-my-data` (cascading purge of all user rows + the account, session cleared) wired into the Settings page; `scripts/backup-db.sh` (daily pg_dump, keeps 14, tested — produced `backups/verity-*.sql.gz`); backups gitignored

### Verification
- **43/43 tests** (10 new: prompt rules enforced, STAR honesty gate accepts traced facts / rejects invented Kafka-at-Google / rejects no-source, schema rejects empty source_ids, cover-letter one-retry-then-friendly-error, interview-question filtering)
- Build clean; live checks: all three features render and show the friendly AI-unreachable message with no provider (AC4 path); 16 screenshots at 390/1440 all 0px overflow
- Backup script executed successfully against the dev Postgres

### Known issues / open questions
- **ILMU endpoint/model/key still unknown** — the three AI features (and tailoring) show the friendly degraded message until `.env` is filled; honesty gates + flows fully testable with the mocked provider
- Email follow-up reminders not built (in-app reminders only, per SPEC priority); ATS keyword check + BM/EN toggle not built (P2, remaining time); insights dashboard (P3) not built
- Old screenshots from prior phases remain in test_data/screenshots (history)

## Next
- Phase 7: final checks — full AC1-AC8 manual checklist, README final pass (honesty guard explainer, AI model section), secrets/git-history audit, submission checklist
