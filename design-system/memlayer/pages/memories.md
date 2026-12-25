# Page Override: Memory Explorer (`/memories`)

Extends [MASTER.md](../MASTER.md). Inspired primarily by **Linear's grouped list + right Inspector panel** and **Notion's structured database views**.

## Layout Structure (3-Pane on `xl+`)
1. **Left App Sidebar** (`240px` / `52px` rail)
2. **Main Explorer Pane (`flex-1 min-w-0`):**
   - **Toolbar (`44px`):** Search input (`Filter memories...` with `/`), facet chips (`+ Filter`: Source, Scope, Type, Confidence, Status), View Switcher (`List` | `Table` | `Board`), Display Options (`View`), and Inspector Toggle button.
   - **Grouped List View (default):** Collapsible status/type groups (`Pinned & Verified`, `Active Context`, `Needs Review`, `Archived`), count badge on each header, `+` quick-add trigger per group.
   - **Memory Row anatomy (`36–40px`):** Checkbox (on hover/select) · Confidence/Status ring icon · Mono ID (`MEM-1042`) · Single-line truncated title · Tags (`Architecture`, `Preferences`) · Provider dot chip · Scope pill (`workspace` / `personal`) · Relative timestamp.
   - **Bulk Action Bar:** Floats cleanly above bottom edge when rows are selected (`Pin`, `Change Scope`, `Verify`, `Export JSON`, `Delete`).
3. **Right Contextual Inspector (`340px` docked on `xl+`, `Sheet` on smaller screens):**
   - Header: `MEM-1042` mono ID + copy permalink + close/pin actions.
   - Editable Title + Memory Body (`68ch` measure inside inspector, Markdown-aware).
   - **Properties grid** (Linear-style two-column key/value): `Status`, `Source Assistant`, `Scope`, `Project`, `Confidence` (`94%`), `Token Size` (`184 tok`), `Expires`, `Updated`.
   - Collapsible **Linked Memories / Entities** list with clickable relation pills.
   - Collapsible **Version & Sync History** timeline showing which assistant wrote/updated the memory (with subtle diff indicator).
   - Compact **Recall Frequency** sparkline (last 14d).
