# MemLayer — Master Design System (`MASTER.md`)

> **Status:** Verified Design System v1.0 (UI UX Pro Max workflow)  
> **Working Brand:** MemLayer *(shared memory layer for ChatGPT, Claude, Gemini, Cursor & MCP agents)*  
> **Frontend Stack:** Next.js (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui · TanStack Query · Zustand (client UI state only) · React Hook Form + Zod · Phosphor Icons (`@phosphor-icons/react`) · Recharts  
> **Backend Target:** NestJS + TypeScript (REST API · OAuth/Sessions · MCP Server · RBAC Workspaces · Memory APIs · Webhooks)  
> **Tokens File:** [tokens.css](./tokens.css)

---

## 1. Design Philosophy & Dials

Synthesized from the UI UX Pro Max design engine and the three reference interfaces:

| Dial | Value | Rationale |
|------|-------|-----------|
| **Variance** | `4/10` (Balanced / Precision) | Crisp structural grids, predictable chrome, zero chaotic layouts. |
| **Motion** | `3/10` (Subtle / Snappy) | `120ms–240ms` state transitions (`cubic-bezier(0.2, 0.8, 0.2, 1)`), zero theatrical bounce; respects `prefers-reduced-motion`. |
| **Density** | `8/10` (Dense / Developer SaaS) | High information-per-viewport like Linear & Supabase, with comfortable reading measure inside detail panels. |

### Reference DNA Synthesis
1. **Linear** → Obsidian-layered dark shell, collapsible grouped list rows with monospace IDs (`MEM-1042`), status rings, inline filter pills, `Cmd+K` command bar, and docked **right Inspector Panel** with properties + progress sparkline.
2. **Supabase** → Ultra-clean narrow icon-rail option, top breadcrumb switcher (`Workspace [Plan] / Project`), two-column configuration cards (guidance on left, structured cards on right), masked secrets with `Reveal`/`Copy` actions, and restrained emerald status accents.
3. **Notion (Light Mode + AI Copilot)** → Crisp dual-theme **Light Mode** (`#FFFFFF` / `#F7F7F5`), structured database tables with clean property columns, and a bottom-right **floating Memory Copilot** popover aware of the active workspace/memory context.
4. **Raycast & Vercel** → Keyboard-first navigation (`Cmd+K`, `G+M`, `G+I`, `G+K`, `/`), hairline `1px` borders instead of heavy shadows, crisp typography with tight negative tracking on headings, and calm monochrome surfaces where accent color encodes meaning.

---

## 2. Color System (Dual-Theme, WCAG AA Verified)

90%+ of any viewport stays **neutral/achromatic**. Color is reserved for brand focus, live status, semantic memory tags, and tiny 8–10px AI provider dots.

### Dark Mode (Default — Developer-First)
| Token | Hex | Role | Verified Contrast |
|-------|-----|------|-------------------|
| `--surface-canvas` | `#0A0A0C` | Main viewport background | Base |
| `--surface-sidebar` | `#0E0E11` | Navigation sidebar / icon rail | Subtle step |
| `--surface-1` | `#111114` | Cards, panels, tables, inspector | Base elevated |
| `--surface-2` | `#18181C` | Hover rows, popovers, inputs, chips | Interactive elevated |
| `--surface-3` | `#202026` | Active nav item, pressed state | Strong elevated |
| `--text-primary` | `#F4F4F6` | Headings, titles, primary values | **17.16:1** on `surface-1` |
| `--text-secondary` | `#A1A1AA` | Descriptions, labels, nav items | **7.35:1** on `surface-1` |
| `--text-tertiary` | `#868794` | Timestamps, meta IDs, hints | **4.98:1** on `surface-2` |
| `--border-subtle` | `#1E1E24` | Hairline sidebar/row dividers | Structural |
| `--border-default` | `#27272E` | Card & panel borders | Structural |
| `--border-strong` | `#3A3A44` | Active card / hover border | Emphasis |
| `--border-control` | `#656674` | Text inputs, checkboxes (non-text 3:1) | **3.09:1** on `surface-1` |

### Light Mode (Refined Notion / Vercel Option)
| Token | Hex | Role | Verified Contrast |
|-------|-----|------|-------------------|
| `--surface-canvas` | `#FFFFFF` | Main viewport background | Base |
| `--surface-sidebar` | `#F7F7F5` | Warm neutral sidebar | Subtle step |
| `--surface-1` | `#FFFFFF` | Cards, panels, tables | Base |
| `--surface-2` | `#F4F4F2` | Inputs, subtle fills, hover rows | Interactive |
| `--surface-3` | `#EBEBEA` | Active nav item, pressed state | Strong |
| `--text-primary` | `#0F1115` | Headings, titles, values | **18.90:1** on canvas |
| `--text-secondary` | `#52525B` | Descriptions, labels | **7.21:1** on sidebar |
| `--text-tertiary` | `#6D6D78` | Timestamps, IDs, hints | **4.76:1** on sidebar |
| `--border-subtle` | `#ECECE9` | Row & section hairlines | Structural |
| `--border-default` | `#E2E2DD` | Card & panel borders | Structural |
| `--border-control` | `#878792` | Interactive input/control borders | **3.31:1** on sidebar |

### Brand, Status & Provider Tokens
| Role | Dark Text / Dot | Light Text / Dot | Fill (White Text) | Usage |
|------|-----------------|------------------|-------------------|-------|
| **Brand (Indigo)** | `#A5B4FC` (9.46:1) | `#4338CA` (7.90:1) | `#4F46E5` (6.29:1) | Primary CTA, active rings, graph edges, selected states |
| **Success / Synced** | `#34D399` (9.80:1) | `#047857` (5.48:1) | — | MCP connected, live sync, high confidence |
| **Warning / Stale** | `#FBBF24` (11.29:1) | `#B45309` (5.02:1) | — | Needs review, conflict, approaching quota |
| **Danger / Secret** | `#FB7185` (7.00:1) | `#BE123C` (6.29:1) | `#DC2626` (4.83:1) | Revoke key, `secret` badge, destructive modals |
| **Info / Recall** | `#38BDF8` (8.80:1) | `#0369A1` (5.93:1) | — | Retrieval events, semantic search hits |

**AI Provider Identity Dots (strictly 8–10px indicator dot or monochrome icon badge — never full card fills):**
- ChatGPT / OpenAI: `#10A37F` (light) / `#19C37D` (dark)
- Claude / Anthropic: `#D97757` (light) / `#E08A6C` (dark)
- Gemini / Google: `#4285F4` (light) / `#60A5FA` (dark)
- Cursor: `#18181B` (light) / `#E4E4E7` (dark)
- Custom MCP / API: `#7C3AED` (light) / `#A78BFA` (dark)

---

## 3. Typography System

- **UI Sans:** `Inter` via `next/font/google` (`--font-inter`), weights `400, 500, 600, 700`
- **Monospace:** `JetBrains Mono` via `next/font/google` (`--font-jetbrains-mono`), weights `400, 500, 600`
- **Numeric Precision:** Apply `tabular-nums` (`font-variant-numeric: tabular-nums`) on all KPI numbers, latencies, token counts, dates, and chart readouts.

| Scale Token | Font | Size / Line Height | Weight | Tracking | Usage |
|-------------|------|--------------------|--------|----------|-------|
| `page-title` | Inter | `20px / 28px` | `600` | `-0.025em` | Workspace page headers |
| `section-title` | Inter | `15px / 22px` | `600` | `-0.015em` | Card headers, modal titles |
| `kpi-value` | Inter | `26px / 32px` | `600` | `-0.03em` | Dashboard stat figures (`tabular-nums`) |
| `body` | Inter | `13.5px / 20px` | `400` | `-0.006em` | Primary UI prose, memory content preview |
| `body-medium` | Inter | `13px / 18px` | `500` | `-0.005em` | Nav items, list row titles, buttons |
| `label` | Inter | `12px / 16px` | `500` | `0` | Form labels, table column headers, inspector keys |
| `caption` | Inter | `11.5px / 16px` | `400` | `0` | Helper text, subtle status descriptions |
| `micro-upper` | Inter | `10.5px / 14px` | `600` | `+0.06em` | Sidebar section headers (`WORKSPACES`, `DEVELOPERS`) |
| `mono-id` | JetBrains Mono | `12px / 16px` | `500` | `0` | Memory IDs (`MEM-1042`), scope tags, kbd shortcuts |
| `mono-code` | JetBrains Mono | `12.5px / 19px` | `400` | `0` | API keys, MCP JSON config, webhook payloads |

---

## 4. Spacing, Radius & Elevation

- **Base Grid:** `4px` (`0.25rem`) strict spacing rhythm (`4, 8, 12, 16, 20, 24, 32, 40`).
- **Component Padding:**
  - Compact row height: `36px` (grouped list) / `44px` (table with meta)
  - Card padding: `16px` (dense KPI/metric) / `20px` (standard panel) / `24px` (settings form)
  - Control height: `32px` (`sm` toolbar buttons/inputs), `36px` (`md` standard), `40px` (`lg` primary auth/CTA)
- **Border Radius:**
  - `4px`: inline tags, `kbd` keycaps
  - `6px`: buttons, inputs, nav items, chips
  - `8px`: cards, tables, dropdowns, code blocks
  - `12px`: modals, `Cmd+K` palette, floating Copilot widget
- **Elevation Strategy:**
  - Flat `1px solid var(--border-default)` for layout panels & cards (no heavy drop shadows in Dark Mode).
  - Top-edge subtle highlight (`inset 0 1px 0 rgba(255,255,255,0.04)`) inside popovers/modals in Dark Mode.
  - Backdrop blur (`backdrop-blur-md`) **only** on overlays (`Cmd+K` palette, floating Copilot, sticky translucent header).

---

## 5. App Shell & Navigation Architecture

Hybrid **Linear + Supabase + Notion** responsive shell:

- **Top Bar (`48px` sticky):** Breadcrumb workspace/project switcher (`Acme Engineering [Pro] / Core Platform`) · Global `Search / Command` trigger (`⌘K`) · Live Sync pill (`MCP Healthy`) · Theme toggle · Inspector drawer toggle · User avatar menu.
- **Left Sidebar (`240px` expanded ↔ `52px` collapsed icon rail on desktop; slide-over `Sheet` on `<1024px`):**
  - Primary Action + Search row: `+ New Memory` button + `⌘K` icon trigger
  - **Overview**
    - Dashboard (`/`)
    - Activity & Audit (`/activity`)
    - Recall Playground (`/playground`)
  - **Memory**
    - All Memories (`/memories`) — with count badge
    - Collections / Projects (`/collections`)
    - Conflicts & Triage (`/triage`) — with amber count badge when > 0
  - **Connect**
    - AI Assistants & MCP (`/integrations`)
    - API Keys (`/api-keys`)
    - Webhooks (`/webhooks`)
  - **Workspace**
    - Team & Permissions (`/settings/team`)
    - Billing & Quotas (`/settings/billing`)
    - Settings (`/settings`)
  - Bottom pinned: Compact quota indicator (`64% of 50k memories`) + Collapse rail toggle.
- **Right Contextual Inspector (`340px`, collapsible on desktop, `Sheet` on `<1280px`):** Context-aware metadata panel on `/memories`, `/collections`, and `/triage`.
- **Floating Memory Copilot (bottom-right, Notion-inspired):** Collapsible button/popover (`⌘J`) allowing natural-language recall queries scoped to the current page/project (never overlaps focused controls; dismissed with `Esc`).

---

## 6. Iconography & Motion Rules

- **Primary Icon Library:** `@phosphor-icons/react` (single unified library — do not mix with Lucide or emojis).
  - Default weight: `regular` (`1.5px` stroke look), sizes: `14px` (inline micro), `16px` (nav, buttons, inputs), `20px` (empty states/cards).
  - Active nav/status indicator: `fill` or `duotone` strictly at the same hierarchy level.
  - Zero emojis as structural UI icons.
- **Accessibility Semantics:**
  - Decorative icons beside visible labels: `aria-hidden="true"`.
  - Icon-only buttons: explicit `aria-label` + tooltip with shortcut keycap (`⌘K`).
- **Motion Tokens:**
  - Hover / press: `120ms cubic-bezier(0.2, 0.8, 0.2, 1)` (color/border/opacity only — no layout-shifting scale).
  - Popover / Dialog / Dropdown: `160ms` fade + `scale(0.98 -> 1)`.
  - Inspector / Sidebar collapse: `220ms` width/transform transition.
  - All non-essential motion gated behind `prefers-reduced-motion: reduce`.

---

## 7. Data Visualization & Telemetry Standards

Use **Recharts** styled purely with design tokens:
- **Area / Line Sparklines** (memory ingestion, recalls/day, latency p95): `1.5px` stroke, subtle vertical gradient fill (`16% -> 0%` opacity), hairline horizontal gridlines only, crisp mono axis labels (`#868794`).
- **Multi-series encoding:** Never rely on color alone — pair hue with solid/dashed/dotted stroke styles + legend markers + hover tooltip showing exact `tabular-nums` values.
- **Accessibility fallback:** Provide `aria-label` summary and toggleable compact data table for main dashboard charts.
- **KPI cards:** Always display metric label, `tabular-nums` primary value, delta chip (`+14.2% vs 7d`), and compact sparkline — never flashy rainbow gradient backgrounds.

---

## 8. Core Reusable Component Catalog (`shadcn/ui` + Custom)

| Component | Primitive / Build | Key Variants & Details |
|-----------|-------------------|------------------------|
| `AppShell` | `SidebarProvider` + custom header | Dual-mode (`240px` / `52px` rail), responsive `Sheet` on mobile |
| `CommandPalette` | `Command` (`cmdk`) | Global `⌘K` search across memories, assistants, API keys, navigation, theme toggle |
| `MemoryRow` | Custom interactive row | Status icon · `MEM-xxxx` mono ID · single-line title · provider dot chip · confidence % · updated time · keyboard focus ring |
| `MemoryInspector` | Collapsible side panel / `Sheet` | Key-value properties, content diff, tags, provenance graph mini-list, scope permissions |
| `ProviderBadge` | `Badge` extension | Subtle neutral pill + 8px provider dot + label (`ChatGPT`, `Claude`, `Gemini`, `Cursor`, `MCP`) |
| `SecretKeyField` | Custom composite | Masked value (`ml_live_••••••••4f2a`), `Reveal`, `Copy` (with live checkmark toast), `secret` pill |
| `StatusIndicator` | Custom inline pill | `dot + text` (never color alone): `Synced`, `Syncing`, `Stale`, `Conflict`, `Disconnected` |
| `FilterToolbar` | Custom bar | Search input, facet dropdowns (`Provider`, `Scope`, `Type`, `Status`), view toggle (`List`/`Table`/`Board`) |
| `MetricCard` | `Card` extension | Label + `tabular-nums` KPI + delta badge + Recharts micro-sparkline |
| `MemoryCopilot` | Floating `Popover` | Bottom-right `⌘J` assistant with active context pill, suggested prompts, citations back to `MEM-xxxx` |
| `CodeSnippetTabs` | `Tabs` + copy | Instant MCP config tabs (`Cursor`, `Claude Desktop`, `ChatGPT`, `Gemini CLI`, `cURL`) |
| `EmptyState` | Custom pattern | Line icon, crisp 1-line title, 1-line explanation, primary CTA + docs link |

---

## 9. Responsive Breakpoints

| Breakpoint | Width | Layout Behavior |
|------------|-------|-----------------|
| Mobile (`default`) | `< 768px` (`375px` baseline) | Single-column stack · Hamburger drawer nav · Compact topbar · Inspector opens as bottom/full `Sheet` · Tables horizontally scroll or collapse to `MemoryRow` cards |
| Tablet (`md`) | `768px – 1023px` | 2-column KPI grid · Collapsed rail sidebar option or slide-over · Inspector as right `Sheet` |
| Desktop (`lg`) | `1024px – 1279px` | Persistent `240px` or `52px` sidebar · 4-column KPI grid · Two-column config pages · Inspector toggles as overlay drawer |
| Wide (`xl`) | `≥ 1280px` (`1440px` baseline) | Full 3-pane Linear layout: Sidebar + Main Canvas + docked `340px` Inspector panel |

---

## 10. Anti-Patterns (Strict Rules)

- ❌ **No rainbow gradients, neon glows, or glassmorphic card overload** — keep surfaces calm, obsidian/alabaster, and hairline-bordered.
- ❌ **No emojis as UI/navigation icons** — use `@phosphor-icons/react` exclusively.
- ❌ **No color-only status or chart distinctions** — pair with text labels, icons, or dashed lines.
- ❌ **No mixing `lucide-react` and `@phosphor-icons/react`**, or inconsistent stroke weights.
- ❌ **No unlabelled icon buttons** or removed `:focus-visible` outlines.
- ❌ **No full-width long-form prose** — cap memory editor/docs body measure at `68ch`.
- ❌ **No ad-hoc hex colors in components** — always reference semantic CSS variables / Tailwind theme tokens.

---

## 11. Next.js Frontend Architecture (Mapped to NestJS API)

```text
src/
├── app/
│   ├── (auth)/                  # Sign-in, OAuth callback, workspace onboarding
│   ├── (dashboard)/
│   │   ├── layout.tsx           # AppShell (SidebarProvider + TopBar + CommandPalette + Copilot)
│   │   ├── page.tsx             # Overview Dashboard
│   │   ├── memories/page.tsx    # Memory Explorer (+ Inspector)
│   │   ├── collections/page.tsx # Project/Domain Memory Scopes
│   │   ├── triage/page.tsx      # Conflicts & Pending Review
│   │   ├── playground/page.tsx  # Live Semantic Recall Sandbox
│   │   ├── integrations/page.tsx# ChatGPT, Claude, Gemini, Cursor & MCP
│   │   ├── api-keys/page.tsx    # Masked API Keys & Scopes
│   │   ├── webhooks/page.tsx    # Webhook Endpoints & Delivery Logs
│   │   ├── activity/page.tsx    # Audit & Sync Timeline
│   │   └── settings/            # Workspace, RBAC Team, Billing
│   ├── globals.css              # Tailwind v4 + tokens.css import
│   └── layout.tsx               # Inter + JetBrains Mono + ThemeProvider + QueryProvider
├── components/
│   ├── ui/                      # shadcn/ui primitives
│   ├── shell/                   # AppShell, Sidebar, TopBar, Inspector, CommandPalette, Copilot
│   ├── memory/                  # MemoryRow, MemoryTable, MemoryDetail, MemoryDiff, CreateMemoryDialog
│   ├── charts/                  # RecallTrendChart, ProviderShareChart, LatencySparkline
│   └── shared/                  # SecretKeyField, ProviderBadge, StatusIndicator, CodeSnippetTabs
├── features/                    # Domain hooks & Zod schemas (aligned with NestJS DTOs)
│   ├── memories/                # useMemories, useCreateMemory, memory.schema.ts
│   ├── integrations/            # useIntegrations, mcpConfig.ts
│   ├── api-keys/                # useApiKeys, createKey.schema.ts
│   └── webhooks/                # useWebhooks, webhook.schema.ts
├── lib/
│   ├── api-client.ts            # Typed fetch wrapper (NestJS REST + bearer/cookie session)
│   ├── mock-data.ts             # Realistic seeded dataset for frontend-first phase
│   └── utils.ts                 # cn(), formatRelativeTime(), maskSecret()
└── stores/
    └── ui-store.ts              # Zustand: sidebarCollapsed, inspectorOpen, copilotOpen, commandOpen
```

---

## 12. Page-Specific Overrides

See `./pages/` for route-level layout rules that extend (and where stated, override) this master spec:
- [dashboard.md](./pages/dashboard.md)
- [memories.md](./pages/memories.md)
- [integrations.md](./pages/integrations.md)
- [api-keys.md](./pages/api-keys.md)
