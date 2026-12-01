# P0-3: Migrations on deploy, `.env.example`, safe seed

**Priority:** stop-ship · **Size:** S · **Branch:** `fix/P0-3-deploy`

## Goal
`docker compose up` on an empty database gives a working app. The repo
documents every env var. Re-running the seed never resets a real password.

## Lesson
"It works on my machine" usually means a step only you know about.
`prisma migrate deploy` is such a step: nothing in the Dockerfile runs it,
so a fresh volume has no tables. The judges' reboot test (AC6) and any new
machine will fail. **Every step needed to start the app belongs in the
code, not in your memory.** Seeds are the same: they run on every deploy,
so they must be safe to run twice.

## Files
- `Dockerfile`
- `.env.example` (new)
- `prisma/seed.ts`
- `README.md` (setup section only)

## Steps
1. **Dockerfile.** The runner stage uses Next's standalone output, which
   does not include the Prisma CLI. In the runner stage:
   - `COPY --from=builder /app/prisma ./prisma`
   - `COPY --from=deps /app/node_modules/prisma ./node_modules/prisma`
   - `COPY --from=deps /app/node_modules/@prisma ./node_modules/@prisma`
   - Replace `CMD` with
     `CMD ["sh", "-c", "node node_modules/prisma/build/index.js migrate deploy && node server.js"]`
   - Build and run it. If the engine binary is missing on Alpine, add
     `binaryTargets = ["native", "linux-musl-openssl-3.0.x"]` to the
     generator block in `schema.prisma`. Report which one you needed.
2. **`.env.example`.** List every variable the code reads, with a short
   comment and a placeholder value: `DATABASE_URL`, `POSTGRES_PASSWORD`,
   `ILMU_API_BASE_URL`, `ILMU_API_KEY`, `ILMU_MODEL`, `OLLAMA_ENABLED`,
   `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `AI_TIMEOUT_MS`,
   `AI_DAILY_BUDGET_REQUESTS`, `FORCE_SECURE_COOKIE`, `CF_TUNNEL_TOKEN`.
   Find any others with `grep -rn "process.env" src prisma`. Use
   placeholders that contain `CHANGE-ME`, which `isPlaceholder()` in
   `src/server/ai/client.ts:83` already treats as unset.
3. **Seed** (`prisma/seed.ts`):
   - If `NODE_ENV === "production"` and `ALLOW_SEED !== "true"`, log
     "Seed skipped in production" and exit 0.
   - Change the upsert's `update` to `{}`, so existing users keep their
     password and role.
   - Read the demo passwords from `SEED_ADMIN_PASSWORD` /
     `SEED_USER_PASSWORD`, falling back to the current values only outside
     production. Add both to `.env.example`.
4. **README:** under setup, add the `.env.example` copy step and say that
   migrations run on container start.

## Done when
- `docker compose down -v && docker compose up -d --build`: the app loads
  and signup works. No manual `prisma` command.
- Running the seed twice keeps a changed password.
- `npm test` passes.

## Don't touch
`docker-compose.yml` services, the Caddyfile.
