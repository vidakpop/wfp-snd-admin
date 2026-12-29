/**
 * Alerts & exceptions (admin brief §13) — alert list.
 * Live queue (authed client fetch) when an API base is configured;
 * deterministic demo fixtures otherwise — labelled by the data-source chip.
 */
import { Card, CardHeader, FreshnessNote, PageHeader, StatCard } from "@/components/ui";
import { DEMO_MODE } from "@/lib/api";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { AlertsLive } from "@/components/alerts/AlertsLive";
import { AlertsTable } from "@/components/alerts/AlertsTable";
import {
  ALERTS_AS_OF_LABEL,
  ALERT_THRESHOLD_NOTES,
  getAlerts,
  summarizeAlerts,
} from "@/lib/demo/alerts";

export default function AlertsPage() {
  return (
    <>
      <PageHeader
        title="Alerts & exceptions"
        subtitle="Prioritise device, sync, content, learning, IVR and data-quality issues. Assign owners and record resolution."
        actions={
          <span
            title="Severity and staleness thresholds — configurable once the alert-settings endpoints ship"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
          >
            Alert settings
          </span>
        }
      />
      {DEMO_MODE ? <AlertsDemoBody /> : <AlertsLive />}
    </>
  );
}

/** Demo registry content — served when no API base is configured. */
function AlertsDemoBody() {
  const alerts = getAlerts();
  const s = summarizeAlerts(alerts);

  return (
    <>
      <div className="mb-3 flex justify-end">
        <DataSourceChip source="demo" />
      </div>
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
