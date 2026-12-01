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
src/components/     UI components (AppShell, TopNav, SourceChip)
src/lib/            types, sample data, client store
src/server/ai/      the ONE AI module (provider switch, queue, validation)
src/server/         honesty validation
prompts/            versioned prompt files (v1, v2…)
public/brand/       logo + favicon (navy/gold)
test_data/          sample CV + job ads, Playwright test scripts
design-system/      generated design tokens + design plan
```

## Secrets

`.env` is gitignored. Never commit API keys, tokens, or real personal
data. `test_data/` must contain only fake sample data unless the repo is
private and you decide otherwise.
