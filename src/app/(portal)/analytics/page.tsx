import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { AnalyticsTabs } from "@/components/analytics/AnalyticsTabs";
import { OverviewScreen } from "@/components/analytics/OverviewScreen";
import { LivePending } from "@/components/shell/LivePending";
import { DEMO_MODE } from "@/lib/api";

export const metadata: Metadata = {
  title: "Learning analytics — WFP SND Admin",
};

function AnalyticsPageDemo() {
  return (
    <>
      <PageHeader
        title="Learning analytics overview"
        subtitle="Measure engagement, efficiency and comprehension proxies with denominators, filters and clear separation of learning modes."
      />
      <AnalyticsTabs active="overview" />
      <OverviewScreen />
    </>
  );
}

export default function AnalyticsPage() {
  if (!DEMO_MODE) {
    return (
      <>
        <PageHeader
          title="Learning analytics overview"
          subtitle="Measure engagement, efficiency and comprehension proxies with denominators, filters and clear separation of learning modes."
        />
        <LivePending
          title="Learning analytics overview"
          service="Analytics aggregation service"
          detail="Analytics aggregate the tablet sync events once facilitator sessions start syncing. The rollup service ships with the sync analytics epic; until then this page would show fabricated numbers, which we never do."
          ticket="WFP-47"
        />
      </>
    );
  }
  return AnalyticsPageDemo();
}
