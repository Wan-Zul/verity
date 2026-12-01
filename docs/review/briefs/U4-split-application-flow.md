# U4: Split the application page and fix its tabs

**Priority:** P2 · **Size:** L · **Branch:** `ui/U4-application-flow`
**Needs:** U2 (merge it first to avoid conflicts in this file)

## Goal
`src/app/(app)/applications/new/page.tsx` (889 lines, about 25 `useState`)
becomes a short page that composes step components. The tabs are real ARIA
tabs. Regenerating never silently destroys the user's edits.

## Lesson
A file this big hides bugs, because nobody can hold it in their head. The
rule of thumb is **split by what changes together**. Each tab owns its own
loading, error and saved state, and nothing else needs to see it. Move each
tab's state *into* that tab's component. Keep in the page only what several
parts share (application id, company, role, the tailor result).

Moving code is not a chance to rewrite it. **Keep behaviour identical**,
then fix the three listed problems as separate commits so the reviewer can
see each one.

## Files
- `src/app/(app)/applications/new/page.tsx`
- `src/app/(app)/applications/new/_components/DetailsStep.tsx` (new; lines ~374-506 today)
- `.../_components/CreatedStep.tsx` (new; ~508-524)
- `.../_components/ResumeTab.tsx` (new; resume section + `runTailor`, `markApplied`)
- `.../_components/GapPanel.tsx` (new)
- `.../_components/CoverLetterTab.tsx` (new; `generateLetter`, `saveLetter`, letter state)
- `.../_components/PrepTab.tsx` (new; `generatePrep`, `savePrep`, prep state)

The `_components` folder name keeps Next from treating it as a route.

## Steps
1. **Move only** (commit 1). Cut each block into its component, pass props
   down, and move the related `useState`s and handlers with it. Delete the
   dead code while you're there: `STATUS_OPTIONS` + `void` (lines 17-26),
   `void router` (line 349), and the duplicate `Status` type (line 15).
   The page should end up under 200 lines. Run the app and check every
   step still works before continuing.
2. **ARIA tabs** (commit 2). On the tablist (around line 528):
   - Each tab: `id="tab-resume"`, `aria-controls="panel-resume"`,
     `tabIndex={selected ? 0 : -1}`.
   - Each panel: `role="tabpanel"`, `id="panel-resume"`,
     `aria-labelledby="tab-resume"`, `tabIndex={0}`. Hide inactive panels
     with the `hidden` attribute (not only a class) **but keep them
     mounted**, so their state survives switching tabs.
   - ArrowLeft/ArrowRight move between tabs and select them. Home and End
     go to the first and last tab.
   - Use one visual style for the tabs: the active tab gets a 2 px ink
     underline and ink text, the others muted. No filled pills.
3. **Don't destroy edits** (commit 3).
   - `CoverLetterTab`: keep `generatedText` (last AI version) next to
     `letter`. If they differ when the user presses Rewrite, ask with an
     inline confirm (the same pattern as Settings, two buttons): "Replace
     your edited letter?" with buttons "Replace" and "Keep mine".
   - `PrepTab`: same for Regenerate, if any answer was edited or any
     `freeAnswer` was typed.
   - Use the existing inline-confirm pattern. No `window.confirm`.
4. Fix the label conflict around lines 833-841: a textarea has both a
   visible `<label>` and a different `aria-label`. Remove the `aria-label`.

## Done when
- `wc -l` on `page.tsx` is under 200, and no component is over 300 lines.
- Full flow works: add details → import from link → save → tailor → answer
  a gap → regenerate → letter → edit → Rewrite asks first → prep →
  regenerate asks first → mark applied.
- Keyboard: arrow keys move between tabs. Screen reader announces "tab, 1
  of 3".
- `npm run build`, `npm run lint` pass.

## Don't touch
API calls and their payloads: same requests, same order.
