# MemLayer Backend (NestJS + Prisma + Aiven PostgreSQL)

REST API for **MemLayer** supporting:
- **Google OAuth 2.0 Login** (`HttpOnly` JWT session cookie + Bearer fallback)
- **User & Workspace Management** (auto-provisions default workspace + `General` project on first login)
- **Projects / Collections CRUD**
- **Manual Memories & Chunks CRUD** (create, edit, tag, pin, verify, archive, reorder chunks, automatic token calculation, version history)

> MCP server & AI agent integration endpoints are intentionally deferred to a later phase.

---

## Setup

```bash
cd backend
npm install
npx prisma generate
npx prisma db push      # Pushes schema to Aiven PostgreSQL
npm run start:dev       # Starts API on http://localhost:4000/v1
```

### Environment Variables (`backend/.env`)
Copy `.env.example` → `.env` and fill:
- `DATABASE_URL`: Aiven PostgreSQL connection URL (must keep `?sslmode=require`)
- `JWT_SECRET`: strong random string
- `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET`: from Google Cloud Console → *APIs & Services → Credentials → OAuth 2.0 Client IDs*
  - Authorized redirect URI: `http://localhost:4000/v1/auth/google/callback`

---

## API Endpoints (`/v1`)

### Health
- `GET /v1/health` — checks live Aiven PostgreSQL connectivity

### Auth & User
- `GET /v1/auth/google` — redirects to Google OAuth consent screen
- `GET /v1/auth/google/callback` — upserts user in Postgres, sets `HttpOnly` JWT cookie, redirects to frontend
- `GET /v1/auth/me` *(auth)* — returns session user
- `POST /v1/auth/logout` — clears session cookie
- `GET /v1/users/me` *(auth)* — returns full profile, workspaces, and counts
- `PATCH /v1/users/me` *(auth)* — updates display name fields

### Projects (Collections)
- `GET /v1/projects` *(auth)*
- `GET /v1/projects/:id` *(auth)*
- `POST /v1/projects` *(auth)*
- `PATCH /v1/projects/:id` *(auth)*
- `DELETE /v1/projects/:id` *(auth)*

### Memories & Chunks
- `GET /v1/memories` *(auth)* — query filters: `q`, `projectId`, `status`, `scope`, `type`, `tag`
- `GET /v1/memories/:id` *(auth)* — includes ordered `chunks` and `versions`
- `POST /v1/memories` *(auth)* — optionally accepts initial `chunks: [{ heading, content }]`
- `PATCH /v1/memories/:id` *(auth)*
- `DELETE /v1/memories/:id` *(auth)*
- `GET /v1/memories/:id/chunks` *(auth)*
- `POST /v1/memories/:id/chunks` *(auth)*
- `PATCH /v1/memories/:id/chunks/:chunkId` *(auth)*
- `DELETE /v1/memories/:id/chunks/:chunkId` *(auth)*
- `PUT /v1/memories/:id/chunks/reorder` *(auth)* — `{ chunkIds: string[] }`
