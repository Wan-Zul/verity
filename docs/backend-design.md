# Backend design: onboarding, resume builder, PDF, dashboard

Scope: the next slice of Verity (profile onboarding, resume parse/generate, photo, server PDF,
richer applications, dashboard). Everything stays in the one Next.js app. No new services.

## 1. Stack

Reuse what is there: Next.js 14 App Router route handlers, Prisma 5 + PostgreSQL, zod 4, vitest.
Already installed and used by this design: `unpdf` (PDF text), `mammoth` (DOCX text),
`@react-pdf/renderer` (server PDF). No new dependencies.
All AI goes through `runAI` in `src/server/ai/client.ts` (timeouts, 1 retry, queue of 2, per-user limit).

Config change: `next.config.mjs` gets `experimental.serverComponentsExternalPackages: ["@react-pdf/renderer"]`
(Next 14 bundling breaks it otherwise). Routes that use `unpdf`/`mammoth`/react-pdf set `export const runtime = "nodejs"`.

## 2. Resources and roles

One role matters: the owner (`role: "user" | "admin"`; admin gets no extra access to these resources).
Every row is scoped by `userId = getCurrentUser().id`. No cross-user reads exist.

| Resource | Fields that change | Owner can | Others |
|---|---|---|---|
| Profile | + `photo`, `photoMime`, `skillGroups`, `onboardedAt` | read, update, set photo, complete onboarding | none |
| ProfileItem | `type` adds `certification`, `award` | create/replace (POST /api/profile), read | none |
| Application | + `companyEmail`, `companyPhone`, `companyAddress`, `location`, `jobUrl`, `tailoredCv`, `tailoredAt`; - `cvVersionId` | CRUD | none |
| Resume draft (not stored) | parse/generate output | create (returned only) | none |
| Dashboard (derived) | read-only aggregate | read | none |

## 3. Database schema (migration `profile_resume_dashboard`)

```prisma
model Profile {            // existing fields unchanged
  photo       Bytes?       // <= 2 MB, JPEG/PNG/WebP, sniffed
  photoMime   String?      // set from sniffed type, never from the client header
  skillGroups Json?        // [{ category: string, items: string[] }]; "Languages" is a normal group
  onboardedAt DateTime?    // UTC; null = show onboarding
}
model Application {        // existing fields unchanged except cvVersionId (dropped)
  companyEmail   String?
  companyPhone   String?
  companyAddress String?
  location       String?
  jobUrl         String?
  tailoredCv     Json?     // StoredTailoredCVSchema (below)
  tailoredAt     DateTime?
  status         String @default("Saved") // APPLICATION_STATUSES
}
```

Hand-added SQL in the same migration (after the generated DDL):

```sql
UPDATE "Application" SET "status" = 'Interview' WHERE "status" = 'Assessment';
-- existing users with a saved profile must not be pushed back into onboarding
UPDATE "Profile" SET "onboardedAt" = now()
WHERE "userId" IN (SELECT DISTINCT "userId" FROM "ProfileItem");
```

- Keys/indexes: unchanged (`Application @@index([userId])`, `ProfileItem @@unique([userId, sourceId])`).
  Per-user row counts are small; dashboard reads one user's rows by `userId`.
- `status` and `ProfileItem.type` stay `String`; zod is the gate (no DB enum, avoids migrations per value).
- Photo in Postgres `bytea` (2 MB cap): no object store needed; backups include it.
- Deletion: everything cascades from `User` (`/api/delete-my-data` covers photo and tailored CVs).

New exports in `src/server/schemas.ts` (single source; tracker page, new-application page,
`src/lib/types.ts`, `src/lib/store.ts`, `src/lib/sample-data.ts`, `cv-parser.ts` import or mirror these):

