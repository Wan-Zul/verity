# Verity design system (MASTER)

Single source for colour, type, spacing, components and theming. Code lives in
`src/app/globals.css` (token values) and `tailwind.config.ts` (class names).
`docs/review/design-direction.md` still holds the "Evidence" concept, copy rules
and layout notes; where the two disagree on colour, type or dark mode, this file wins.

Style: minimal, Swiss-leaning, spacious. Navy carries authority, gold marks
achievement and is used sparingly. Motion is subtle (200 ms colour/opacity,
one stagger on the sample resume), and off under `prefers-reduced-motion`.

## Brand palette

| Name | Hex | Role |
|---|---|---|
| Deep Navy | `#0F1F3D` | Primary brand colour: text and primary buttons (light theme) |
| Soft Gold | `#C9A24B` | Accent: logo swoosh, rules, active markers, primary button (dark theme) |
| Cloud White | `#F8F9FC` | Page background (light) |
| Pure White | `#FFFFFF` | Cards, forms, the resume paper |
| Slate Grey | `#64748B` | Secondary text |
| Light Border | `#E5EAF1` | Dividers, input borders |

## Semantic tokens (Tailwind class → variable)

Every colour class resolves to an RGB-channel variable, so `bg-primary/10` works.
Pages only use the semantic classes; raw hex lives in `globals.css` only.

| Class | Light | Dark | Use |
|---|---|---|---|
| `background` | `#F8F9FC` | `#0A1428` | Page |
| `surface`, `card`, `secondary` | `#FFFFFF` | `#111F3A` | Panels, inputs, cards |
| `muted` | `#F1F4F9` | `#1A2B4C` | Subtle fills, hover |
| `border` | `#E5EAF1` | `#24375A` | Dividers, input borders |
| `foreground`, `card-foreground`, `on-secondary` | `#0F1F3D` | `#E8EDF5` | Text |
| `muted-foreground` | `#64748B` | `#94A3B8` | Secondary text |
| `primary` / `on-primary` | navy / white | gold / navy | Primary button, active nav |
| `accent` | `#C9A24B` | `#C9A24B` | Decorative gold (never small text on light) |
| `accent-ink` | `#7A5A19` | `#E0C27A` | Small text that must read as gold |
| `ring` | `#8A6D28` | `#C9A24B` | Focus ring (≥3:1 on page and surface) |
| `warning` / `warning-bg` | `#B45309` / `#FDF3E7` | `#F5A524` / `#3A2812` | "Missing" states, always with the word |

`.paper` re-declares the light tokens: the resume sheet and the landing sample
always read as white paper, in both themes. The PDF export stays light.

## Theming

- `darkMode: "class"`: `.dark` on `<html>`.
- Choice stored in localStorage `verity-theme` = `light | dark | system`
  (default `system`). An inline script in `<head>` applies it before paint.
- Toggle: `src/components/ThemeToggle.tsx`, in the landing nav, app sidebar and Settings.

## Type

Inter (next/font), one family. Sentence case; no all-caps eyebrows.

| Class | Size | Use |
|---|---|---|
| `text-sm` | 14 | Help text, meta (nothing smaller) |
| `text-base` | 16 | Body, inputs, buttons |
| `text-lg` | 18 | Lead paragraphs |
| `text-xl` | 20 | Section titles in app |
| `text-2xl` | 24 | App page titles |
| `text-3xl`–`text-5xl` | 30–48 | Landing headings only |

Body copy max ~70 characters (`max-w-prose` / `max-w-xl`).

## Spacing and shape

- 8 px scale: 2, 4, 6, 8, 12, 16, 24 (Tailwind units). Sections on landing: `py-16 md:py-24`.
- Radius: buttons/inputs `rounded-lg`, panels `rounded-xl`, chips `rounded-full`, paper `rounded-md`.
- Shadow: `shadow-soft` on cards, `shadow-paper` on the resume sheet only.

## Components (`globals.css` `@layer components`)

- `.btn-primary`, `.btn-secondary`, `.btn-ghost`: 44 px min height, visible focus ring.
- `.card-surface`: bordered panel with soft shadow.
- `.field-input`: 44 px+, border, focus ring.
- `.chip`, `.chip-navy`, `.chip-gold`, `.chip-muted`.
- `.focus-ring`: shared focus utility.
- `Logo` (`src/components/Logo.tsx`): V-check mark, navy stroke uses `currentColor`.

