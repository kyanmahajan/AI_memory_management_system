# Page Override: AI Assistants & MCP Integrations (`/integrations`)

Extends [MASTER.md](../MASTER.md).

## Layout Structure
- **Header Row:** Title (`Integrations`), description (`Connect ChatGPT, Claude, Gemini, Cursor, and custom MCP clients to your shared memory graph.`), and `+ Add Custom MCP` CTA.
- **Status Summary Strip:** Lightweight inline metrics (`4 Connected` · `12,480 recalls today` · `0 sync errors`) — crisp borders, not heavy cards.
- **Provider Grid (`grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4`):**
  - Each card represents a client: **ChatGPT**, **Claude Desktop & Web**, **Gemini**, **Cursor IDE**, **Raycast**, **Custom MCP Server**.
  - Card anatomy: Monochrome/dot provider icon mark + title + `StatusIndicator` (`Connected` / `Not configured` / `Reconnect required`) · 1-line capability summary · Permission scope chips (`read`, `write`, `delete`) · Last synced timestamp · Footer actions (`Configure` / `Test Sync` / `Connect`).
- **Configuration Drawer / Modal (`Sheet` on right):**
  - **Step 1:** Choose OAuth vs API Key vs MCP SSE/Streamable HTTP endpoint.
  - **Step 2:** Scope selector (`All Projects` or specific collections + read/write toggles).
  - **Step 3:** Copy-paste `CodeSnippetTabs` (`mcp.json`, CLI command, OAuth redirect URL, System Prompt snippet).
  - **Step 4:** Live `Send Test Ping` button verifying handshake status.
