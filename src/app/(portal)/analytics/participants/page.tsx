import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { AnalyticsTabs } from "@/components/analytics/AnalyticsTabs";
import { ParticipantsIndex } from "@/components/analytics/ParticipantsIndex";

export const metadata: Metadata = {
  title: "Participant activity — WFP SND Admin",
};

export default function ParticipantsActivityPage() {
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