```ts
export const APPLICATION_STATUSES =
  ["Saved", "Applied", "Pending", "Interview", "Offer", "Hired", "Rejected"] as const;
export const ITEM_TYPES = ["work", "project", "society", "education", "volunteer",
  "certification", "award", "gap_answer"] as const;
export const SkillGroupsSchema = z.array(z.object({
  category: z.string().trim().min(1).max(60),
  items: z.array(z.string().trim().min(1).max(60)).max(50),
})).max(20);
export const StoredTailoredCVSchema = z.object({ headline: z.string(), summary: z.string(),
  bullets: z.array(z.object({ text: z.string(), sourceIds: z.array(z.string()),
    section: z.enum(["experience", "education"]) })), skills: z.array(z.string()) });
export const ResumeDraftSchema = z.object({
  header: z.object({ name, headline, email, phone, location, summary }), // each z.string().nullable()
  skillGroups: SkillGroupsSchema,
  items: z.array(z.object({ type: z.enum(ITEM_TYPES minus "gap_answer"), title: z.string().min(1),
    org: z.string().default(""), period: z.string().default(""),
    bullets: z.array(z.string()), skills: z.array(z.string()) })),
});
export const GeneratedResumeSchema = z.object({ headline: z.string().min(1), summary: z.string().min(1),
  items: z.array(z.object({ sourceId: z.string().regex(/^E\d+$/), bullets: z.array(z.string().min(1)) })) });
// ExtractedJobSchema adds: companyEmail, companyPhone, companyAddress: z.string().nullable()
```

Seed (`prisma/seed.ts`): `user@example.com` gets header fields, items in every type except
`gap_answer`, 3-4 skill groups incl. Languages, `onboardedAt`, and a photo read from a new raster file
`public/seed/avatar.png` (public/ has only SVGs today; SVG is not an allowed type). Plus 14 applications with
`createdAt` spread over the last 70 days relative to seed time, every status present, `appliedAt` set on
all non-Saved, 3+ deadlines inside the next 7 days. Only runs when that user has 0 items and 0 applications,
so a re-run never overwrites real data. Existing production guard (`ALLOW_SEED`) unchanged.

## 4. API

All routes: 401 `{ error: "Log in first." }` without a session; errors are `{ error: string }`;
400 on zod failure with the first issue message (existing pattern). AI routes map
`RateLimitError` -> 429 and `FriendlyAIError` -> 503 like `/api/tailor`.

| Method | Path | Request | 200 response | Other codes |
|---|---|---|---|---|
| GET | /api/auth/me | - | `{ user: { id, email, name, role, onboarded } \| null }` | - |
| POST | /api/profile/complete | - | `{ ok: true, onboardedAt }` (idempotent; upsert keeps first value) | 401 |
| GET | /api/profile | - | `{ profile, items }`; profile now has `skillGroups`, `onboardedAt`, `hasPhoto`, never `photo` bytes | 401 |
| POST | /api/profile | unchanged; `ItemSchema.type` = `z.enum(ITEM_TYPES)` | unchanged | 400, 401, 413, 422 |
| PUT | /api/profile/header | existing body + `skillGroups: SkillGroupsSchema.nullable().optional()`, `name: z.string().trim().min(1).max(100).optional()` (updates `User.name`, same transaction) | `{ profile }` without photo bytes | 400, 401 |
| GET | /api/profile/photo | - | image bytes, `Content-Type: photoMime`, `Cache-Control: private, no-cache`, `X-Content-Type-Options: nosniff` | 401, 404 none |
| PUT | /api/profile/photo | multipart `file` | `{ ok: true }` | 400 no file, 401, 413 > 2 MB, 415 not JPEG/PNG/WebP |
| DELETE | /api/profile/photo | - | `{ ok: true }` (sets both columns null) | 401 |
| POST | /api/resume/parse | multipart `file` | `{ draft: ResumeDraft, source: "ilmu"\|"ollama"\|"parser", degraded: boolean }` | 400, 401, 413 > 5 MB, 415, 422 |
| POST | /api/resume/generate | `{}` | `{ draft: { headline, summary, items: [{ sourceId, bullets }] }, dropped: [{ sourceId, text, reason }], ai: { source, latencyMs, fallbackUsed } }` | 401, 422 empty profile, 429, 503 |
| GET | /api/resume/pdf[?applicationId=] | - | `application/pdf`, `Content-Disposition: attachment; filename="cv-<slug>.pdf"` | 401, 404, 422 |
| GET | /api/applications | - | `{ applications: [...] }` (list, newest first, + `reminders`) | 401 |
| GET | /api/applications?id= | - | `{ application }` incl. `jobRawText`, `tailoredCv`, `tailoredAt` | 401, 404 not owned |
| POST | /api/applications | CreateBody + contact fields | `201 { application }` | 400, 401 |
| PATCH | /api/applications?id= | PatchBody + contact fields; `cvVersionId` removed | `{ application }` | 400, 401, 404 |
| DELETE | /api/applications?id= | unchanged | `{ ok: true }` | 400, 401, 404 |
| POST | /api/import-job | unchanged | adds `companyEmail`, `companyPhone`, `companyAddress` | unchanged |
| POST | /api/tailor | unchanged | unchanged | unchanged |
| GET | /api/dashboard | - | see below | 401 |

