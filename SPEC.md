# SPEC.md: Verity, Job Application Tracker + Honest AI CV Tailoring

> **Product name:** Verity. Repo and folder name: `verity`.

> Project for ILMUcode: Jom Bina. Submission closes **8 Dec 2026, 12pm (MYT)**.
> Read this file at the start of every session. Log progress in `PROGRESS.md`.

---

## 1. Overview

Verity is a web app that helps one person manage a job hunt: enter their experience once, then generate a CV tailored to each job ad, track every application, and prepare for interviews. The AI only rewrites and organises what the user has really done. It never invents experience.

**One-line pitch:** "Verity: tell us your story once. We tailor it to every job, honestly, and keep track of every application."

**Tagline ideas:** "Your real story, tailored to every job." / "The truth, tailored."

---

## 2. Real user (FILL IN TODAY)

- **Name / relationship:** [e.g. Aina, my housemate]
- **Situation:** [e.g. final-year student applying to 30+ graduate programmes]
- **Current pain (their words):** [e.g. "I rewrite my CV every time and forget deadlines"]
- **How they track things now:** [e.g. notes app, Excel, memory]
- **Languages:** [English / BM / both]
- **Devices:** [phone / laptop]
- **Interview date and time:** [fill in]

The app must be usable by this person without help. Whenever a decision is unclear, choose what is best for them.

---

## 3. Problem

1. Rewriting a CV for every job is slow, so people send generic CVs and get ignored.
2. Fresh grads and career switchers don't know how to present society roles, projects or old jobs as relevant experience.
3. Deadlines, statuses and follow-ups are scattered across notes, emails and chats, and opportunities are missed.
4. Existing AI CV tools often invent skills, which puts users at risk in interviews.

---

## 4. Goals and non-goals

**Goals**
- Build a master profile once, and reuse it for every application.
- Produce a tailored CV for any job ad in under 2 minutes, with a clear gap report.
- Track every application with deadlines and reminders.
- Be live, stable and usable by a real person for the whole judging period.

**Non-goals (do not build)**
- Job board scraping or auto-applying.
- Payments, teams or multi-tenant admin features.
- Native mobile apps (responsive web only).
- Voice features (only if everything else is done).

---

## 5. Hard rules (apply to every feature)

1. **No fabrication.** Every claim in a generated CV or answer must trace back to the user's profile. If the job needs something missing from the profile, flag it as a gap and ask the user. Never add it.
2. **Source visibility.** Each generated bullet stores which profile item(s) it came from.
3. **User stays in control.** The user can edit any AI output before saving or exporting.
4. **Minimal data.** Store only what the app needs. Provide "delete all my data" in settings.
5. **Secrets stay server-side.** No API keys in frontend code or in Git. Use `.env`, and keep it in `.gitignore`.
6. **Graceful failure.** If the model is slow or offline, show a clear message and try the fallback. Never show a raw error or a blank page.

---

## 6. Core user flows

**Flow A: Build the master profile**
1. User signs up or logs in.
2. User uploads an existing CV (PDF/DOCX) or enters details manually.
3. App pre-fills experience, education, projects, society roles and skills.
4. User reviews and edits everything, then saves.

**Flow B: Tailor a CV to a job**
1. User pastes a job ad (text first, link later).
2. App extracts company, role, deadline and requirements.
3. App shows a **gap panel**: Matched / Missing / Rephrased.
4. For each Missing item, the app asks: "Do you have this? Tell us about it." The user answers or skips.
5. App generates the tailored CV, with a source reference on each bullet.
6. User edits, saves the version, and exports PDF/DOCX.

**Flow C: Track applications**
1. Saving a job from Flow B (or pasting a new one) creates an application.
2. Status moves through: Saved, Applied, Assessment, Interview, Offer, Rejected.
3. The app shows upcoming deadlines and prompts a follow-up 7 days after "Applied".
4. Each application links to the CV version used.

**Flow D: Interview prep**
1. From an application, the user clicks "Prepare".
2. App lists likely questions for that role.
3. For each, app drafts a STAR answer using only the user's real experience.
4. User edits and saves answers.

---

## 7. Features by priority

