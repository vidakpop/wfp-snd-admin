import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { AnalyticsTabs } from "@/components/analytics/AnalyticsTabs";
import { GroupSessionsScreen } from "@/components/analytics/GroupSessionsScreen";
import { LivePending } from "@/components/shell/LivePending";
import { DEMO_MODE } from "@/lib/api";

export const metadata: Metadata = {
  title: "Facilitator group-session analytics. WFP SND Admin",
};

function GroupSessionsPageDemo() {
  return (
    <>
      <PageHeader
        title="Facilitator group-session analytics"
        subtitle="Compare planned and delivered sessions, attendance, discussion checklists and group-level game turns."
      />
      <AnalyticsTabs active="group-sessions" />
      <GroupSessionsScreen />
    </>
  );
}

export default function GroupSessionsPage() {
  if (!DEMO_MODE) {
    return (
      <>
        <PageHeader
          title="Facilitator group-session analytics"
        />
        <LivePending
          title="Learning analytics"
          detail="It needs session data from the tablets."
        />
      </>
    );
  }
  return GroupSessionsPageDemo();
}