Route details:

- **Contact fields** (POST/PATCH): `companyEmail: z.string().trim().email().max(200)`, `companyPhone: max(40)`,
  `companyAddress: max(300)`, `location: max(100)`, `jobUrl: z.string().url().max(2000)` refined to
  `http:`/`https:` only; each `.nullable().optional()`, `""` stored as `null`. `serialize()` adds the five
  fields + `tailoredAt` (ISO) and drops `cvVersionId`. Status enum = `APPLICATION_STATUSES`.
- **/api/resume/parse**: reject on `Content-Length` > 5 MB before buffering, then re-check `file.size`.
  Sniff bytes: PDF starts `%PDF-`; DOCX starts `PK\x03\x04` and the buffer contains `word/document.xml`
  (zip entry names are stored uncompressed). Text: `unpdf` `extractText(..., { mergePages: true })` or
  `mammoth.extractRawText({ buffer })`, capped at 100 000 chars. Extraction throws -> 422 "Couldn't read that
  file". `text.trim().length < 200` -> 422 "This file looks scanned. Fill the form instead."
  AI: `runAI({ feature: "parse-resume", system: loadPrompt("parse-resume"), user: text.slice(0, 20_000),
  schema: ResumeDraftSchema })`, then `groundResumeDraft(draft, text)` (pure, in `src/server/resume.ts`):
  drops any bullet/title/org/skill/header value whose claim words or numbers are not in the extracted text
  (same `claims.ts` matcher as `groundJob`). On `FriendlyAIError` (incl. rate limit): fall back to
  `parseCVText(text)`, header null, `skillGroups: []`, `source: "parser"`, `degraded: true`; 0 items -> 422.
  Nothing is written to the DB.
- **/api/resume/generate**: loads items like `loadProfileItems` in `/api/tailor` (+ header, skillGroups).
  Empty -> 422 "Your profile is empty...". Prompt `generate-resume`, schema `GeneratedResumeSchema`.
  Honesty: each bullet becomes `{ text, source_ids: [sourceId], section: "experience" }` and goes through
  `validateTailoredCV` against that item only; unknown `sourceId` -> dropped; an item left with 0 bullets
  keeps its saved bullets. Headline/summary go through `factsTraceToItems` against all items + skill
  group text + saved header; on failure the saved value is returned and the reason added to `dropped`.
  Returns a draft only; the client merges it into the full item list (order preserved, since
  `POST /api/profile` replaces all items and renumbers `E1..En`) and saves via `/api/profile` + `/api/profile/header`.
- **/api/resume/pdf**: `applicationId` given -> `findFirst({ id, userId })`; missing or `tailoredCv` null -> 404
  (same message for both). `tailoredCv` re-validated with `StoredTailoredCVSchema`; invalid -> 422
  "Tailor this job again". No id -> master CV from Profile + items grouped by type (`gap_answer` excluded) +
  skillGroups; 0 items -> 422. Render: `renderToBuffer(<ResumeDocument data={...} />)` with
  `src/server/pdf/ResumeDocument.tsx`; photo embedded for JPEG/PNG only (react-pdf has no WebP support).
  Filename slug: `[a-z0-9-]` from company or user name, max 40 chars. `Cache-Control: private, no-store`.
