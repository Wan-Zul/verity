# Verity

**Your real story, tailored to every job.**

Verity is a web app that helps one person manage a job hunt: enter their
experience once, generate a CV tailored to each job ad, and track every
application. The AI only rewrites and organises what the user has really
done — it never invents experience.

Built for the Jom Bina hackathon (ILMUcode). Stack: Next.js 14 + React +
Tailwind, Postgres, Caddy, Cloudflare Tunnel, ILMU API (primary AI) with
local Ollama fallback.

---

## Try it

Demo accounts (seeded via `npx tsx prisma/seed.ts`):

| Account                | Role  | Sees                          |
| ---------------------- | ----- | ----------------------------- |
| `admin@example.com` / `admin12345` | admin | Tracker, Profile, Health |
| `user@example.com` / `user12345`   | user  | Tracker, Profile          |

Or click **Try the demo** on the landing page — no signup, sample data only.

The core flow: Tracker → Add application (fill the form or import from a
job link) → status **Pending** → Tailor the resume (AI adjusts your saved
profile for this job, every bullet citing its source items) → Export as
PDF → send it → **Mark as Applied** (a 7-day follow-up reminder is set).
Cover letter and Interview prep (STAR answers) live in the same flow.

## How the honesty guard works

Verity never lets the AI claim something you didn't do:

1. **Numbered profile items.** Your profile is parsed into items E1, E2… —
   skills, employers, numbers and dates live in code, not in the prompt's
   imagination. No RAG, no vector database.
2. **Source IDs required.** Every generated CV bullet must cite the item(s)
   it was written from (`source_ids`). Bullets without a valid source are
   dropped and surfaced as "Checked and left out" with the reason.
3. **Deterministic claim scan.** After the model responds, code (not the
   model) checks every claim word and number in each bullet against the
   cited items' text. Unprovable claims are dropped — never shown as fact.
4. **Gaps, not fabrications.** Job requirements your profile doesn't cover
   appear in the gap panel as **Missing** with a "Do you have this?" box —
   they are never written into the CV. Your answer becomes a new profile
   item (with the answer as its source) only when you save it.
5. **STAR answers and cover letters** pass through the same gates: answers
   whose facts don't trace to cited items are dropped; letters are written
   only from your items and the job's own details.
6. **Untrusted input.** Pasted job ads, uploaded text and fetched job pages
   are data-fenced in every prompt — instructions inside them are ignored —
   and outputs are zod-validated before use.

## The AI model

- **Primary:** the ILMU API (YTL AI Labs, OpenAI-style chat completions) —
  endpoint, model and key come from `.env` (`ILMU_API_BASE_URL`,
  `ILMU_API_KEY`, `ILMU_MODEL`), paid from the hackathon credit with a
  daily request budget cap.
- **Fallback:** local Ollama on the host GPU (RTX 3070), reached from the
  container at `http://host.docker.internal:11434`, switchable off with
  `OLLAMA_ENABLED=false`. When both are down the app shows a friendly
  message and keeps your work — it never crashes or shows a raw error.
- Every call goes through **one module** (`src/server/ai/client.ts`):
  provider switch, timeouts, one retry on invalid output, a 2-concurrent
  request queue, per-user rate limits, and logging. Prompts live in
  versioned files in `/prompts` — never in code.

## Quick run (local development)

```bash
npm install
cp .env.example .env      # fill in values; see the comments in the file
npm run dev               # http://localhost:3000
```

## Run in Docker (production layout)

```bash
cp .env.example .env      # fill in ILMU keys + CF_TUNNEL_TOKEN
docker compose up -d --build
```

Database migrations run automatically when the web container starts, so a
fresh volume comes up with tables and no manual `prisma` command. To seed
the demo accounts on a fresh deploy, run `npx tsx prisma/seed.ts` (in
production it needs `ALLOW_SEED=true` and `SEED_ADMIN_PASSWORD` /
`SEED_USER_PASSWORD` set, and it never resets an existing password).

This starts four services, all with `restart: unless-stopped`:

| Service     | What it is                                                        |
| ----------- | ----------------------------------------------------------------- |
| `web`       | Next.js app (UI + API), reached only inside the compose network   |
| `db`        | Postgres 16, data on the named volume `verity_pgdata`             |
| `proxy`     | Caddy on ports 80/443 — **the only service exposed to the tunnel** |
| `cloudflared` | Cloudflare Tunnel: public HTTPS hostname → `proxy`              |

Check everything is alive: `curl http://localhost/api/health` (or open
`/health` in the browser). It reports the API, the database, the ILMU API
reachability and the Ollama fallback status.

## Configure the Cloudflare Tunnel (stable public hostname)

One-time setup, about 10 minutes:

1. Sign in to <https://one.dash.cloudflare.com> (a free Cloudflare account
   with any domain you control works).
2. **Networks → Tunnels → Create a tunnel** → choose **Cloudflared** →
   name it `verity`.
