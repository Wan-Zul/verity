# Node 22+: the PDF reader (unpdf / pdf.js) needs the global Iterator.
# Verity web app — Next.js standalone build (see next.config.mjs output: "standalone")
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# legacy-peer-deps: vitest@5 declares @types/node ^22 but the project pins ^20;
# the lockfile resolves fine, npm ci's strict peer check does not.
RUN npm ci --legacy-peer-deps

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Generate the Prisma client: npm ci ran before the schema was copied, so
# the postinstall hook couldn't do it.
RUN npx prisma generate
# Build-time env placeholders (runtime values come from docker-compose/.env)
ENV NEXT_TELEMETRY_DISABLED=1
ENV DOCKER_BUILD=1
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup -S nodejs && adduser -S nextjs -G nodejs

# Standalone output: server + minimal node_modules only
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
# Prompts are read from disk at runtime by the AI module
COPY --from=builder --chown=nextjs:nodejs /app/prompts ./prompts

# Prisma CLI + client and the schema, so `migrate deploy` can run on start.
# The standalone output does not include them. Ownership matters: the app
# runs as nextjs, and Prisma writes engine files into node_modules on first
# run. OpenSSL is required by the query engine on Alpine.
RUN apk add --no-cache openssl
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/prisma ./node_modules/prisma
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/@prisma ./node_modules/@prisma
# pdfkit requires its standard fonts (js/standard-fonts/*.cjs) dynamically, so
# standalone tracing leaves them out and every PDF download fails.
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/pdfkit ./node_modules/pdfkit

USER nextjs
EXPOSE 3000
# Migrations run on every container start, before the server (AC6: a fresh
# volume must come up working with no manual prisma command).
CMD ["sh", "-c", "node node_modules/prisma/build/index.js migrate deploy && node server.js"]