- **/api/import-job + extract prompt v3**: add `prompts/extract-job-ad.v3.md` (loader picks latest).
  `groundJob` applies the same `keep()` to `companyEmail`, `companyPhone`, `companyAddress`.
- **/api/tailor**: when `applicationId` is given (ownership already checked by `findFirst`), after the
  honesty gate: `application.update({ tailoredCv: { headline, summary, bullets: validBullets, skills:
  validatedSkills }, tailoredAt: new Date() })`. Response unchanged. Status is not changed automatically.
- **/api/dashboard**: `findMany({ where: { userId }, select: { id, company, role, status, deadline,
  appliedAt, createdAt } })` then `buildDashboard(apps, now)` from `src/server/dashboard.ts` (pure):

```ts
{
  counts: Record<Status, number>,           // every status present, 0 when none
  total: number,
  weekly: { weekStart: "YYYY-MM-DD", added: number, applied: number }[], // 12 items, oldest first,
                                            // weeks start Monday 00:00 UTC; added by createdAt, applied by appliedAt
  funnel: { applied, interview, offer, hired }, // cumulative: applied = appliedAt != null OR status in
                                            // Applied..Hired; interview = Interview|Offer|Hired; offer = Offer|Hired
  upcomingDeadlines: { id, company, role, status, deadline }[], // today 00:00 UTC .. now + 7 days,
                                            // excludes Hired/Rejected, soonest first
  recent: { id, company, role, status, createdAt }[],          // 5 newest by createdAt
}
```

Pagination: none on `/api/applications` or dashboard input. This is a personal tracker (expected < 200 rows
per user); revisit if a user passes 500.

## 5. Auth and authorization

- Login unchanged: email + bcrypt password, opaque 32-byte token in httpOnly `verity_session` cookie,
  SHA-256 stored in `Session`, 30-day TTL, `SameSite=Lax`, `Secure` in production.
- Every new route calls `getCurrentUser()` first and returns 401 before reading the body.
- Object-level checks live in the route handler, always as `findFirst({ where: { id, userId: user.id } })`
  (never `findUnique({ id })`), returning 404 for not-found and not-owned alike. Profile and photo routes
  have no id parameter: they only ever touch `userId = user.id`, so there is nothing to guess.
- CSRF: state-changing routes are JSON or multipart behind `SameSite=Lax`; unchanged from today.

## 6. Background jobs and integrations

No queue or cron. All work is in-request:

| Integration | Where | Timeout | Retry |
|---|---|---|---|
| ILMU API / Ollama | `runAI` | `AI_TIMEOUT_MS` (60 s) per call | 1 retry on invalid JSON, then next provider; queue max 2 |
| PDF/DOCX text extraction | `/api/resume/parse` | 15 s `Promise.race` -> 422 | none |
| react-pdf render | `/api/resume/pdf` | none beyond platform; input bounded by zod limits | none |
| Job page fetch | `/api/import-job` (unchanged `safeFetchText`) | 6 s, 200 KB | none |

## 7. Non-functional

- **Caching**: none server-side. Photo and PDF responses are `private`; prompts cached in memory by `loadPrompt`.
- **Rate limits**: parse and generate each make one `runAI` call, so they use the existing per-user limit
  (20/min) and daily ILMU budget. Photo/PDF routes are CPU-only and owner-scoped; no extra limiter.
- **Logging**: AI calls already logged by `runAI` (feature names `parse-resume`, `generate-resume`).
  Never log extracted resume text, photo bytes or contact fields.
- **Backups**: Postgres dump covers photos and tailored CVs (bytea/jsonb).
- **Environments**: dev (Windows, native Prisma engine) and Docker/Alpine (`linux-musl` engine); migration
  applied with `prisma migrate deploy` on start like the existing ones.

## Security notes

