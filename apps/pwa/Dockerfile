# syntax=docker/dockerfile:1

# =============================================================================
# Dockerfile de producao para o PWA (apps/pwa) — deploy em ECS/Fargate.
# Multi-stage build sobre Node.js 20 Alpine, output standalone do Next.
# Contexto de build = raiz do monorepo (docker build -f apps/pwa/Dockerfile .).
# =============================================================================

# -----------------------------------------------------------------------------
# Stage 1 - deps: instala as dependencias do monorepo (cacheavel)
# -----------------------------------------------------------------------------
FROM node:20-alpine AS deps
# libc6-compat cobre libs nativas que algumas deps esperam no Alpine
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Copia apenas os manifests para maximizar o cache de camadas.
# O npm ci no monorepo precisa do lockfile da raiz + de TODOS os package.json
# dos workspaces declarados no lockfile; se faltar algum, o npm ci fica
# inconsistente e as devDependencies nao ficam disponiveis.
COPY package.json package-lock.json ./
COPY apps/owner/package.json ./apps/owner/package.json
COPY apps/pwa/package.json ./apps/pwa/package.json
COPY apps/super-admin/package.json ./apps/super-admin/package.json
COPY packages/shared/package.json ./packages/shared/package.json

# --ignore-scripts e obrigatorio: o postinstall do pwa (cd functions && npm install)
# aponta para um diretorio ainda nao copiado neste stage e nao e necessario para o build.
RUN npm ci --no-audit --no-fund --ignore-scripts

# -----------------------------------------------------------------------------
# Stage 2 - builder: compila o app pwa e gera o standalone
# -----------------------------------------------------------------------------
FROM node:20-alpine AS builder
WORKDIR /app

# Reaproveita node_modules do stage de deps
COPY --from=deps /app/node_modules ./node_modules
# Copia o restante do codigo-fonte do monorepo
COPY . .

# Variaveis NEXT_PUBLIC_* sao inlined no bundle em tempo de build; precisam existir aqui.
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

# Desliga telemetria e builda o workspace pwa via WEBPACK (NAO turbopack).
# O script npm 'build' do pwa usa --turbopack, que e instavel com output:standalone
# no Windows; por isso chamamos o next build direto no workspace.
ENV NEXT_TELEMETRY_DISABLED=1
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

# Usuario sem privilegios para rodar a aplicacao
RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nextjs

# Copia os assets publicos e o build standalone (inclui apenas os node_modules necessarios).
# No monorepo com outputFileTracingRoot na raiz, o standalone preserva a estrutura apps/pwa.
COPY --from=builder --chown=nextjs:nodejs /app/apps/pwa/public ./apps/pwa/public
COPY --from=builder --chown=nextjs:nodejs /app/apps/pwa/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/pwa/.next/static ./apps/pwa/.next/static

USER nextjs

EXPOSE 3000

# O server.js do standalone fica no caminho do app dentro da estrutura do monorepo
CMD ["node", "apps/pwa/server.js"]
