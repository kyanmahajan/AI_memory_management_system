import { Key } from "@phosphor-icons/react/dist/ssr";
import { ComingSoonPanel } from "@/components/shared/coming-soon-panel";

export default function ApiKeysPage() {
  return (
    <ComingSoonPanel
      title="API Keys & Service Tokens"
      description="Scoped bearer API keys for external clients, CLI tools, and MCP servers will be implemented alongside the MCP server phase."
      icon={<Key size={22} />}
      plannedItems={[
        "SHA-256 hashed scoped API keys",
        "Read-only vs Read/Write project scopes",
        "One-time reveal on creation & rotation",
        "Last-used audit timestamps",
      ]}
    />
  );
}
