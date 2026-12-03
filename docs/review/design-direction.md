# Design direction: "Evidence"

> **2026-12-03:** colour, type and dark mode are now defined in
> `design-system/verity/MASTER.md` (brand palette, Inter, light + dark themes).
> Dark mode is in scope at the owner's request. The concept, copy and layout rules
> below still apply.

This replaces `design-system/verity/` (teal/orange, Plus Jakarta Sans), which
the code never used. Briefs U1–U6 follow this page. When a brief and this page
disagree, this page wins. Ask before changing anything here.

## Subject, audience, job

- **Subject:** a resume for one job, where every line can be traced to
  something the person really did.
- **Audience:** Malaysian final-year students and fresh grads applying to
  graduate programmes. They are nervous about overclaiming and are often
  told to "just add keywords".
- **The page's main job:** make the proof visible. A visitor should see in
  three seconds that each line has a receipt and that missing skills are
  stated plainly.

## Concept: a resume sheet on a desk, with receipts in the margin

The resume is a real sheet of paper in a serif face, sitting on a cool grey
desk. Each bullet ends with a small footnote marker. In the right margin,
like an editor's notes, sits the **receipt**: the profile item the bullet
came from, with a quoted line from it. Hover or focus a bullet and its
receipt is marked with a gold highlighter, as if someone checked it by hand.
Requirements the profile can't prove sit under the sheet as amber "Missing"
lines.

**The receipt column is the one bold element.** Everything else stays quiet:
plain sidebar, plain tables, plain forms.

Footnote numbers are allowed here because they are real references: number
3 points to receipt 3. Don't use numbering anywhere else as decoration.

## Colour

| Token | Hex | Use |
|---|---|---|
| `ink` | `#0F1F3D` | Text, primary buttons, focus ring, sheet rules |
| `paper` | `#FFFFFF` | The resume sheet, inputs, panels |
| `desk` | `#EEF1F6` | Page background (cool, never cream) |
| `muted` | `#55657E` | Secondary text. 5.2:1 on desk, 5.9:1 on paper |
| `highlighter` | `#F6E7BF` | Fill behind an active receipt and its bullet. Ink on it is 13:1 |
| `gold` | `#C9A24B` | Brand mark and the 3 px left rule of an active receipt. **Never text, never the focus ring** |
| `gold-ink` | `#7A5A19` | Rare small labels that must read as gold |
| `missing` | `#B45309` on `#FDF3E7` | Missing requirements. 4.6:1. Always with the word "Missing", never colour alone |

Keep the existing RGB-channel pattern in `globals.css` + `tailwind.config.ts`
so Tailwind opacity modifiers still work. Delete the unused `--color-*`
block.

## Type

- **Public Sans** (400, 600, 700) for all UI. It is plain, very legible, and
  was designed for public-service forms, which suits a tool about
  trustworthiness.
- **Source Serif 4** (400, 600) only where the content is a document: the
  resume sheet, the cover letter preview, and the landing headline. That
  makes the serif mean "this is the paper you'll send".
- Load both with `next/font/google` in `src/app/layout.tsx` as
  `--font-sans` and `--font-serif`. Remove the `@import` from
  `globals.css` (it currently loads Inter a second time).

Scale (rem at 16 px base). Use only these:

| Name | Size / line-height | Use |
|---|---|---|
| `text-sm` | 14 / 20 | Receipts, table meta, help text. Nothing smaller |
| `text-base` | 16 / 26 | Body, inputs, buttons |
| `text-lg` | 18 / 28 | Sheet bullets (serif, line-height 1.65) |
| `text-xl` | 22 / 30 | Section titles in app pages |
| `text-2xl` | 28 / 34 | Page titles (all app pages, one size) |
| `text-4xl` | 36 / 42 | Landing headline only (serif, 44 on ≥768 px) |

Rules: sentence case everywhere. No all-caps labels and no tracked-out
eyebrows above headings. Body text max 70 characters wide (`max-w-prose`).
Replace the `text-xs` uses with `text-sm`.

## Layout

Left-aligned everywhere. No centred hero.

