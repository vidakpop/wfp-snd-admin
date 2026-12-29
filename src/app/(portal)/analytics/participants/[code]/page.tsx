import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { AnalyticsTabs } from "@/components/analytics/AnalyticsTabs";
import { ParticipantDetail } from "@/components/analytics/ParticipantDetail";

export const metadata: Metadata = {
  title: "Participant activity timeline — WFP SND Admin",
};

export default async function ParticipantActivityDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;

  return (
    <>
      <PageHeader
        title="Activity timeline"
        subtitle="Received login, media, question, skip and module events for this participant code — pseudonymous, no name, PIN or phone."
      />
      <AnalyticsTabs active="participants" />
      <ParticipantDetail code={decodeURIComponent(code)} />
    </>
  );
}
