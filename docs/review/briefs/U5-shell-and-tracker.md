# U5: App shell and tracker

**Priority:** P2 · **Size:** M · **Branch:** `ui/U5-shell-tracker`
**Needs:** U1

## Goal
The sidebar always shows where you are, the mobile drawer behaves like a
dialog, anonymous demo users aren't offered pages they can't use, and the
tracker table works with a keyboard without surprises.

## Lesson
**Don't put a click handler on a row that contains other controls.** The
tracker's `<tr onClick onKeyDown>` (`tracker/page.tsx:239-245`) catches
Enter from the status `<select>` and the delete button inside it, because
key events bubble. So changing a status with the keyboard opens the job
instead. The fix is to put a real link inside the row. Links already handle
Enter, middle-click, "open in new tab" and screen readers, all for free.

## Files
- `src/components/layout/AppShell.tsx`
- `src/app/(app)/tracker/page.tsx`
- `src/app/(app)/applications/new/page.tsx` (status default only)
- `src/app/api/applications/route.ts` (status enum)
- `prisma/migrations/...` (data migration)

## Steps
### Shell
1. Active state (`AppShell.tsx:61`): add `match` prefixes to each nav item.
   Tracker matches `/tracker` and `/applications`. A link is active if
   `pathname === p || pathname.startsWith(p + "/")` for any of its
   prefixes. Health uses the same helper (line 83).
2. Drawer (around lines 183-206):
   - Escape closes it.
   - On open, focus the first link. On close, return focus to the menu
     button (keep a ref).
   - Give the drawer `role="dialog" aria-modal="true" aria-label="Menu"`.
   - Tab is kept inside it: on Tab from the last focusable element, wrap to
     the first, and reverse for Shift+Tab. About 15 lines. Don't add a
     library.
3. Anonymous users (no session): show only "Demo" plus a "Sign up to save
   your resume" link (primary style) and "Log in". Hide Tracker, Profile,
   Settings and Log out.
4. Collapsed sidebar: icon-only links keep an accessible name. Add
   `aria-label={item.label}` when collapsed (`title` alone is not enough).

### Tracker
5. Remove `onClick`, `tabIndex`, `onKeyDown` and `aria-label` from the
   `<tr>` (lines 239-245). In the company cell, render
   `<Link href={\`/applications/new?job=${a.id}\`} className="font-semibold focus-ring">{a.company}</Link>`.
   Keep the row hover style.
6. Sort header buttons: put `aria-sort="ascending" | "descending" | "none"`
   on the `<th>`.
7. Delete: replace `window.confirm` (line 80) with an inline confirm in the
   row's actions cell ("Delete" → "Delete this application?" with "Delete"
   and "Cancel").
8. Logged-out state: "Log in first." becomes a sentence with a link:
   "Log in to see your applications." linking to `/login`.
9. **Statuses.** "Saved" and "Pending" mean the same thing to a user (not
   sent yet). Keep **Saved** only:
   - Migration SQL: `UPDATE "Application" SET status = 'Saved' WHERE status = 'Pending';`
     (`npx prisma migrate dev --create-only --name merge_pending_status`,
     then edit the SQL).
   - Remove "Pending" from the tracker list (lines 12, 25), from the API's
     zod enum, and from `applications/new` (line 196 sends "Pending"; send
     "Saved"). Fix the copy at lines 363 and 512 to "Application saved. The
     resume hasn't been sent yet."

## Done when
- On `/applications/new?job=…`, the Tracker link is highlighted.
- Keyboard on mobile width: open the menu, Tab cycles inside it, Escape
  closes it, and focus returns to the menu button.
- Tracker: Tab to a status select, change it with the arrow keys and press
  Enter. The page does **not** navigate. Enter on the company link does
  navigate.
- No "Pending" rows remain in the database after the migration.
- `npm test`, `npm run build` pass.

## Don't touch
Tracker filtering and sorting logic.
