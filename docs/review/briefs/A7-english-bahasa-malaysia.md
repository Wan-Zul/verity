# A7: Resume in English or Bahasa Malaysia

**Priority:** P1 · **Size:** L · **Branch:** `feat/A7-language`
**Needs:** A2 (the language-independent claim check), A6 (fewer files moving)

## Goal
The user picks English or Bahasa Malaysia for each resume, with a default
in Settings. The tailored resume, cover letter, interview answers and PDF
export come out in that language. The honesty gate still works. CVs written
in Malay can be imported.

## Lesson
Two lessons:
1. **Language is data, not a translation pass.** Store the choice on the
   records that produce text (`Profile` default, `Application` choice) and
   pass it down. Don't translate English output afterwards, because that
   would put text past the honesty gate.
2. **Prompts stay in files.** DESIGN.md says "no prompts inline in code".
   The Malay instruction is a prompt, so it goes in `prompts/` like the
   others.

UI chrome (buttons, menus) stays English for now. Only the *document* the
user sends changes language. Say this in the Settings help text.

## Files
- `prisma/schema.prisma` + migration
- `prompts/language-ms.v1.md` (new)
- `src/server/prompts.ts` (helper)
- `src/app/api/profile/header/route.ts`, `src/app/api/applications/route.ts`
- `src/app/api/tailor/route.ts`, `src/app/api/cover-letter/route.ts`, `src/app/api/interview-prep/route.ts`
- `src/app/api/export/route.ts`
- `src/server/cv-parser.ts`
- `src/app/(app)/settings/page.tsx`, `src/app/(app)/applications/new/page.tsx`
- `test_data/cv_sample_ms.txt` (new), `tests/language.test.ts` (new)

## Steps
1. **Schema.** `Profile.preferredLanguage String @default("en")` and
   `Application.language String @default("en")`. Values are `"en" | "ms"`.
   Migration: `npx prisma migrate dev --name resume_language`.
2. **Prompt file** `prompts/language-ms.v1.md`, roughly:
   > Write every human-readable value (headline, summary, bullet text,
   > letter, STAR answers) in Bahasa Malaysia, formal resume register, as
   > used in Malaysia (not Indonesian). Keep company names, product names,
   > tool and technology names, course names and all numbers exactly as
   > written in the profile items. JSON keys, `source_ids` and `section`
   > values stay exactly as specified.
3. `prompts.ts`: add
   `withLanguage(system: string, lang: "en" | "ms") => lang === "ms" ? system + "\n\n" + loadPrompt("language-ms") : system`.
4. **APIs.**
   - Profile header PUT Body: add `preferredLanguage: z.enum(["en","ms"]).optional()`.
   - Applications `CreateBody` / `PatchBody`: add
     `language: z.enum(["en","ms"]).optional()`. On create, default to the
     profile's `preferredLanguage`.
   - Tailor body: add `language: z.enum(["en","ms"]).optional()`. Resolve
     it as: application's language → body → profile default → `"en"`.
   - Wrap the `tailor-cv`, `cover-letter` and `star-answers` system prompts
     with `withLanguage`. **Not** `extract-job-ad`: requirements stay in the
     ad's own language.
5. **Honesty.** No change if A2 is done, because claims are numbers, names,
   tools and concept groups. Add to `LEAD_CONCEPTS` any Malay words you see
   the model use in testing and report them.
6. **Export** (`export/route.ts`): accept `language` in the body. Set
   `<html lang="ms">` and use headings
   `{ en: ["Summary","Experience","Education","Skills"], ms: ["Ringkasan","Pengalaman","Pendidikan","Kemahiran"] }`
   (lines 56, 92-107).
7. **Malay CV import** (`cv-parser.ts`):
   - `SECTION_KEYWORDS` (lines 16-22): add
     `pendidikan|akademik|kelayakan` → education;
     `pengalaman kerja|pengalaman|pekerjaan` → work; `projek` → project;
     `kepimpinan|persatuan|kelab|kokurikulum` → society;
     `sukarelawan|kesukarelawanan` → volunteer.
   - The entry regex (line 114) accepts ` di ` like ` at `.
   - The period regex (line 117) also accepts Malay months: Jan, Feb, Mac,
     Apr, Mei, Jun, Jul, Ogos, Sep, Okt, Nov, Dis, and "Kini" for Present.
8. **UI.**
   - Settings: make the select real. Options "English" and "Bahasa
     Malaysia", saved with the profile header PUT on change, with a
     `role="status"` "Saved". Help text: "The language your resume, cover
     letter and interview answers are written in. Menus stay in English."
   - New application form: a two-option radio group "Resume language",
     defaulting to the profile setting. Send it with create and tailor.
9. **Test data and tests.**
   - `test_data/cv_sample_ms.txt`: the same fake persona as
     `cv_sample.txt`, written with Malay headings and months.
   - `tests/language.test.ts`: `parseCVText` on it gives the same item
     count and types as the English sample. Then use a fake transport that
     returns a Malay tailored CV. The bullet
     "Membina 14 REST endpoint dalam Node.js untuk alat rekonsiliasi
     dalaman" citing the intern item is kept, and
     "Mengetuai pasukan 10 orang" citing it is dropped.

## Done when
- Picking Bahasa Malaysia gives a Malay resume, letter and prep; the PDF
  has Malay headings and `lang="ms"`.
- The Malay sample CV imports into the same items as the English one.
- `npm test` passes.

## Don't touch
UI translation of the app itself. That is out of scope.
