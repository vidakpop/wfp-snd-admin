import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { AnalyticsTabs } from "@/components/analytics/AnalyticsTabs";
import { ParticipantsIndex } from "@/components/analytics/ParticipantsIndex";
import { LivePending } from "@/components/shell/LivePending";
import { DEMO_MODE } from "@/lib/api";

export const metadata: Metadata = {
  title: "Participant activity — WFP SND Admin",
};

function ParticipantsActivityPageDemo() {
  return (
    <>
      <PageHeader
        title="User-level activity and attempt history"
        subtitle="Trace login dates, active duration, question attempts, media replays and explicit skips per pseudonymous participant code."
      />
      <AnalyticsTabs active="participants" />
      <ParticipantsIndex />
    </>
  );
}

export default function ParticipantsActivityPage() {
  if (!DEMO_MODE) {
    return (
      <>
        <PageHeader
          title="User-level activity and attempt history"
          subtitle="Trace login dates, active duration, question attempts, media replays and explicit skips per pseudonymous participant code."
        />
        <LivePending
          title="User-level activity"
          service="Analytics aggregation service"
          detail="Per-participant activity reads the aggregated sync rollups, which ship with the sync analytics epic."
          ticket="WFP-47"
        />
      </>
    );
  }
  return ParticipantsActivityPageDemo();
}
