# Page Override: Overview Dashboard (`/`)

Extends [MASTER.md](../MASTER.md).

## Layout Structure
- **Header Row:** Page title (`Overview`), active workspace scope subtitle, timeframe segmented control (`24h` · `7d` · `30d`), and primary CTA (`+ Add Memory`).
- **Row 1 — KPI Telemetry Strip (4-col desktop / 2-col tablet / 1-col mobile):**
  1. `Total Memories` — `tabular-nums` count + delta + sparkline
  2. `Context Recalls (7d)` — retrieval count across all assistants
  3. `Avg Recall Latency` — `p50 / p95` in `ms` (`JetBrains Mono`)
  4. `Active Connections` — connected AI tools (`4 / 6 active`)
- **Row 2 — Primary Split (8 / 4 columns on `lg+`):**
  - **Left (8 cols):** `Memory Activity` multi-series Recharts area/line chart (`Writes` solid indigo, `Recalls` dashed emerald) with series toggles, timeframe hover crosshair, and accessible summary table toggle.
  - **Right (4 cols):** `Connected Assistants` compact health card (ChatGPT, Claude, Gemini, Cursor, Custom MCP) with provider dot, last sync timestamp, sync count, and `Manage` link.
- **Row 3 — Secondary Split (7 / 5 columns on `lg+`):**
  - **Left (7 cols):** `Recent Memory Syncs` high-density table (`ID`, `Summary`, `Source`, `Scope`, `Confidence`, `When`) — clicking a row opens the Inspector `Sheet` directly.
  - **Right (5 cols):** `Quick Setup & MCP Snippet` card (Supabase-inspired crisp bordered card with `Cursor` / `Claude` / `ChatGPT` tabs and copy button) + `Conflicts Needing Review` alert callout linking to `/triage`.

## Density & Tone
- Zero hero banner inside the logged-in dashboard — jump straight into live telemetry.
- Keep vertical gaps consistent at `16px` (`gap-4`) between cards and `20px` between major rows.