**P0: must work for the demo**
- Auth (simple email + password, or magic link).
- Master profile with CV upload and manual editing.
- Paste job ad, then extract structured fields.
- Tailored CV with the gap panel and source references.
- PDF export.
- "Try with sample CV" demo mode (no signup, pre-loaded data).
- Health/status page and graceful error states.

**P1: build next**
- Application tracker (board + list) with deadlines.
- DOCX export and 2 to 3 clean CV templates.
- Cover letter generator.
- Follow-up reminders (in-app first, email if time allows).
- "Experience interview" mode: the AI asks follow-up questions to make vague bullets specific and measurable.

**P2: differentiators**
- Interview prep with STAR answers.
- ATS keyword check.
- BM/English CV toggle.
- Built-in list of Malaysian graduate programmes with typical deadlines.

**P3: only if time remains**
- Insights dashboard (response rates, funnel). Label clearly as sample data when fewer than 10 applications exist.
- Mock interview chat.
- Job link import (fetch and parse a URL).

---

## 8. Technical constraints

**Hosting (self-hosted on my PC, in Docker)**
- Docker Compose services: `web`, `api`, `db` (Postgres, named volume), `proxy` (Caddy or Nginx), `cloudflared` (tunnel).
- Public access through a Cloudflare Tunnel to a stable HTTPS hostname. Do not publish DB or model ports.
- All services use `restart: unless-stopped`.

**AI**
- **Primary: Ilmu Chat API** (hackathon free credit), key stored in `.env` as `ILMU_API_KEY`, never in code or Git. Endpoint and model name configurable via `.env`.
- **Fallback: local model** (7B–8B, 4-bit) served by Ollama on the host (RTX 3070, 8GB VRAM), reachable from the API container at `http://host.docker.internal:11434`. Used when the hosted API fails, times out, or the daily credit budget is exhausted.
- **All AI calls go through one module** (e.g. `ai/client`) with: a configurable model name, timeouts, retries, a request queue (one or two concurrent), structured-output validation, and this **fallback chain**. The fallback must have a spending/budget cap (daily request budget against the free credit) and can be switched off.
- Prompts live in versioned files, not scattered in code.
- Because the model is small: keep prompts short, use JSON schemas, validate output, and retry once on invalid output.

**Stack (propose in design step, keep it simple)**
- A single full-stack framework preferred (e.g. Next.js + Postgres) or React + FastAPI. Justify the choice in the design doc.
- UI: Tailwind + a component library. Responsive, mobile-friendly.
- Use migrations for the DB schema.

**Security**
- Rate-limit all API routes and the AI routes per user.
- Hash passwords, use secure sessions.
- Validate and size-limit file uploads.
- Treat all pasted text and uploaded files as untrusted input to the AI (prompt injection). Never let it trigger actions or reveal other users' data.

---

## 9. Data model (initial sketch)

- **User**: id, email, password hash, language, created_at
- **Profile**: user_id, headline, summary, contact fields
- **ExperienceItem**: id, user_id, type (work / project / society / education / volunteer), title, org, start, end, description, bullets[], skills[]
- **Skill**: id, user_id, name, proof_item_ids[]
- **Job**: id, user_id, raw_text, company, role, location, deadline, requirements[], url
- **Application**: id, user_id, job_id, status, applied_at, follow_up_at, notes, cv_version_id
- **CVVersion**: id, user_id, job_id, content (structured), bullet_sources (bullet to experience_item ids), created_at
- **InterviewPrep**: id, application_id, questions[], answers[]
- **AIRequestLog**: id, user_id, feature, model, latency_ms, success, fallback_used (for monitoring and cost control)

---

## 10. Acceptance checks

**AC1: Job ad extraction**
- Given `test_data/job_ads/job1.txt`, the output JSON includes company, role, deadline (if present), and at least 5 requirements.
- Missing fields come back as `null`, not guessed.

**AC2: Honest tailoring**
- Given the real user's CV and `job1.txt`, the tailored CV contains **no** skill, tool, employer, number or qualification absent from the profile.
- Every bullet has at least one source reference.
- A requirement not covered by the profile appears in "Missing", never in the CV body.

