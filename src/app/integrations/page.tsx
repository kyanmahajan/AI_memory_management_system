import { PlugsConnected } from "@phosphor-icons/react/dist/ssr";
import { ComingSoonPanel } from "@/components/shared/coming-soon-panel";

export default function IntegrationsPage() {
  return (
    <ComingSoonPanel
      title="AI Assistants & MCP Server"
      description="MCP server integration and cross-assistant sync (ChatGPT, Claude, Gemini, Cursor) are intentionally deferred while we finalize manual memories, chunks, and authentication."
      icon={<PlugsConnected size={22} />}
      plannedItems={[
        "Streamable HTTP / SSE MCP Server",
        "Cursor & Claude Desktop one-click config",
        "ChatGPT OAuth 2.1 Actions bridge",
        "Gemini CLI & Custom Agent scopes",
      ]}
    />
  );
}
