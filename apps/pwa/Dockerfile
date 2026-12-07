# syntax=docker/dockerfile:1

# =============================================================================
# Dockerfile de producao do PWA (app alvo: apps/pwa) no monorepo Next.js.
# Build com contexto na RAIZ do monorepo:
#   docker build -f apps/pwa/Dockerfile .
# Multi-stage sobre Node.js 20 Alpine, output standalone do Next (webpack).
# =============================================================================

# -----------------------------------------------------------------------------
# Stage 1 - deps: instala dependencias do monorepo (cacheavel)
# -----------------------------------------------------------------------------
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Copia o lockfile da raiz + TODOS os package.json dos workspaces. Se faltar
# algum, o npm ci fica inconsistente e as devDependencies nao ficam disponiveis.
COPY package.json package-lock.json ./
COPY apps/owner/package.json ./apps/owner/package.json
COPY apps/pwa/package.json ./apps/pwa/package.json
COPY apps/super-admin/package.json ./apps/super-admin/package.json
COPY packages/shared/package.json ./packages/shared/package.json

# --ignore-scripts evita postinstall de workspaces cujo diretorio ainda nao foi copiado.
RUN npm ci --no-audit --no-fund --ignore-scripts

# -----------------------------------------------------------------------------
# Stage 2 - builder: compila o app pwa e gera o standalone (webpack)
# -----------------------------------------------------------------------------
FROM node:20-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Variaveis publicas NEXT_PUBLIC sao inlinadas no bundle em tempo de build.
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_SENTRY_DSN
ARG NEXT_PUBLIC_SUPER_ADMIN_ID
ARG NEXT_PUBLIC_OWNER_URL
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY
ENV NEXT_PUBLIC_SENTRY_DSN=$NEXT_PUBLIC_SENTRY_DSN
ENV NEXT_PUBLIC_SUPER_ADMIN_ID=$NEXT_PUBLIC_SUPER_ADMIN_ID
ENV NEXT_PUBLIC_OWNER_URL=$NEXT_PUBLIC_OWNER_URL
ENV NEXT_TELEMETRY_DISABLED=1

# Build com webpack (sem --turbopack): o standalone com turbopack e experimental.
RUN npx --workspace @piscineiro/pwa next build

# -----------------------------------------------------------------------------
# Stage 3 - runner: imagem final minima, so com o standalone
# -----------------------------------------------------------------------------
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/apps/pwa/public ./apps/pwa/public
COPY --from=builder --chown=nextjs:nodejs /app/apps/pwa/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/pwa/.next/static ./apps/pwa/.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "apps/pwa/server.js"]
