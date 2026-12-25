# Page Override: API Keys & Webhooks (`/api-keys` & `/webhooks`)

Extends [MASTER.md](../MASTER.md). Directly inspired by **Supabase's two-column configuration layout**.

## Layout Structure (`/api-keys`)
- **Two-column desktop layout (`grid-cols-1 lg:grid-cols-12 gap-8`):**
  - **Left Column (`lg:col-span-4` — Contextual Guidance):**
    - Section heading + concise security guidance.
    - Quick links (`REST API Reference`, `MCP Auth Guide`, `Rate Limits`).
    - Compact warning note on keeping `secret` keys server-side only (never in browser bundles).
  - **Right Column (`lg:col-span-8` — Structured Credential Cards):**
    - **Project API Keys Card:**
      - `publishable` / `read_only` key row with neutral scope pills + `SecretKeyField` (`Copy`).
      - `secret` / `full_access` key row with rose tinted `secret` badge + masked `SecretKeyField` (`Reveal`, `Copy`, `Rotate`).
    - **Endpoint Configuration Card:**
      - REST API Base URL (`https://api.memlayer.dev/v1`) with `Copy`.
      - MCP Server URL (`https://mcp.memlayer.dev/sse`) with `Copy`.
    - **Scoped Personal/Service Tokens Table:**
      - Columns: `Name`, `Prefix` (`ml_live_…`), `Scopes`, `Last Used`, `Expires`, `Actions` (`Revoke`).
      - `+ Create API Key` opens a React Hook Form + Zod validated dialog revealing the full key **once** upon creation.

## Layout Structure (`/webhooks`)
- Same disciplined two-column or full-width card + delivery log table pattern:
  - Endpoint URL, subscribed events (`memory.created`, `memory.updated`, `memory.conflict`, `integration.synced`), signing secret (`whsec_••••` with `Reveal`/`Copy`), status badge (`Active` / `Failing`), and expandable **Delivery Log** with HTTP status code, latency (`ms`), and JSON payload inspector.
