# Project Progress

## Phase 5 — Roles, unified application+tailor flow, page restructure (branch: feature/phase5-roles-flow) ✅ COMPLETE

Per the user's additional instructions; nothing else was deleted.

### Done
- [x] **Roles:** `role` column on User (user|admin) + migration; role in the session; `/api/health` and the `/health` page are admin-only (403 / "Admin access only" for users and anonymous)
- [x] **Seeded accounts** (`prisma/seed.ts`, `npm run` via `npx tsx prisma/seed.ts`):
  - admin@example.com / admin12345 (admin — sees Health)
  - user@example.com / user12345 (user — Tracker + Profile only)
- [x] **Top bar removed everywhere except the landing page:** root layout renders no global header; the landing page has its own `LandingNav` (Log in + Sign up top-right); login/signup pages are bare centered cards; app pages use the AppShell (with its own mobile top bar)
- [x] **Sidebar restructured:** user = Tracker + Profile (+ Settings/Log out at the bottom); admin additionally gets Health; Tailor/Tailored entries removed from the sidebar
- [x] **Unified application flow** at `/applications/new` (3 steps, one route):
  1. Job details (form + import-from-link drawer, as before)
  2. Create → saved as **Pending** (resume not sent yet)
  3. **Tailor the resume** — AI tailors from the saved profile against this job (ad pre-filled from the application's stored text), bullets with E1..En source IDs, gap panel with Matched/Rephrased/Missing + AC3 answer boxes, dropped-bullets section, Export as PDF, and "I've sent it — mark as Applied" (sets appliedAt + the 7-day follow-up)
- [x] **Pending status** added to the lifecycle (Saved → Pending → Applied → …); appliedAt/followUpAt only set on Applied
- [x] `/api/tailor` accepts `applicationId` (loads/stores the job's raw text — tailoring always happens in the context of a tracked job)
- [x] Tracker rows: click → `/applications/new?job=<id>` opens the tailor step directly; Pending chip in the status list
- [x] Standalone `/tailor` and `/tailored` routes removed (functionality lives in the flow now); AC7 demo mode moved to a self-contained `/demo` page ("Try the demo" on the landing → 2 clicks to the result, no signup)

### Verification
- 33/33 tests passing; build clean; all routes 200 (401/403 where required)
- Roles (API + browser): admin /api/health 200 + health table renders; user and anonymous → 403/"Admin access only"; user sidebar = Tracker+Profile, no Health
- Top bar: 0 headers on /login, /signup and all app pages; landing keeps Log in/Sign up
- 3-step flow (browser): create → Pending; tailor step opens with the ad pre-filled; friendly AI-unreachable banner without a provider (AC4); tracker row click reopens the tailor step; "mark as Applied" wired to the follow-up logic
- 18 screenshots at 390/1440, all 0px overflow

### Known issues / open questions
- **ILMU endpoint/model/key still unknown** — the AI paths (tailor, import, demo) show the friendly degraded message until `.env` is filled
- The seeded demo credentials are for trying the app; change them (or the admin password) before the public deployment
- Phase 5 AI features (cover letter, experience interview, STAR prep) deferred to the next phase — they now build on the application-context tailor API
- Old screenshots from prior phases remain in test_data/screenshots (history)

## Next
- Phase 6: cover letter generator, experience-interview mode, STAR interview prep (application context), polish + hardening (rate limits on remaining routes, delete-all-data with real DB purge, backup script, reboot check)
