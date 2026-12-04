# Project Progress

## Phase 7 — Final checks (branch: feature/phase7-final, includes all phases) ✅ COMPLETE

### Done
- [x] README final pass: "Try it" section (demo accounts + the core flow in one paragraph), **How the honesty guard works** (6-point explainer: numbered items, source IDs, deterministic claim scan, gaps-not-fabrications, STAR/letter gates, untrusted input), **The AI model** section (ILMU primary + Ollama fallback + the ONE-module guarantees), tests, AC1–AC8 table, updated repo layout
- [x] AC1–AC8: AC1–AC4 automated (acceptance tests, mocked provider); AC5 export shape + AC6 reboot config + AC7 demo page exists + AC8 page flow + submission hygiene all checked in `tests/final-checklist.test.ts`; AC5/AC6/AC8 marked manual with exact steps in the README table
- [x] Secrets & real-data audit: `.env` not tracked; git-history scan clean (only the README's `eyJ...` placeholder example matched); test_data contains only the documented fake sample persona; CHANGE-ME placeholders confirmed in .env.example; demo seed credentials documented as intentional
- [x] `docker compose config` valid (all services `restart: unless-stopped`, healthcheck gating)
- [x] Final verification: build clean, **53/53 tests**, all 9 routes serving (health 403 for anonymous = role enforcement), backup script previously tested live

### Acceptance status (AC1–AC8)
- AC1 ✅ automated · AC2 ✅ automated · AC3 ✅ automated · AC4 ✅ automated (+ live)
- AC5 ⚙️ manual (Export as PDF → print view, selectable text — navy/gold template)
- AC6 ⚙️ manual (reboot PC with Docker Desktop auto-start; all services restart)
- AC7 dropped (2026-12-04): the landing page no longer links to the demo; /demo still works by direct link, no signup
- AC8 ⚙️ manual (run the flow with the real user)

## Remaining before submission (all on you)
1. **ILMU_API_BASE_URL / ILMU_API_KEY / ILMU_MODEL** in `.env` — every AI feature currently shows the verified friendly degraded message without them
2. **CF_TUNNEL_TOKEN + PUBLIC_HOSTNAME** — the public HTTPS URL for judges
3. Merge the phase branches into `main` on GitHub (feature/phase1-infra → … → phase7-final, in order) — they are stacked, so merging phase7-final brings everything
4. Manual passes: AC5 (export), AC6 (reboot), AC8 (real user)
5. Demo video (~2 min, per SPEC §12) and submission before 8 Dec 12pm MYT

## Known issues
- All AI features degrade gracefully (friendly message) until the ILMU key is set — by design (AC4)
- Seeded demo passwords are intentionally public for judges; rotate the admin password after judging if the deployment stays up
- Email reminders, ATS keyword check, BM/EN toggle, insights dashboard not built (out of remaining time; in-app reminders, gap panel and the core flows cover the P0s)
