# =============================================================================
# MemLayer Backend (NestJS + Prisma + MCP) — Hugging Face Docker Space
# =============================================================================

# --- Stage 1: Build ---
FROM node:22-slim AS builder

WORKDIR /app

# Prisma query engine requires OpenSSL + CA certs on Debian slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

COPY tsconfig*.json nest-cli.json ./
COPY src ./src
RUN npm run build

# Prune dev dependencies while keeping generated @prisma/client
RUN npm prune --omit=dev

# --- Stage 2: Runtime (non-root UID 1000 required by Hugging Face Spaces) ---
FROM node:22-slim AS runner

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
ENV PORT=7860

COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --from=builder --chown=node:node /app/prisma ./prisma
COPY --from=builder --chown=node:node /app/package.json ./package.json

USER node

EXPOSE 7860

# Optional: run prisma db push automatically on boot only if schema changes are safe.
# Since your Aiven schema is already synced, start directly for fast startup:
CMD ["node", "dist/main.js"]
