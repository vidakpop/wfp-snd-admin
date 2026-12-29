import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { DASHBOARD_DEMO } from "@/lib/demo/dashboard";

/**
 * Dashboard overview (WFP-35) — answers three questions at a glance: are
 * devices connecting, are sessions reaching participants, and are learners
 * engaging and understanding? All figures are demo fixtures until the
 * FastAPI backend is connected (see src/lib/api.ts).
 */
export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard overview"
        subtitle="Monitor delivery, learning and synchronisation at a glance. Every metric has data coverage and a defined denominator."
        actions={
          <Link
            href="/reports"
            title="Report exports are generated in Reports & exports"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
          >
            Export report
          </Link>
        }
      />
      <DashboardView data={DASHBOARD_DEMO} />
    </>
  );
}