**AC3: Gap flow**
- When the user answers a Missing item with real detail, the CV regenerates and includes it, with the answer as its source.
- When the user skips it, it stays in "Missing".

**AC4: Failure handling**
- With the Ilmu API unavailable (or its credit budget exhausted) **and** the Ollama process stopped, the user still gets a clear friendly message, no crash, no blank page. If either provider works, the user gets a result.

**AC5: Export**
- The PDF opens correctly, is readable and fits on 1 to 2 pages, and text is selectable.

**AC6: Resilience**
- After a full PC reboot, the public URL works again without manual steps within 5 minutes.

**AC7: Demo mode**
- ~~From the landing page, a first-time visitor reaches a tailored CV result in at most 3 clicks, with no signup and no personal data entered.~~ Dropped 2026-12-04: the landing page no longer links to the demo. The demo stays at `/demo` (no signup, sample data only) for anyone given the link.

**AC8: Real-user test**
- The real user completes "paste a job ad, get a tailored CV, save it as an application" without help, and says the result is something they would send.

---

## 11. Test data (put in `/test_data`)

- `cv_real_user.pdf` (anonymise if the repo is public; **never commit real personal data to a public repo**)
- `cv_sample.pdf` (a fake CV, used for the public demo)
- `job_ads/job1.txt` to `job5.txt` (real ads the user cares about)
- `expected/` (hand-written notes on what a good output looks like)

---

## 12. Proof and demo (30% real use + 10% demo)

Collect throughout the week:
- Before/after CV screenshots (with permission).
- Time saved (e.g. "tailored 5 applications in 25 min instead of about 3 hours").
- Number of applications the user tracked, and jobs applied to.
- A short quote from the user.
- Usage logs showing real activity.

**Demo video (about 2 minutes):** the real person and their problem (15s), live walkthrough: profile, paste job, gap panel, tailored CV, tracker (60s), proof and quote (30s), what's next (15s).

---

## 13. Timeline (MYT)

| Day | Date | Goal |
|---|---|---|
| 1 | Tue 1 Dec | Spec, real user locked, infra skeleton + public URL, model running on GPU |
| 2 | Wed 2 Dec | First vertical slice: paste job + CV, get tailored output and gaps |
| 3 | Thu 3 Dec | Auth, master profile, CV upload, PDF export. **User gets the link tonight** |
| 4 | Fri 4 Dec | Tracker, reminders. Observe user, log friction |
| 5 | Sat 5 Dec | Cover letter, experience interview mode, fix top 3 user issues |
| 6 | Sun 6 Dec | Interview prep, polish, mobile, hardening, backups, monitoring. Collect proof |
| 7 | Mon 7 Dec | Reboot and fallback tests, demo mode check, record demo video |
| Deadline | Tue 8 Dec | **Submit well before 12pm** |

Keep the site running through 9 to 14 Dec (judging) and beyond (finals TBC).

---

## 14. Working agreements for ILMUcode

- One task at a time. Ask for a short plan before large changes.
- Commit after each working task, with a clear message. Push to GitHub.
- Never commit secrets, `.env` files or real personal data.
- Write tests for each acceptance check where practical.
- Update `PROGRESS.md` after each task: done, in progress, next, known issues.
- If a requirement is ambiguous, ask instead of guessing.
- Keep the app deployable at all times. Do not leave `main` broken.

---

## 15. Open questions (resolve early)

1. Are open-source/self-hosted models allowed in this hackathon, and are there rules on how tokens are used? (Check T&Cs, the "Do's and don'ts" video and Discord support.)
2. What exactly must the submission include (live URL, repo link, demo video, test account)?
3. How will judges test the site, and does it need to be online at specific times?
4. Does the hackathon free credit cover API use (not just app chat), and what are its limits (expiry, rate limits, quota)? Confirm before Day 2.
5. Which domain and Cloudflare account will the public URL use?

---

## 16. Definition of done

- Live public URL, working from a phone on mobile data.
- A real user has used it for real applications.
- All P0 features work. P1 features work as time allows.
- Demo mode works without signup.
- Survives a reboot and falls back gracefully if the model is down.
- GitHub repo with a clear README, no secrets, and setup steps.
- Demo video recorded, and the submission sent before 8 Dec 12pm.
