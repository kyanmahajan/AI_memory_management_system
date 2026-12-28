---
title: MemLayer API & MCP
emoji: 🧠
colorFrom: indigo
colorTo: gray
sdk: docker
app_port: 7860
pinned: false
---

# MemLayer Backend (NestJS + Prisma + MCP)

Deployed as a **Docker Space** on Hugging Face.

## Required Space Secrets (`Settings → Variables and secrets`)
Add these as **Secrets** (never hardcode them in `Dockerfile` or `.env`):
- `DATABASE_URL` — your Aiven PostgreSQL connection URI (`?sslmode=require`)
- `JWT_SECRET` — strong random 64-char secret
- `FRONTEND_URL` — your deployed frontend URL (e.g. `https://your-app.vercel.app`)

Optional (for Google OAuth):
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_CALLBACK_URL` — `https://<your-space>.hf.space/v1/auth/google/callback`

## Live Endpoints
- Health check: `GET /v1/health`
- Auth & REST API: `/v1/auth/*`, `/v1/memories/*`, `/v1/projects/*`, `/v1/api-keys/*`
- Streamable HTTP MCP Server: `POST /v1/mcp` (`Authorization: Bearer ml_live_sk_...`)
