# Frontend plan: job tracker (Dec 2026)

Works inside `design-system/verity/MASTER.md`. Subject: Malaysian graduates and
early-career engineers applying to many jobs, needing an honest ATS resume per
job. Primary job of the app: keep every application in one place and hand back a
tailored, truthful PDF for each.

## The one bold thing
The resume **paper**. It already anchors the landing; now it is the payoff of
onboarding (it builds live beside the form as you type) and of every job (View
page shows the tailored sheet). Everything else stays quiet: navy text, white
surfaces, gold only for "this is the evidence / the win".

Revision against the generic default: the first draft had a dashboard of four
identical gradient stat cards plus an icon in a tinted circle. Replaced with
plain stat cards (number + one-line context) and the paper motif carried into the
dashboard as a "Master resume" tile, so the dashboard reads as Verity, not a kit.

## Pages
```
Landing (always light)
[logo]                                  [Log in] [Sign up]
 hero copy + CTA            | paper sheet assembling (one orchestrated moment)
 sections reveal on scroll (stagger once), no hover-lift on every card

Onboarding /onboarding (no sidebar)
[1 You] [2 Resume] [3 Details] [4 Review]          step underline in gold
 form column (max 40rem)            | live paper preview (lg+), hidden < lg

Dashboard /dashboard
 Good morning, <name>                               [Add job]
 [Applied 12] [Pending 3] [Interviews 2] [Offers 1]
 [Applications per week — 12 bars ]  [Funnel: Applied→Interview→Offer→Hired]
 [Deadlines in 7 days list        ]  [Recently added list]  [Master resume tile]

Tracker /tracker
 Tracker                                            [Add job]
 [search] [status ▾] [sort ▾]                        n of m
 table: Position | Company | Email | Phone | Address | Status | ⋯ actions
 pagination; < md => cards

Add / Edit job /tracker/new, /tracker/[id]/edit
 left: form (Position, Company, Email, Phone, Address, Location, URL, Status,
       Deadline, Description, Notes)
 right (lg) / top (sm): "Fill from a screenshot" panel: paste / drop / choose,
       OCR progress bar, then fields flash gold once as they fill
 footer: [Save] [Save and tailor my resume]

View /tracker/[id]
 header: role @ company, status chip, actions (Edit, Download PDF, Delete)
 contact card | tabs: Resume (paper) · Cover letter · Interview prep

Profile /profile
 photo + header | sections (Experience, Education, Projects, Skills,
 Certifications, Awards) | [Edit] [Download master PDF] [Rewrite with AI]
```

## Copy
- Buttons name the action: "Add job", "Save and tailor my resume", "Download PDF",
  "Fill from a screenshot", "Let AI write my resume", "Use this version".
- Toasts echo the button: "Job added", "Resume tailored", "Job deleted".
- Empty tracker: "No jobs yet. Add the first one you're applying to." + Add job.
- Errors say what happened and what to do; no apologies.

## States
Every data view: skeleton (mirrors layout) → data | empty (+ one action) |
error (+ retry). Destructive actions confirm in a dialog.