- Uploads: size checked from `Content-Length` and again from `file.size`; type from magic bytes only
  (JPEG `FF D8 FF`, PNG `89 50 4E 47 0D 0A 1A 0A`, WebP `RIFF....WEBP`; PDF `%PDF-`; DOCX zip + `word/document.xml`).
  SVG, GIF and HTML are rejected. Stored `photoMime` is the sniffed type.
- Photo served with `nosniff` and the stored type only, never `text/html`; not publicly reachable.
- AI routes reuse the per-user AI limit; parse falls back to the deterministic parser instead of failing.
- No raw HTML from user data: React escapes in the app; react-pdf renders text nodes, not HTML;
  `jobUrl` restricted to http(s) so it can't become a `javascript:` link. The legacy `/api/export` keeps `esc()`.
- PDF input validated: `tailoredCv` re-parsed with zod before render; master data comes from zod-validated
  writes; header filename uses a sanitised slug (no header injection).
- Honesty: generate and parse outputs are grounded in the user's own text by deterministic code, never by the model.
- `/api/profile` GET and header PUT must `select` away `photo` (today they return the raw row).

## Tests (vitest, pure functions, AI via `setTransport`)

- `tests/dashboard.test.ts`: counts include every status; 12 Monday-UTC buckets with boundary dates;
  funnel cumulative (Hired counts in all four, Rejected with `appliedAt` counts in applied only);
  deadline window (today in, yesterday out, day 7 in, Hired/Rejected out); recent is 5 newest; empty input.
- `tests/uploads.test.ts`: resume sniff accepts PDF/DOCX, rejects plain zip, renamed EXE, text;
  image sniff accepts JPEG/PNG/WebP, rejects SVG/GIF; size limit helpers at 2 MB / 5 MB boundaries.
- `tests/resume-parse.test.ts`: `groundResumeDraft` drops invented employer/number/skill; text < 200 chars
  flagged scanned; transport failure -> `parseCVText` fallback with `source: "parser"`.
- `tests/resume-generate.test.ts`: invented number dropped; item with all bullets dropped keeps saved
  bullets; unknown `sourceId` dropped; ungrounded summary replaced by saved summary.
- `tests/job-extract.test.ts` (extend): contact fields kept when in the ad, nulled when not.
- `tests/schemas.test.ts`: `APPLICATION_STATUSES` exact order, no `Assessment`; `ITEM_TYPES` has
  `certification`/`award`; `SkillGroupsSchema` limits; `jobUrl` rejects `javascript:`; `StoredTailoredCVSchema`
  accepts what `/api/tailor` stores.
- `tests/resume-pdf.test.ts`: rendering master and tailored fixtures returns a buffer starting `%PDF`;
  WebP photo is skipped without throwing.
- Update `tests/final-checklist.test.ts` only if `/api/export` is removed.

## 8. Risks and open questions

1. **Pending meaning changed.** Old comment: "tailored CV created, not sent". New order puts it after Applied
   (awaiting reply). Confirm; the UI copy and seed follow the answer.
2. **Funnel without history.** No status history table, so a job rejected after interview counts only as
   applied. Adding `ApplicationEvent` would fix it; not in scope.
3. **Deadline timezone.** Routes store `new Date(d + "T23:59:59")` in server local time. In the UTC container
   that is fine; on the Windows dev box it is not. Suggest `"T23:59:59Z"` in the same change.
4. **WebP in PDF.** react-pdf can't embed WebP. Options: skip it (proposed), or convert to PNG client-side before upload.
5. **Headline/summary not checked in `/api/tailor` today.** Generate adds that check; tailor should get it too.
6. **DOCX zip bombs.** mammoth inflates the whole document; 5 MB upload cap limits but doesn't remove this.
   Fallback: reject when extracted text > 100 000 chars (already capped) and watch memory.
7. **`name` on header PUT** is a small extension of the brief so a parsed name can be saved (`User.name`).
8. **`/api/export` (HTML print)** overlaps `/api/resume/pdf`. Keep until the client switches, then remove.
9. **AI log is in memory** (`AIRequestLog` table unused); restart loses it. Pre-existing, not addressed here.
