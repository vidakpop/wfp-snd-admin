import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { AnalyticsTabs } from "@/components/analytics/AnalyticsTabs";
import { OverviewScreen } from "@/components/analytics/OverviewScreen";

export const metadata: Metadata = {
  title: "Learning analytics — WFP SND Admin",
};

export default function AnalyticsPage() {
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
