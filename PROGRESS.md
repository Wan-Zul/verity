# Project Progress

## Phase 4 — Tracker and reminders (branch: feature/phase4-tracker) ✅ COMPLETE

Nothing was deleted — all existing pages and flows kept and upgraded in place.

### Done
- [x] Applications API (`/api/applications`): GET (list + computed reminder flags), POST (create; sets appliedAt and a 7-day followUpAt when status ≠ Saved), PATCH (status changes manage appliedAt/followUpAt; deadline/notes/cvVersionId edits; clearFollowUp), DELETE — all scoped to the logged-in user (cross-user access returns 404, verified)
- [x] Tracker page rewired to the API: same datatable UI (sortable columns, status filter, search, deadline urgency colors) + new reminder banners (deadline ≤ 7 days, follow-up due while status = Applied), inline status select with busy state, per-row remove with confirmation, empty states; row click → Tailored with the job preselected
- [x] Add-application page saves to Postgres (import-from-link drawer kept, job description stored as jobRawText)
- [x] SPEC Flow C: "Save as application" button on the tailor result creates the application (company/role/deadline from the extraction, notes carry the top 3 gaps, raw ad text stored) — demo mode keeps the button hidden
- [x] Mobile fix: sr-only labels inside the 820px table inflated document scrollWidth → replaced with aria-label attributes (a11y-equivalent, no layout leak)

### Verification
- 33/33 tests still passing
- API-level: create → 201; Applied → appliedAt today + followUpAt +7 days; deadline reminder ("Deadline in 5 days") fires; second user's PATCH → 404; delete → 200 and gone
- Browser-level (Playwright): add via form → redirects to tracker with the row; status change persists and shows appliedAt; reminder banner appears after moving a deadline close; 18 screenshots 0px overflow at 390/1440 (tracker fixed from 425px overflow)
- Build clean

### Known issues / open questions
- **ILMU endpoint/model/key still unknown** — all AI-driven paths show the friendly degraded message until `.env` is filled (AC4-verified behaviour)
- The `/tailored` rich-text editor still uses the old localStorage draft (works standalone); linking it to saved CV versions is a Phase 5/6 polish item
- Follow-up reminders are in-app only (email only if time allows, per SPEC)
- Board (kanban) view not rebuilt yet — the SPEC's board+list is served by the list view with status filter; board can be added in Phase 6 polish if time remains

## Next
- Phase 5: cover letter generator, experience-interview mode, interview prep with STAR answers (all under the same honesty rule and single AI module)
