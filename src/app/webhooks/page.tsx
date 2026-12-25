import { WebhooksLogo } from "@phosphor-icons/react/dist/ssr";
import { ComingSoonPanel } from "@/components/shared/coming-soon-panel";

export default function WebhooksPage() {
  return (
    <ComingSoonPanel
      title="Webhooks & Delivery Logs"
      description="Outbound HMAC-SHA256 signed webhooks and delivery retry logs will be enabled in the next backend phase."
      icon={<WebhooksLogo size={22} />}
      plannedItems={[
        "Signed memory.created & memory.updated events",
        "Exponential backoff retry worker",
        "Per-endpoint signing secrets",
        "Expandable HTTP delivery logs",
      ]}
    />
  );
}
