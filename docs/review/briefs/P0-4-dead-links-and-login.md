# P0-4: Fix dead links, harden login

**Priority:** stop-ship · **Size:** S · **Branch:** `fix/P0-4-links-login`
**Needs:** P0-1 (for `clientKey`)

## Goal
No link in the app leads to a 404. Login doesn't reveal which emails exist
and can't be brute-forced.

## Lesson
Two lessons:
1. **Links rot when routes move.** Phase 5 replaced `/tailor` with
   `/applications/new`, but two links still point at the old path. After
   moving a route, grep for the old path.
2. **Timing is a side channel.** `login/route.ts:27-28` only runs bcrypt
   (about 250 ms) when the email exists. An attacker can tell real emails
   by the response time, even though the message is the same. Always do
   the same work on both paths.

## Files
- `src/app/page.tsx` (line 40)
- `src/app/login/page.tsx` (line 99)
- `src/app/api/auth/login/route.ts`
- `src/app/api/export/route.ts` (line 85, link in the printable page)

## Steps
1. Links:
   - `src/app/page.tsx:40`: `/tailor` → `/signup`, label "Create my
     profile". New users must sign up before they can tailor, so send them
     there.
   - `src/app/login/page.tsx:99`: `/tailored` → `/demo`.
   - `src/app/api/export/route.ts:85`: `/tailor` → `/tracker`.
   - Then run `grep -rn "href=\"/" src` and open every target path to
     check it exists.
2. Login timing. Create a module constant
   `const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);` and
   always compare: `const ok = await bcrypt.compare(parsed.password,
   user?.passwordHash ?? DUMMY_HASH);` then `if (!user || !ok)`.
3. Login rate limit. Reuse `checkRateLimit` from
   `src/server/ai/client.ts:140` (it is a generic sliding window):
   `if (!checkRateLimit(\`login:${clientKey(req)}\`)) return 429
   { error: "Too many attempts. Wait a minute and try again." }`.
   Put this before the database lookup.
   Note: that limiter allows 20 per minute. That is fine for now. Don't
   add a second limiter.

## Done when
- Clicking every landing, login and export link reaches a real page.
- 21 wrong logins within a minute from one IP: the 21st returns 429.
- `npm test` passes.

## Don't touch
The signup route. Its 409 "email exists" is acceptable UX for this project.