### Resume view (landing hero, demo, resume tab), ≥1024 px
```
desk ───────────────────────────────────────────────────────────────
  ┌ paper (serif) ─────────────────────────┐   receipts (sans, sm)
  │ Nurul Iman binti Ahmad                 │
  │ Backend Engineer (Graduate), PayNex    │
  │────────────────────────────────────────│
  │ Built 14 REST endpoints in Node.js… ¹ ─┼── ¹ Backend Developer Intern
  │                                        │    FinTech Solutions, 2025
  │ Wrote 96 integration tests with… ²     │    "Built 14 REST endpoints…"
  │                                        │  ² …
  └────────────────────────────────────────┘
  Missing  Message queues (RabbitMQ, Kafka): not in your profile
           [Add it to my profile]  [Leave it out]
```
- Grid: `grid-cols-[minmax(0,1fr)_17rem] gap-8`. The sheet is
  `max-w-[44rem]`.
- The gap panel stays where it is today (sticky on the right in the resume
  tab). On the landing page, the Missing line sits under the sheet.

### Below 1024 px
```
┌ paper ───────────────────────┐
│ Built 14 REST endpoints… ¹   │
│   ┌ receipt (inline) ──────┐ │
│   │ Backend Developer Intern│ │
│   └─────────────────────────┘ │
└──────────────────────────────┘
```
Receipts render inline below their bullet, collapsed to a single line. The
footnote marker toggles the quoted line.

## Components (built in U2)

- `ResumeSheet`: the paper. Props: name, target line, bullets
  `{ text, sourceIds }[]`, `receipts` map, optional `editable`.
- `ReceiptMarker`: a `<button>` showing the footnote number. It has
  `aria-describedby` pointing to its receipt and an `aria-label` like
  "Source 1: Backend Developer Intern, FinTech Solutions".
- `Receipt`: label (title, org, period) and one quoted line from the item.
  **Never show internal ids like "E3" to users.**
- `MissingLine`: amber left rule, the word "Missing", the requirement, and
  the actions that exist today (answer, skip).
- Delete `src/components/SourceChip.tsx` once these exist.

## Interaction and motion

- Hover or focus on a bullet *or* its receipt highlights both (highlighter
  fill on both, gold rule on the receipt). This responds to the user, so it
  is welcome.
- **One** orchestrated moment: on first render of a sheet, receipts appear
  one after another (120 ms apart, 240 ms each, opacity plus 4 px). Nothing
  else animates on load. Remove `.rise` from everything else.
- `prefers-reduced-motion`: no stagger, everything visible at once. The
  existing global rule already handles durations.

## Buttons, inputs, focus

- Primary: ink fill, white text, `rounded-md` (6 px). Secondary: paper fill,
  1 px ink border. Keep 44 px minimum height.
- Focus ring for every interactive element: `outline: 2px solid ink;
  outline-offset: 2px`. Use one utility class. No gold rings.
- Radius has a hierarchy: sheet 2 px (paper has square corners), panels
  8 px, buttons and inputs 6 px, chips full.
- Shadows: only the sheet gets one (`0 1px 2px` plus `0 8px 24px` at 6 %
  ink). Panels use a 1 px border and no shadow. No cards inside cards.

## Words

- Say **resume** everywhere in the UI. Keep "CV" only in file names and code.
- Buttons say what happens: "Tailor my resume", "Save application",
  "Rewrite letter". The success message repeats the verb: "Letter
  rewritten".
- Errors say what happened and what to do next. They don't apologise.
- No " · " meta strings, no "→" on buttons, no "…" in placeholders.
- Landing headline suggestion (pick one, or write better):
  "Every line on your resume, backed by something you did." Avoid "Your
  real story, tailored to every job", which could belong to any CV tool.

## Checked against the usual defaults

| Default | Decision |
|---|---|
| Cream page + serif + terracotta | Page is a cool desk grey. Serif only on the document. Accent is a highlighter, used as a fill |
| Dark page + one acid accent | Light, because a resume is paper |
| Identical rounded cards with the same shadow | One sheet with a shadow, plain bordered panels, radius by hierarchy |
| All-caps eyebrows, middle dots, arrows on links | Banned above |
| Decorative 01/02/03 | Numbers only as real footnotes |
