# Verity: senior review (1 Dec 2026)

Reviewer: senior dev. Implementer: ILMUcode (junior dev).
Deadline: hackathon submission 8 Dec 2026, so 7 working days.

This folder is the review and the work plan. Read this page first, then
`design-direction.md` before any UI brief. Each file in `briefs/` is one task
for ILMUcode. Do them in the order below.

---

## 1. Verdict

Verity is a good idea, built further than most hackathon projects. The
pitch is "every bullet traces to something you actually did", and the
architecture supports it: one AI module (`src/server/ai/client.ts`),
versioned prompts, deterministic honesty checks in code rather than in the
model, an ILMU → Ollama fallback, and real tests.

Three things hold it back:

1. **One endpoint can be abused by anyone on the internet.**
   `POST /api/import-job` fetches any URL with no login (SSRF) and spends AI
   credit. Fix this before the public URL goes to the judges.
2. **The honesty check is weaker than the pitch.** It matches substrings,
   so "Java" passes against "JavaScript" and "4" passes against "14". The
   headline, summary and cover letter are never checked at all. A judge who
   tries to break it will find this in five minutes.
3. **The UI is tidy but generic.** The signature idea, the source receipt
   behind each bullet, shows up as grey "Sources: E3: …" text. It should be
   the most memorable thing on the screen.

## 2. Scorecard

| Area | Score | Strongest point | Biggest gap |
|---|---|---|---|
| Product idea | 9/10 | Honest tailoring plus a gap panel is a real differentiator | No Bahasa Malaysia output yet (now in scope) |
| Backend | 6/10 | Every query is scoped by `userId`, so no IDOR found; zod on bodies; bcrypt; hashed session tokens | SSRF in `import-job`; no migrations on deploy; seed resets passwords |
| AI | 6/10 | Single AI module, fallback, retry, budget, prompt files | Substring matching; headline, summary and letter unchecked; no eval on real output |
| UI/UX | 6/10 | Clear flows, `role="alert"` and `aria-live` used well, reduced motion respected | Focus ring fails contrast; 889-line page; the receipts idea is not visible |
| Tests | 6/10 | Vitest with an injectable fake transport | No route, auth or real-model tests |

## 3. Findings by area

### Backend
- **Stop-ship:** `src/app/api/import-job/route.ts:23-66` has no login check.
  It fetches any `http(s)` URL including `localhost` and `169.254.169.254`,
  follows redirects, and reads the whole body before the 200 KB cut. The
  6 s timer is cleared (line 50) before the body is read (line 54).
- **Stop-ship:** `/api/demo/tailor` makes 2 paid AI calls on every demo
  visit. All anonymous visitors share one rate bucket (`"demo"`,
  `"anon:import-job"`), so one bot can use the whole 200/day budget.
- **Stop-ship:** the Dockerfile never runs `prisma migrate deploy`. A fresh
  deploy has no tables. `.env.example` is referenced but missing.
- `prisma/seed.ts:15-18` resets the admin password to `admin12345` on every
  run.
- Login skips bcrypt for unknown emails (timing leak) and has no rate limit.
- `AIRequestLog` exists in the schema and is never written. The in-memory
  log grows until restart.
- Duplicated code: `loadProfileItems` in `tailor/route.ts:30-45` and
  `server/context.ts:30-45`; claim helpers in `honesty.ts` and
  `honesty-internal.ts`.

### AI
- `src/server/honesty.ts:63-66` uses `includes()`, which is substring
  matching. "git" is found inside "digital", "rest" inside "interest",
  "4" inside "14".
- Trailing punctuation stays on words (`honesty.ts:46` keeps `.`), so
  "tool." fails against "tool," and good bullets get dropped.
- The stopword list hides real claims: "led", "team", "members",
  "students", "built" (`honesty.ts:33-41`). "Led a team of 8" is never
  checked.
- Headline and summary go to the user unchecked (`tailor/route.ts:193-194`).
  The cover letter is unchecked (`cover-letter/route.ts:57-63`), and its
  empty-profile guard at line 35 only fires when ad text exists.
