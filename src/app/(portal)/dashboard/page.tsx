import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { Button as ButtonPrimitive } from "@/components/ui/button";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { DashboardLive } from "@/components/dashboard/DashboardLive";
import { DASHBOARD_DEMO } from "@/lib/demo/dashboard";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { DEMO_MODE } from "@/lib/api";

/**
 * Dashboard overview (WFP-35) — answers three questions at a glance: are
 * devices connecting, are sessions reaching participants, and are learners
 * engaging and understanding? Live API figures when NEXT_PUBLIC_API_BASE_URL
 * is configured (client-fetched per session); the deterministic demo
 * registry otherwise — every render is labelled honestly.
 */
export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard overview"
        subtitle="Monitor delivery, learning and synchronisation at a glance. Every metric has data coverage and a defined denominator."
        actions={
          /* Styled to match the shared secondary Button (ui.tsx), rendered
           * asChild so the whole action is one link. */
          <>
            <ButtonPrimitive
              asChild
              variant="outline"
              className="bg-card px-4 hover:border-primary/50 hover:bg-secondary/60"
            >
              <Link
                href="/reports"
                title="Report exports are generated in Reports & exports"
              >
                Export report
              </Link>
            </ButtonPrimitive>
          </>
        }
      />
      {DEMO_MODE ? (
        <>
          <div className="mb-3 flex justify-end">
            <DataSourceChip source="demo" />
          </div>
          <DashboardView data={DASHBOARD_DEMO} />
        </>
      ) : (
        <DashboardLive />
      )}
    </>
  );
}
