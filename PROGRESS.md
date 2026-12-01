# Project Progress

## Phase 3 — Restore + real structure (branch: feature/phase3-restore-and-auth) ✅ COMPLETE

### Restore (user decision: restore first, then upgrade)
- [x] All approved pages recovered from `ba5ee70` and swept to navy/gold tokens: /login, /signup (Log in + Sign up top-right on landing), /tailored (rich-text master resume editor), /profile, /tracker (datatable), /applications/new (+ import drawer), /settings, /api/export, /api/import-job, /api/tailor-prompt, supporting libs

### Real structure
- [x] Prisma + Postgres 16 (Docker, dev instance on :5432): Users, Sessions, Profile, ProfileItem (E1..En + bullets/skills/text), Application, AIRequestLog; initial migration committed
- [x] Real auth: bcrypt 12 rounds, opaque session tokens (SHA-256-hashed at rest, 30-day TTL), httpOnly cookies (Secure in production; `FORCE_SECURE_COOKIE=false` for local http), /api/auth/login|signup|logout|me; same error for wrong email vs wrong password (no account probing); login/signup pages + AppShell session/logout rewired to the real endpoints
- [x] Master profile: /profile rebuilt — paste-CV pre-fill via the deterministic parser → review/edit inline → save to DB (transactional replace); editable header (headline, age, contacts, summary) persisted via /api/profile/header
- [x] Tailoring on the saved profile: /api/tailor loads the user's DB items (pasted CV only as fallback), per-user rate limits, AIRequestLog per call
- [x] AC3 gap-answer flow: Missing items get "Do you have this? Tell us about it." boxes; answers become `gap_answer` items in the same run, and "Save my answers & regenerate" persists them to the profile
- [x] AC5 export: /api/export renders the validated structured JSON as print-ready HTML (selectable text, navy headings + thin gold rule, source refs, 75ch measure) → browser "Save as PDF"; AI never produces files
- [x] AC7 demo mode: "Try the demo" on the landing → /tailor?demo=1 → /api/demo/tailor with the built-in sample profile + sample ad; 2 clicks to a result, no signup, no personal data

### Verification
- **33/33 tests passing** (vitest): AC1, AC2, AC3 (new: answered gaps pass the honesty gate and leave Missing; skipped stays Missing), AC4, plus AI-module units
- Live flows verified with Playwright/HTTP: signup → tracker; wrong password → server message; login → tracker; logout → landing; paste-CV → 5 items parsed → save → reload persists → header edit persists; logged-in tailor hides the CV paste box; export HTML contains name/gold rule/source refs; demo mode friendly-503 without a provider
- 22 screenshots at 390px/1440px, all 0px horizontal overflow
- Build clean; all 11 routes return 200

### Known issues / open questions
- **ILMU endpoint/model/key still unknown** — all AI paths show the friendly degraded message until `.env` is filled (that's the AC4 behaviour, verified)
- Docker Desktop uses the **WSL2** backend (confirmed live); dev Postgres runs as `verity-pg-dev` (port 5432) separate from the compose `db` (no published ports, by design)
- The `/tailored` document editor and tracker still use the old localStorage sample data until Phase 4/5 rewire them to the DB
- Tracker "Add application" saves to localStorage, not Postgres yet (Phase 4)
- CV upload is text paste (PDF/DOCX file upload still to do — SPEC allows manual entry as the first-class path)

## Next
- Phase 4: applications with status board/list on Postgres, deadlines, linked CV version, 7-day follow-up reminders; saving a tailored CV creates/updates an application
