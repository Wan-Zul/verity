# U2: The resume sheet and its receipts

**Priority:** P2 · **Size:** L · **Branch:** `ui/U2-receipts`
**Needs:** U1, A3 (`flaggedSentences`)
**Read first:** `docs/review/design-direction.md`, whole page

## Goal
Every place a tailored resume appears (landing, demo, resume tab) uses one
`ResumeSheet`. Each bullet has a footnote marker linked to a receipt that
shows the source in human words. Hover or focus highlights the pair.

## Lesson
Verity's promise is "every bullet traces to something you did". Today the
proof is a grey line, "Sources: E3: Backend Developer Intern, …", which
also leaks an internal id. **The product's main idea should also be the
interface's main feature.** Build it once as a component so the landing
page shows the same thing users really get.

Accessibility lesson: a visual link (hover, highlight) needs a programmatic
link too. `aria-describedby` makes a screen reader read the receipt after
the bullet.

## Files
- `src/components/resume/ResumeSheet.tsx` (new)
- `src/components/resume/Receipt.tsx` (new)
- `src/components/resume/MissingLine.tsx` (new)
- `src/components/SourceChip.tsx` (delete)
- `src/app/api/tailor/route.ts`, `src/app/api/demo/tailor/route.ts` (add `excerpt` to `profileItems`)
- `src/app/(app)/demo/page.tsx`
- `src/app/(app)/applications/new/page.tsx` (resume tab only; U4 splits it later)
- `src/app/globals.css` (the one reveal animation)

## Steps
1. **API.** In both tailor routes, the `profileItems` map
   (`tailor/route.ts:184-190`, `demo/tailor/route.ts:53-55`) adds
   `excerpt: i.bullets[0] ?? ""`. The receipt needs a real quoted line.
2. **`ResumeSheet`** props:
   ```ts
   {
     name: string; target?: string;            // "Backend Engineer, PayNex"
     headline?: string; summary?: string;
     bullets: { text: string; sourceIds: string[] }[];
     items: { id: string; title: string; org?: string; period?: string; excerpt?: string }[];
     children?: React.ReactNode;               // Missing lines etc. under the sheet
   }
   ```
   - Number the receipts by order of first use: the first distinct source
     id cited is 1, and so on. A bullet citing two items shows two markers.
   - Layout: `lg:grid lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-8`. Left
     is the paper (`bg-surface rounded-sheet shadow-[...]` from the design
     doc, `font-serif text-lg`). Right is the receipts column (`text-sm`,
     sans).
   - Below `lg`: the receipt renders right under its bullet, as one line
     (label only). Pressing the marker expands the quoted excerpt
     (`aria-expanded`).
   - State: `activeSource: string | null`. `onMouseEnter`/`onFocus` on a
     bullet's marker, or on a receipt, sets it; leaving clears it. Active
     bullet and receipt get `bg-highlighter`. The active receipt also gets
     `border-l-[3px] border-gold`.
3. **`ReceiptMarker`** (inside ResumeSheet): a `<button type="button">`
   with a superscript number, `className="focus-ring"`,
   `aria-describedby={\`receipt-${id}\`}`, and
   `aria-label={\`Source ${n}: ${title}\`}`.
4. **`Receipt`**: `<div id={\`receipt-${id}\`}>`. Shows the number, then
   `title`, then `org, period` in muted text, then the excerpt in quotes,
   clamped to 2 lines. **Never render the id.**
5. **`MissingLine`**: amber left rule, `missing-bg` fill, the word
   "Missing" in semibold, then the requirement, then `children` for
   actions. The word must be there, because colour alone is not enough.
6. **Reveal.** One CSS animation, `receipt-in` (opacity 0→1, translateY
   4px→0, 240 ms ease-out), applied to receipts with
   `style={{ animationDelay: \`${i * 120}ms\` }}`. Remove `.rise` from
   `globals.css` and from its users. The existing reduced-motion rule
   already disables it.
7. **Use it.**
   - Demo page: replace the bullet list and the `itemLabel` text
     (`demo/page.tsx:67-72`, `:127`) with `ResumeSheet`.
   - Resume tab in `applications/new/page.tsx`: replace the bullet list
     and "Sources: …" (around line 592). Keep the existing edit controls:
     if bullets are editable today, pass the editor in as children of each
     bullet, or leave editing as it is and only replace the read view.
     Report which you did.
   - Gap panel lines with status `missing` use `MissingLine`.
   - Delete `SourceChip.tsx`.
8. Show `flaggedSentences` (from A3) as a quiet muted note under the sheet:
   "Left out because we couldn't match it to your profile: …".

## Done when
- Demo at 1440 px: receipts sit in the right column, and hovering or
  tabbing to a marker highlights the bullet and its receipt.
- Demo at 390 px: receipts are inline, and the marker toggles the excerpt.
- With a screen reader (NVDA or Narrator), focusing a marker reads the
  source title.
- With "reduce motion" on, receipts appear without animation.
- `grep -rn "E[0-9]:" src/app` finds no user-visible id labels.
- `npm run build` and `npm test` pass. Attach screenshots.

## Don't touch
Gap answer logic, API shapes beyond `excerpt`.
