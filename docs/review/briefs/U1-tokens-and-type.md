# U1: Tokens, type and focus

**Priority:** P2 · **Size:** S–M · **Branch:** `ui/U1-tokens`
**Read first:** `docs/review/design-direction.md` (Colour, Type, Buttons)

## Goal
The palette, fonts, type scale and focus ring match the design direction,
with one source of truth and no dead tokens. Nothing on screen changes
layout yet. This is the base U2–U6 build on.

## Lesson
Design tokens are an API. When there are two token sets (the unused
`--color-*` block in `globals.css:33-48` next to the `-rgb` channels that
Tailwind really uses) and a third design system in `design-system/verity/`,
nobody knows which one is true, and every new page drifts. **One token
file, every value used, nothing extra.**

Accessibility lesson: a focus ring is for people who can't use a mouse. Gold
on white is about 2.4:1. WCAG 1.4.11 asks for 3:1, so for those users the
ring is barely there. Ink on white is about 16:1.

## Files
- `src/app/layout.tsx`
- `src/app/globals.css`
- `tailwind.config.ts`
- `design-system/verity/MASTER.md` (add a one-line "obsolete" notice at the top)
- Any file with `text-xs`, `text-[28px]`, or `focus-visible:ring-*` (found by grep)

## Steps
1. `layout.tsx`: replace Inter with `Public_Sans` (weights 400, 600, 700,
   `variable: "--font-sans"`) and `Source_Serif_4` (weights 400, 600,
   `variable: "--font-serif"`) from `next/font/google`. Put both variables
   on `<body>`. Change `themeColor` to `#EEF1F6`.
2. `globals.css`:
   - Delete the `@import url(...)` on line 1. It loads Inter a second time.
   - Raw palette → the six colours in design-direction.md, as hex and
     `-rgb` channel pairs: `ink`, `paper`, `desk`, `muted`, `highlighter`,
     `gold`, `gold-ink`, `missing`, `missing-bg`.
   - Delete the unused semantic `--color-*` block (lines 33-48).
   - `body`: `font-family: var(--font-sans)`.
   - Add one focus utility in `@layer components`:
     `.focus-ring { @apply focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary; }`
     and use it in `.btn-primary`, `.btn-secondary` and `.field-input`
     instead of `ring-ring`. Set `::selection` to the highlighter fill with
     ink text.
   - Delete the dead classes `.doc-editor*` (lines 146-194), `.chip-gold`
     and `.chip-muted`. Check first: `grep -rn "doc-editor\|chip-gold\|chip-muted" src`.
3. `tailwind.config.ts`:
   - Map `primary`/`foreground` → ink, `background` → desk, `surface`/`card`
     → paper, `muted-foreground` → muted, plus `highlighter`, `gold`,
     `gold-ink`, `warning` → missing, and `warning-bg`. Keep the existing
     names so pages don't break. Remove the hard-coded `#7a5a19` (line 26).
   - `fontFamily: { sans: ["var(--font-sans)", ...], serif: ["var(--font-serif)", "Georgia", "serif"] }`.
   - `fontSize`: override `sm`, `base`, `lg`, `xl`, `2xl`, `4xl` with the
     size/line-height pairs from the type table.
   - `borderRadius`: `sheet: "2px"`, `md: "6px"`, `lg: "8px"`.
   - `ring` colour → ink, so anything you miss still gets an accessible ring.
4. Replace every `text-xs` with `text-sm`, and every
   `text-2xl md:text-[28px]` page title with `text-2xl`
   (`grep -rn "text-xs\|text-\[28px\]" src`).
5. Replace `focus-visible:ring-2 focus-visible:ring-ring` (and variants) in
   pages and components with `focus-ring`.

## Done when
- Tab through landing, login and the tracker: every focused element shows
  a dark 2 px outline with a gap.
- DevTools → Network: no request to `fonts.googleapis.com` (next/font
  self-hosts).
- `grep -rn "text-xs\|ring-ring\|--color-" src` returns nothing.
- `npm run build` succeeds. Screenshot landing and tracker at 1440 px and
  390 px and attach them to your report.

## Don't touch
Layout and copy. Those are U3–U6.