- Gap answers prove themselves: `tailor/route.ts:116` and `:143` put the
  requirement's own words into the source text.
- `computeGaps` marks "Strong communication skills" as matched if any
  bullet contains "skills".
- `cv-parser.ts:39-41` finds the skill "Git" inside "Digital".
- `client.ts`: no JSON mode or `max_tokens`; the retry message does not say
  what was wrong; one bad bullet fails the whole CV; failed calls don't
  count toward the budget; worst case is about 8 minutes for one tailor.
- Prompt files are sorted as strings (`prompts.ts:14`), so `v10` would sort
  before `v2`. Front matter is sent to the model.
- No Malay support anywhere. Settings shows a disabled "Bahasa Malaysia
  (soon)" option.

### UI/UX
- The focus ring is gold `#c9a24b` on white, about 2.4:1. WCAG 1.4.11 needs
  3:1. Every keyboard user sees a faint ring.
- `src/app/(app)/applications/new/page.tsx` is 889 lines with about 25
  `useState`s. Its tabs have no `tabpanel` or arrow keys. Rewrite and
  Regenerate overwrite the user's edits without asking.
- Tracker rows use `<tr onClick onKeyDown>`. Pressing Enter on the status
  select or the delete button also opens the job.
- Dead links: landing "Tailor my CV" → `/tailor`, login "Try the demo" →
  `/tailored`. Both 404.
- `SourceChip` is never used. Bullets show internal ids ("E3: …").
- AppShell highlights nothing on `/applications/*`. The mobile drawer
  ignores Escape. Anonymous demo users see Tracker and Profile links that
  fail.
- Settings: the language select does nothing, the delete copy says "from
  this device" when the account is deleted on the server, and it uses
  `alert()`.
- Inter is loaded twice. `design-system/verity/` describes a teal/orange
  system the code never used. "CV" and "resume" are mixed. Both "Saved" and
  "Pending" exist. The UI promises a follow-up reminder that is never sent.

## 4. Work order

| Day | Briefs |
|---|---|
| 1 | P0-1, P0-2, P0-3, P0-4 |
| 2 | A1, A2, A3 |
| 3 | A4, A5, A6 |
| 3–4 | A7 (English / Bahasa Malaysia) |
| 4 | U1, U2 |
| 5 | U3, U4 |
| 6 | U5, U6, A8 if time allows |
| 7 | Verify and rehearse (section 6) |

A briefs come before U briefs: U2 shows what the honesty layer produces, so
the layer should be right first. If a day slips, drop A8 first, then the
`not-found`/`loading` pages in U6. Never drop P0.

## 5. How ILMUcode works on a brief

1. Read the whole brief, then open every file it lists. Don't start coding
   until you can say in one sentence what will change.
2. One brief per branch: `fix/<brief-id>`, for example `fix/P0-1-import-job`.
3. Change only the files the brief names. If you need another file, stop
   and say why in your report.
4. Every brief has a **Done when** list. All items must pass, and so must:
   ```
   npm test
   npm run lint
   npx tsc --noEmit
   ```
5. Report back with: files changed, commands run with results, anything you
   skipped, anything you were unsure about.
6. Don't add dependencies unless the brief says so.
7. Each brief has a **Lesson**. That is the reason behind the task. Learn it,
   because the next brief assumes it.

## 6. Final verification (day 7)

- `npm test`, `npm run lint`, `npx tsc --noEmit` all green.
- `python test_data/verify_layout.py` at 390 px and 1440 px: no horizontal
  overflow.
- Failure drills: ILMU key removed, Ollama stopped, both off. Each should
  give a result or the friendly message, never a blank page.
- `docker compose down && docker compose up -d` on a fresh volume: app
  starts with tables and seeded users.
- Keyboard-only run through landing → demo → sign up → profile → new
  application → tracker.
- Run the demo script once in English and once in Bahasa Malaysia.
