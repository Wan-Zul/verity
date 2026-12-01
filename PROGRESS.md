# Project Progress

## Phase 1 — Infrastructure skeleton (branch: feature/phase1-infra) ✅ COMPLETE

### Done
- [x] Design tokens in ONE place: `src/app/globals.css` (raw palette + RGB-channel + semantic tokens); `tailwind.config.ts` maps every Tailwind colour to them via `<alpha-value>` — no hard-coded hex in any component (verified by grep sweep)
- [x] Brand: brand-navy `#0F1F3D`, brand-gold `#C9A24B`, bg-page `#F8F9FC`, surface white, text-muted `#64748B`, border `#E5EAF1`; Inter font; gold never used for body/small text (accent-ink `#7A5A19` for gold-context labels); Missing state = warning token `#B45309` + label, never colour alone
- [x] Retheme sweep: all pages/components moved from teal/orange to navy/gold (landing, login, signup, AppShell, TopNav, tailored, profile, tracker, add-application, settings, export route)
- [x] `/api/health` endpoint: reports api / database / ILMU API / Ollama with up-down-not_configured states + 4s timeout probes; human-readable `/health` page consumes it
- [x] Docker Compose: `web` (Next.js standalone), `db` (postgres:16-alpine, named volume `verity_pgdata`, healthcheck, no published ports), `proxy` (Caddy, only exposed service), `cloudflared` (tunnel token from .env) — all `restart: unless-stopped`; `web` reaches Ollama via `extra_hosts: host-gateway`
- [x] `Dockerfile` (multi-stage standalone build, non-root user, prompts + public copied), `Caddyfile`, `.dockerignore`
- [x] `.env.example`: every variable explained; ILMU values marked `CHANGE-ME` (base URL, key, model unknown — waiting on user)
- [x] `README.md`: what Verity is, quick run, Docker run, Cloudflare Tunnel setup step-by-step, Windows boot config, phone-on-mobile-data test, WSL2 note, repo layout, secrets rule
- [x] Favicon + placeholder logo in navy/gold at `public/brand/` (SVG); replaces the scaffold favicon
- [x] AI client renamed to `ILMU_API_BASE_URL` env var per the new decisions

### Verification (this phase)
- `npm run build` clean (all 14 routes)
- `curl /api/health`: api=up, database=not-configured (expected bare), ILMU=not-configured (CHANGE-ME placeholders), Ollama=down (not running on this machine — honest probe)
- Playwright: 16 page/viewport screenshots at 390px/1440px, all 0px horizontal overflow (`test_data/verify_layout.py`)
- Docker Compose itself not yet run in this session (needs Docker Desktop running + CF token) — see checkpoint steps

### Known issues / open questions
- **ILMU_API_BASE_URL, ILMU_API_KEY, ILMU_MODEL: unknown** — placeholders in `.env.example`, health reports not-configured until provided
- **Cloudflare domain + CF_TUNNEL_TOKEN: unknown** — cloudflared service will fail to start until the token is set (documented in README)
- Docker Desktop backend (WSL2 vs Hyper-V) unconfirmed — README covers both
- Health page is inside the (app) route group (sidebar shows on it) — fine for now
- Gap-panel status colours (Matched/Rephrased/Missing) will be re-wired in Phase 2 when the tailoring flow is rebuilt

## Next
- Phase 2: first vertical slice — AI module prompts/schemas, honesty validation, paste CV + job ad page, AC1/AC2/AC4 tests
