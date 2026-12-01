# U6: Forms, Settings, words and empty states

**Priority:** P2 · **Size:** M · **Branch:** `ui/U6-polish`
**Needs:** U1. A7 for the Settings language select (if A7 isn't merged,
remove the select instead of leaving a fake one).

## Goal
Every form tells you which field is wrong. Settings says what it really
does. The app uses one vocabulary. Every route has a loading, error and
not-found state.

## Lesson
Words are interface. "Removes your profile… from this device"
(`settings/page.tsx:35-37`) is false, because the API deletes the account
on the server. A user who believes the copy could lose everything. The UI
also promises "We'll remind you to follow up in 7 days"
(`applications/new/page.tsx:653`), but no reminder is sent. **Never let the
copy promise more than the code does.** Read every sentence as a claim, the
same way Verity reads bullets.

## Files
- `src/app/login/page.tsx`, `src/app/signup/page.tsx`
- `src/app/(app)/settings/page.tsx`
- `src/app/(app)/profile/page.tsx`
- `src/app/(app)/applications/new/...` (copy only)
- `src/app/(app)/tracker/page.tsx` (copy only)
- `src/app/(app)/demo/page.tsx`
- `src/app/not-found.tsx`, `src/app/error.tsx`, `src/app/(app)/loading.tsx` (new)

## Steps
1. **Auth pages.**
   - Add a "Verity" home link at the top, so these pages are not dead ends.
   - Signup: map each client-side validation error (lines 18-33) to its
     field. Render it under the input with an `id`, and set
     `aria-invalid="true"` plus `aria-describedby` to that id. Keep one
     `role="alert"` summary at the top.
   - Login: the server error stays in the top alert, and both fields get
     `aria-invalid` while it shows.
   - Password fields: a "Show" / "Hide" text button next to the input
     (`type="button"`, `aria-pressed`).
   - Placeholders: remove the trailing "…".
2. **Settings.**
   - Language select: wired up in A7. If A7 isn't merged, delete the select.
   - Delete copy: "Permanently deletes your account, profile, applications,
     cover letters and interview prep. This can't be undone."
   - Replace `window.alert` (line 47) with an inline `role="alert"`
     message.
   - The confirm button uses `text-on-primary`, not the hard-coded
     `text-white`.
3. **Profile.**
   - Item field labels use the item title, not the id (lines 378-379):
     `Title of "${title || "this item"}"`.
   - The Remove button label has the same fallback (line 400).
   - Experience-interview answers get a label naming the question (line 471).
4. **Vocabulary pass** (grep each one):
   - "CV" → "resume" in user-visible text (`grep -rn "CV" src/app --include=*.tsx`).
     Leave code identifiers alone.
   - Remove " · " meta strings: `grep -rn " · " src`. Use separate
     elements or a comma.
   - `applications/new` line 653: "Applied. Verity will flag this job in
     your tracker if you haven't heard back in 7 days." Only use this if
     the tracker banner really does that. Check `tracker/page.tsx`
     reminder banners first. If it doesn't, write "Applied." and nothing
     else.
5. **Route states.**
   - `src/app/(app)/loading.tsx`: a quiet skeleton, a page title bar plus
     three grey lines, `aria-busy="true"`.
   - `src/app/error.tsx` (client component): "Something broke on this page.
     Your saved data is safe." with a "Try again" button that calls
     `reset()` and a link to `/tracker`.
   - `src/app/not-found.tsx`: "There's no page here." with links to `/` and
     `/tracker`.
6. **Demo loading.** With P0-2's cache the demo is usually instant. For
   the first run, show a `ResumeSheet`-shaped skeleton (paper plus 4 grey
   lines) with the existing `aria-live` text, instead of a spinner.

## Done when
- Submitting signup empty: each field shows its own message, and the
  screen reader reads it when focused.
- `/does-not-exist` shows the new 404 with working links.
- `grep -rn " · \|window.alert\|window.confirm" src` returns nothing.
- `npm run build`, `npm run lint` pass. Screenshots of login, signup with
  errors, settings and the 404.

## Don't touch
API routes.