## States

Every data view has loading ("Loading…" in `text-muted-foreground`), empty
(what it is + one primary action) and error (what happened + what to do) states.
Destructive actions confirm first.

## Don'ts

- No internal ids (`E3`) in the UI. No emoji icons (lucide only).
- Gold never as small text on light backgrounds; never colour alone for meaning.
- No fake testimonials or numbers.

## Job tracker extension (Dec 2026)

### Theming (supersedes the section above)
- Two states only: `light` (default when nothing is saved) and `dark`. No "system".
- Public pages (`/`, `/login`, `/signup`) are always light; the head script skips them.
- Toggle: one icon button in the sidebar footer. Sun and moon share one slot:
  the outgoing icon rotates 90° and scales to 0.5 while fading; the incoming one
  arrives from -90°. 260 ms spring-ish ease-out. `aria-pressed` + label
  "Dark theme"/"Light theme".

### Motion tokens (`motion` library, `MotionConfig reducedMotion="user"`)
| Token | Value | Use |
|---|---|---|
| `fast` | 150 ms | hover, press, chip colour |
| `base` | 220 ms ease-out `[0.22,1,0.36,1]` | dropdowns, dialogs, row enter |
| `exit` | 160 ms ease-in | anything leaving (exit faster than enter) |
| `page` | 280 ms | route fade + 8 px rise (`(app)/template.tsx`) |
| `reveal` | 500 ms, stagger 60 ms | landing scroll reveal only |
| `count` | 900 ms | dashboard count-up |
Rules: one orchestrated moment per page (landing hero, dashboard first load);
everything else answers a user action. Never animate width/height; use
transform/opacity and `layout` for reflow.

### Skeletons
`.skeleton`: `bg-muted` block, `rounded-md`, slow 1.6 s gradient sweep
(`--shimmer` 8 % foreground). Skeletons mirror the final layout exactly
(same heights) so nothing jumps. Containers set `aria-busy="true"` and a
visually hidden "Loading <thing>" status. Shown only after 150 ms (no flash).

### New components
- **Stat card**: label (`text-sm muted`), value (`text-3xl font-bold tabular`),
  one-line context. No icons-in-circles, no gradient.
- **Charts**: hand-built SVG. Bars `fill-primary`, current week `fill-accent`.
  Funnel = horizontal bars with value + % of previous stage as text. Every chart
  has a visible text summary and an sr-only table.
- **Datatable**: sticky header, `text-sm` meta columns, `text-base` position;
  status chip per status; row actions as 36 px icon buttons with labels/tooltips;
  below `md` rows become cards. Filter bar: search, status select, sort.
- **Status chips**: Saved muted · Applied navy · Pending warning · Interview gold ·
  Offer/Hired solid primary · Rejected muted with strike-free text. Always text.
- **Dropdown menu**: surface card, `shadow-paper`, origin at trigger, scale .96→1;
  Esc/outside click close; arrow-key focus.
- **Stepper** (onboarding): numbered steps (a real sequence), current step
  underlined in gold, done steps show a check.
- **Upload zone**: dashed border, drag-over state switches to accent border.

## Landing (Dec 2026)

- Hero shows the product in 3D device frames (`src/components/landing/Devices.tsx`: `Laptop`, `Phone`, sample `MockTracker`/`MockResume`). Screens are static JSX with sample data, never screenshots, so they follow the tokens.
- 3D is CSS perspective driven by `motion`: the hero tilts and settles flat on scroll and leans toward a mouse pointer. Static tilt under reduced motion. This is the page's one orchestrated moment; other sections only use `Reveal`.
- `.hero-backdrop` (globals.css): gold glow over a 40px grid, faded out at the bottom. Hero only.
- Before/after is three flip cards (profile note on the front, resume line on the back). Each is a button with aria-pressed; it flips on click or keyboard, never on hover, and crossfades under reduced motion.
- "How it works" pins a tablet on lg+ whose screen follows the step in view; below lg it is a plain list.
