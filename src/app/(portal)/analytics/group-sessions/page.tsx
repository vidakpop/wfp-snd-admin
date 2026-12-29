import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { AnalyticsTabs } from "@/components/analytics/AnalyticsTabs";
import { GroupSessionsScreen } from "@/components/analytics/GroupSessionsScreen";

export const metadata: Metadata = {
  title: "Facilitator group-session analytics — WFP SND Admin",
};

export default function GroupSessionsPage() {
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