3. When it shows you the install command, copy just the long token from
   `--token eyJ...` into `.env` as `CF_TUNNEL_TOKEN=eyJ...`.
4. **Public hostname** tab → Add: your hostname (e.g.
   `verity.yourdomain.com`) → Service type **HTTP** → URL **`proxy:80`**.
5. Set the same hostname in `.env` as `PUBLIC_HOSTNAME=...`.
6. `docker compose up -d cloudflared` (or restart everything:
   `docker compose up -d`).

The app is now reachable at `https://verity.yourdomain.com`. The tunnel
survives reboots because every service restarts automatically.

### Test from a phone on mobile data

1. Disconnect the phone from Wi-Fi so it is truly on mobile data.
2. Open `https://verity.yourdomain.com` — you should see the Verity
   landing page.
3. Open `https://verity.yourdomain.com/health` — every probe should
   report its state.
4. If the page does not load: check `docker compose ps` (all services
   `Up`), then `docker compose logs cloudflared` for tunnel errors.

## Start on boot (Windows)

- **Docker Desktop → Settings → General → "Start Docker Desktop when you
  sign in to your computer"** — enable it.
- That is all: `restart: unless-stopped` brings `web`, `db`, `proxy` and
  `cloudflared` back up automatically when Docker starts, so the public
  URL recovers within ~2 minutes of signing in (AC6).
- Optional hardening: `Settings → Power` — prevent Windows from sleeping
  while judging is on (`powercfg /change standby-timeout-ac 0` in an
  admin terminal).

### WSL2 or Hyper-V?

Check with `docker info` → look at the `Operating System` line (WSL2 shows
a Linux kernel). Either backend works: `host.docker.internal` is mapped
by `extra_hosts: host-gateway` in `docker-compose.yml`. With WSL2, make
sure Ollama on the host listens on `0.0.0.0`:
`setx OLLAMA_HOST 0.0.0.0` then restart Ollama.

## Environment variables

Every variable is documented with comments in [`.env.example`](.env.example).
The important ones:

- `ILMU_API_BASE_URL`, `ILMU_API_KEY`, `ILMU_MODEL` — primary AI provider
- `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `OLLAMA_ENABLED` — local fallback
- `AI_TIMEOUT_MS`, `AI_DAILY_BUDGET_REQUESTS` — AI module limits
- `DATABASE_URL` / `POSTGRES_PASSWORD` — Postgres
- `CF_TUNNEL_TOKEN`, `PUBLIC_HOSTNAME` — public URL

## Repo layout

```
src/app/            Next.js pages + API routes
src/components/     UI components (AppShell, LandingNav)
src/lib/            types, shared auth types
src/server/ai/      the ONE AI module (provider switch, queue, validation)
src/server/         honesty validation, auth, db, cv parser
prisma/             schema, migrations, demo-account seed
prompts/            versioned prompt files (v1, v2…)
scripts/            backup-db.sh (daily Postgres backup)
test_data/          sample CV + 3 job ads, Playwright verification scripts
tests/              vitest suites (ACs, honesty gates, final checklist)
public/brand/       logo + favicon (navy/gold)
```

## Tests

```bash
npm test            # 53 tests: AC1-AC4 flows, honesty gates, STAR validation,
                    # cover-letter retry, experience interview, final checklist
```

The acceptance-check tests drive the AI with a mocked provider (injected
transport), so they pass without any API key. With real `.env` values,
paste `test_data/cv_sample.txt` + `test_data/job_ads/job1.txt` into the
flow to see real output.

## Acceptance checks (AC1–AC8)

| AC | What | Status |
| --- | --- | --- |
| 1 | Job ad extraction: company/role/deadline + 5+ requirements, nulls when missing | Automated (tests/acceptance.test.ts) |
| 2 | Honest tailoring: no unprovable claim, sources per bullet, Missing never in the CV | Automated (tests/acceptance.test.ts, honesty tests) |
| 3 | Gap answers: answered → into the CV with the answer as source; skipped → stays Missing | Automated (tests/ac3-gap-answers.test.ts) |
| 4 | Provider failure → friendly message or fallback, no crash | Automated (tests/acceptance.test.ts + live checks) |
| 5 | PDF export: opens, readable, 1–2 pages, selectable text | Manual — Export as PDF in the flow's Resume tab (print view) |
| 6 | Full PC reboot → public URL back within 5 minutes | Manual — all services `restart: unless-stopped`; see "Start on boot" |
| 7 | Demo: ≤3 clicks to a tailored CV, no signup | Landing → Try the demo (2 clicks) |
| 8 | Real user completes paste → tailored CV → saved application unaided | Manual — run it with your real user |

## Secrets

`.env` is gitignored. Never commit API keys, tokens, or real personal
data. `test_data/` must contain only fake sample data unless the repo is
private and you decide otherwise.
