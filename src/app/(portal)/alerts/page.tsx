/**
 * Alerts & exceptions (admin brief §13) — alert list.
 * Server component: stats and thresholds render on the server; filtering
 * and bulk owner/acknowledge/resolve actions run client-side over the
 * deterministic demo fixtures.
 */
import { Card, CardHeader, FreshnessNote, PageHeader, StatCard } from "@/components/ui";
import { AlertsTable } from "@/components/alerts/AlertsTable";
import {
  ALERTS_AS_OF_LABEL,
  ALERT_THRESHOLD_NOTES,
  getAlerts,
  summarizeAlerts,
} from "@/lib/demo/alerts";

export default function AlertsPage() {
  const alerts = getAlerts();
  const s = summarizeAlerts(alerts);

  return (
    <>
      <PageHeader
        title="Alerts & exceptions"
        subtitle="Prioritise device, sync, content, learning, IVR and data-quality issues. Assign owners and record resolution."
      />
      <div className="mb-4">
        <FreshnessNote asOf={ALERTS_AS_OF_LABEL} />
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        <StatCard
          label="Red — critical"
          value={String(s.red)}
          denominator={String(s.total)}
          tone="rose"
          hint="Extended delay, repeated failure, consent or integrity risk"
        />
        <StatCard
          label="Amber — warning"
          value={String(s.amber)}
          denominator={String(s.total)}
          tone="amber"
          hint="Cadence + grace breached; review flagged"
        />
        <StatCard
          label="Open"
          value={String(s.open)}
          denominator={String(s.total)}
          tone="sky"
          hint={`${s.openOccurrences} raw occurrences grouped into ${s.open} incidents`}
        />
        <StatCard
          label="Acknowledged"
          value={String(s.acknowledged)}
          denominator={String(s.total)}
          tone="teal"
          hint="Owner aware — action in progress"
        />
        <StatCard
          label="Resolved"
          value={String(s.resolved)}
          denominator={String(s.total)}
          tone="teal"
          hint="Closed with recorded outcome and evidence"
        />
      </div>

      <div className="mb-6">
        <AlertsTable alerts={alerts} />
      </div>

      <Card>
        <CardHeader
          title="Proposed thresholds"
          description="Configurable by cadence, baseline and approved minimum sample — proposed values must be agreed with field operations before enforcement."
        />
        <dl className="divide-y divide-border/70">
          {ALERT_THRESHOLD_NOTES.map((t) => (
            <div
              key={t.area}
              className="grid gap-1 px-5 py-3 md:grid-cols-[16rem_1fr] md:gap-4"
            >
              <dt className="text-xs font-semibold uppercase tracking-wide text-teal">
                {t.area}
              </dt>
              <dd className="text-sm leading-relaxed text-teal-dark/90">
                {t.rule}
              </dd>
            </div>
          ))}
        </dl>
        <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
          Optional approved digest goes to staff only · alerts are internal —
          no portal accounts for WFP.
        </p>
      </Card>
    </>
  );
}
