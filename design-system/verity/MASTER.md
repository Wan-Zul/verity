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
