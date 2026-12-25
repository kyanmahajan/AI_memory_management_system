import { Pulse } from "@phosphor-icons/react/dist/ssr";
import { ComingSoonPanel } from "@/components/shared/coming-soon-panel";

export default function ActivityPage() {
  return (
    <ComingSoonPanel
      title="Workspace Activity & Audit Log"
      description="Right now, every memory tracks its own real PostgreSQL version history inside the Inspector panel. A workspace-wide audit stream will be added next."
      icon={<Pulse size={22} />}
      plannedItems={[
        "Cross-project memory mutation feed",
        "Filter by member, event type & project",
        "Session & OAuth login audit trail",
        "CSV / JSON export",
      ]}
    />
  );
}
