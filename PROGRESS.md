# Project Progress

## Done
- [x] Design system (ui-ux-pro-max) + design plan (frontend-design) — `design-system/verity/`
- [x] App core: Next.js 14 + React + Tailwind, AI module (Ilmu primary → Ollama fallback), honesty claim scan, versioned prompts
- [x] **UI restructure (user request, this pass):**
  - AppShell left sidebar: Tailored / Profile / Tracker nav + Settings & Log out bottom-left; collapse persists (localStorage); mobile off-canvas drawer + top bar
  - Login + signup pages (validated forms, localStorage session, redirects to /tracker); Log in / Sign up buttons top-right of the landing page
  - `/tailored`: two-pane workspace — right: master resume as a Word-like rich-text document (contentEditable, bold/italic/lists/heading toolbar, formatted CV with source refs, autosaved draft, Export as PDF); left: AI prompt panel with job selector from the tracker, conversation history, undo last change (Ctrl/Cmd+Enter to send)
  - `/profile`: redesigned — circular initials avatar, name, age, contact, headline, then Work/Projects/Society/Education sections; editable name/age header (saves to localStorage)
  - `/tracker`: full datatable — sortable columns (Company/Role/Status/Deadline/Applied), status filter, search, deadline urgency colors, row click → tailors that job; Add application button
  - `/applications/new`: add-application form (title, company, description, status, deadline, notes) + collapsible "Import from link" panel — paste a job URL, `/api/import-job` fetches it (6s timeout, 200KB cap, HTML→text) and AI-extracts fields to autofill; friendly fallback if fetch or AI fails
  - `/settings`: language placeholder + delete-all-data (confirm flow)
  - New API routes: `/api/tailor-prompt` (AI document editing with honesty rules: no new claims, source refs preserved), `/api/import-job`; new prompt `prompts/tailor-prompt.v1.md`
  - `src/lib/store.ts`: localStorage store (session, applications, draft CV, profile)
- [x] Verification: `npm run build` clean; all 9 routes 200; Playwright flow test — import panel opens (desktop+mobile), form saves, new row appears in tracker; 16 page/viewport screenshots at 390/1440 with 0px horizontal overflow (`test_data/verify_layout.py`, `verify_add_application.py`, screenshots in `test_data/screenshots/`)
- [x] Earlier passes: impeccable critique fixes (contrast ≥4.5:1, degraded banner, flagged bullets, export route), web-design-guidelines fixes (a11y, forms, transitions, theming)

## In Progress
- [ ] None

## Next
- [ ] Real Ilmu API key in `.env` (ILMU_BASE_URL, ILMU_API_KEY, ILMU_MODEL) — currently on the graceful sample fallback (AC4 path)
- [ ] Docker Compose + Cloudflare tunnel (DESIGN.md task 1)
- [ ] Real auth (Prisma + Postgres, hashed passwords) — login/signup are UI-only for now (localStorage session)
- [ ] Rich-text editor export (current /api/export uses sample data; editor-content PDF export is a follow-up)
- [ ] AI-edit honesty check on `/api/tailor-prompt` responses (currently prompt-enforced; server-side claim scan on returned HTML is a follow-up)

## Open questions
- Ilmu credit terms + API details (DESIGN.md §9.1)
- Cloudflare domain/tunnel setup (§9.2)
- Real user + test data availability (§9.3)

## Known issues
- Import-from-link works end-to-end but returns the friendly "AI unreachable" message until the Ilmu key is configured
- Auth is client-side only; logout visible only when a session exists
