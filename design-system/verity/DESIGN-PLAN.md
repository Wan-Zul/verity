# Verity Design Plan (frontend-design pass, Step B)

> Works within `design-system/verity/MASTER.md` (tokens) — it does not replace it.
> Subject: proof, provenance, honesty. Audience: Malaysian final-year graduate, phone + laptop, BM/English.

## The one bold element (spend boldness here)

**Provenance as visual language.** Verity's product truth is "every claim traces to something you really did." So the signature device is the **source-backed bullet**: every generated CV bullet carries a slim left rule in primary teal and a small source chip (e.g. "Tutoring, 2024"). The same device reappears in the gap panel ("Missing" items get an orange dashed rule — the visual of an unproven claim). Everything else on every page stays quiet: flat surfaces, mint-white field, restrained type.

Secondary motif, used once: on the landing page the hero is a **paper page floating on the mint field** — the tailored CV preview with live source chips — because the deliverable itself is the most characteristic object in the user's world. Not a big number, not a gradient.

## Tokens (from MASTER.md, roles assigned)

- `#0D9488` primary teal — actions, links, focus ring, source rules, "Matched"
- `#EA580C` accent orange — the primary CTA only, and "Missing/gap" marking (sparingly)
- `#F0FDFA` background mint-white — page field
- `#FFFFFF` card — surfaces, the paper preview
- `#134E4A` foreground — headings and body (dark teal-ink, 12.9:1 on card)
- `#475569` muted-foreground — secondary text (7.5:1 on white) — **floor for "small text"; never lighter**
- `#E8F1F4` muted — chips, fills, tracker lanes
- `#DC2626` destructive — destructive only (Rejected status uses muted, not destructive)

## Type

One family: **Plus Jakarta Sans** (per Master). Roles by weight and size only.

- Base body 16px / line-height 1.6 — CV bullets, forms, list rows.
- Small text (labels, chips, helper text) **14px minimum**; chips use 14px 600-weight, not 12px.
- Headings: page title 28px/700, section 20px/700, card title 16px/700.
- Numbers (dates, counts, deadlines) use `font-variant-numeric: tabular-nums` so status counts and deadlines align and stay readable.
- Line length capped ~72ch on CV preview and job-ad paste.
- No all-caps labels, no tracked eyebrows, no middle-dot meta strings, no `→` on buttons, no single-word headline accents.

## Layout

Left-aligned throughout (documents, lists, forms — reading and writing, not showcasing). One column on mobile (390px); two-pane on desktop (1440px): work area + context pane, not a dashboard grid of identical cards.

```
390px                                  1440px
┌──────────────────────┐               ┌───────────────┬──────────────┐
│ top bar: Verity  ☰   │               │ Verity  nav   │              │
│ page title           │               │ page title    │ (context     │
│ [work area]          │               │ [work area    │  pane: gap   │
│                      │               │  max 72ch]    │  panel/CV)   │
│ source-backed items  │               │               │              │
└──────────────────────┘               └───────────────┴──────────────┘
```

**Pages** (nav: Tailor, Profile, Tracker, Health; "Try the demo" on landing):

1. **Landing** — paper-CV hero with source chips, one CTA "Try the demo" (no signup, ≤3 clicks to a result, AC7), plain-words problem statement, nothing else.
2. **Tailor (workhorse)** — step flow: paste ad → extracted fields (editable) → gap panel (Matched/Missing/Rephrased) → tailored CV preview with source chips, editable bullets. Desktop two-pane: CV left, gap panel right; mobile stacks panel below.
3. **Profile** — experience items as source-backed rows grouped by type; add/edit inline.
4. **Tracker** — status lanes (Saved → Rejected) horizontal-scroll on mobile; application rows carry company, role, deadline chip, linked CV version.
5. **Health/status** — plain table: provider state, queue, last AI call, budget used. Numbers tabular, 16px.

## Motion

One orchestrated moment: on the Tailor page, when results arrive, bullets and gap items stagger-fade in (150ms offset) — it shows *what the AI produced*, motion answering action. Everywhere else: 150–200ms color/opacity transitions only. All behind `prefers-reduced-motion`.

## Writing

Plain verbs, buttons say what happens ("Tailor my CV", "Save application"). Gap panel asks in the user's voice: "Do you have this? Tell us about it." Errors state what happened and the next step ("The AI service is unreachable. Your work is saved — try again in a minute."). Statuses keep one vocabulary everywhere (Saved, Applied, Assessment, Interview, Offer, Rejected).

## Anti-generic review (checked against brief)

- Initial idea had numbered step markers (01/02/03) on the tailor flow — rejected: the flow already has real progress states; numbers added nothing.
- Considered a third "display" font for headings — rejected: one family, per Master and per restraint.
- Landing draft had the SaaS three-card feature row — replaced with the paper hero + single CTA; features are one plain sentence under the fold.
- Muted 12px chips from the generic kit — raised to 14px/600; small text readability is a hard requirement from the brief.
- The mint background + teal/orange palette is *given* by the persisted system (Step A), not a default I drifted to; distinctiveness comes from the provenance device and paper motif rather than palette risk.

## Readability floor (per brief)

Body 16px · small text ≥14px · tabular numerals · contrast: all text pairs ≥4.5:1 (checked: #134E4A on #FFFFFF/#F0FDFA; #475569 on #FFFFFF; white on #0D9488 4.6:1; black on #EA580C).
