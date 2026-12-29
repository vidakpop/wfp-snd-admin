import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { AnalyticsTabs } from "@/components/analytics/AnalyticsTabs";
import { ParticipantDetail } from "@/components/analytics/ParticipantDetail";
import { LivePending } from "@/components/shell/LivePending";
import { DEMO_MODE } from "@/lib/api";

export const metadata: Metadata = {
  title: "Participant activity timeline — WFP SND Admin",
};

async function ParticipantActivityDetailPageDemo({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const decoded = decodeURIComponent(code);

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-muted">
        <Link href="/analytics" className="font-medium text-teal hover:underline">
          Analytics
        </Link>
        <span aria-hidden="true"> / </span>
        <Link
          href="/analytics/participants"
          className="font-medium text-teal hover:underline"
        >
          Participant activity
        </Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{decoded}</span>
      </nav>
      <PageHeader
        title="Activity timeline"
        subtitle="Trace login, active duration, question attempts, media replays and explicit skips within a participant session."
        actions={
          <span
            title="Export requires the analytics export endpoints — not yet exposed by the live API"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal"
          >
            Export events
          </span>
        }
      />
      <p className="mb-2 text-lg font-semibold tracking-tight text-foreground">
        Activity timeline • {decoded}
      </p>
      <AnalyticsTabs active="participants" />
      <ParticipantDetail code={decodeURIComponent(code)} />
    </>
  );
}

export default function ParticipantActivityDetailPage(props: Parameters<typeof ParticipantActivityDetailPageDemo>[0]) {
  if (!DEMO_MODE) {
    return (
      <>
        <PageHeader
          title="Participant activity"
          subtitle="Per-participant attempt history."
        />
        <LivePending
          title="Participant activity"
          service="Analytics aggregation service"
          detail="Per-participant activity reads the aggregated sync rollups, which ship with the sync analytics epic."
          ticket="WFP-47"
        />
      </>
    );
  }
  return ParticipantActivityDetailPageDemo(props);
}
