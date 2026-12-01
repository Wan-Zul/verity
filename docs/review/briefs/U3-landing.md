# U3: Landing page

**Priority:** P2 · **Size:** S · **Branch:** `ui/U3-landing`
**Needs:** U2

## Goal
In three seconds, a visitor sees a real resume sheet with receipts, can
hover one, and sees a plainly stated Missing line. One headline, two
actions, no feature-card grid.

## Lesson
The landing page already has the right instinct (`src/app/page.tsx:49`
has the comment "the deliverable itself is the hero object"). Now that
`ResumeSheet` exists, the hero should **use the real component**, not a
lookalike. When the product changes, the landing page changes with it, and
it never promises something the app doesn't do.

## Files
- `src/app/page.tsx`
- `src/components/layout/LandingNav.tsx`

## Steps
1. Hero, left column (`max-w-xl`, left-aligned):
   - `h1` in `font-serif text-4xl md:text-[44px] leading-tight`. Suggested
     copy: "Every line on your resume, backed by something you did."
   - One paragraph (`text-lg text-muted-foreground max-w-prose`):
     "Add your experience once. Verity tailors your resume to each job ad,
     in English or Bahasa Malaysia, and shows you what the job asks for
     that you don't have yet."
   - Buttons: `Try the demo` (primary, `/demo`) and `Create my profile`
     (secondary, `/signup`).
   - The no-signup note stays, without "…".
2. Hero, right column: `<ResumeSheet>` fed from the existing
   `previewBullets` (lines 6-19), with `items` built from their `source`
   strings plus a short `excerpt` each. Put a `MissingLine` for "Message
   queues (RabbitMQ, Kafka)" as its child. The hover interaction works
   here too, and that is the point.
3. Replace the "Why it's different" section with **one** short paragraph
   under the hero that explains the receipts in plain words. No new
   sections, no icon cards.
4. `LandingNav.tsx`: line 31 hides Sign up on mobile. Show it at every
   width. If space is tight, keep "Log in" as a text link and "Sign up" as
   a small secondary button.
5. Remove the `rise` class usage (U2 deleted the CSS).

## Done when
- 1440 px and 390 px screenshots: headline, both buttons and the sheet are
  visible without horizontal scroll. At 390 px the sheet sits under the
  copy.
- Keyboard: Tab reaches both buttons, then the receipt markers, and each
  marker highlights its receipt.
- Lighthouse accessibility score ≥ 95 on `/`.

## Don't touch
Routes, auth.
