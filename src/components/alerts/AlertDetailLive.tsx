"use client";

/**
 * Alert detail — LIVE view (GET /admin/alerts/{alert_code}).
 *
 * Field mapping demo ↔ live (demo Alert → AlertOut): see AlertsLive.
 * Resolution history, the support-ticket block and the acknowledge/resolve
 * actions have no live endpoints yet — honest placeholders replace the
 * demo panels instead of fabricating rows.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import { Badge, Card, CardHeader, PageHeader } from "@/components/ui";
import { StatusBadge } from "@/components/alerts/badges";
import { LiveSeverityBadge } from "@/components/alerts/AlertsLive";
import { getAlert, type AlertOut } from "@/lib/api";
import { getAlertById } from "@/lib/demo/alerts";
import { DemoRecordFallback } from "@/components/data/demo-fallback";
import { LiveSection } from "@/components/data/live-section";
import { useLiveResource } from "@/components/data/use-live-resource";
import { DetailSkeleton } from "@/components/data/skeleton";
import { formatUtcDateTime, orDash } from "@/components/data/format";

export function AlertDetailLive({ alertCode }: { alertCode: string }) {
  const resource = useLiveResource<AlertOut>(() => getAlert(alertCode));

  return (
    <LiveSection
      resource={resource}
      label="alert"
      listHref="/alerts"
      notFoundCode={alertCode}
      skeleton={<DetailSkeleton />}
      renderLive={(alert) => <AlertDetailLiveContent alert={alert} />}
      renderDemo={() => <AlertDemoRecord code={alertCode} />}
    />
  );
}

/** Fetch-failure fallback: the demo registry record for this alert code. */
function AlertDemoRecord({ code }: { code: string }) {
  const alert = getAlertById(code);
  if (!alert) return null;
  return (
    <DemoRecordFallback
      code={code}
      title="alert"
      rows={[
        { label: "Alert", value: alert.title },
        { label: "Severity", value: alert.severity },
        { label: "Status", value: alert.status },
        { label: "Owner", value: alert.owner },
        { label: "Affected entity", value: `${alert.entity} (${alert.affectedEntities.map((e) => e.code).join(", ")})` },
        { label: "Earliest occurrence", value: alert.earliestOccurrence },
      ]}
    />
  );
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-2.5">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted">
        {label}
      </dt>
      <dd className="text-right text-sm text-teal-dark">{value}</dd>
    </div>
  );
}

function AlertDetailLiveContent({ alert }: { alert: AlertOut }) {
  const detailRows: { label: string; value: ReactNode }[] = [
    { label: "Alert code", value: <span className="font-mono text-xs">{alert.alert_code}</span> },
    { label: "Type", value: alert.alert_type },
    { label: "Severity", value: <LiveSeverityBadge severity={alert.severity} /> },
    { label: "Status", value: <StatusBadge status={alert.status} /> },
    { label: "Owner", value: orDash(alert.owner) },
    {
      label: "Affected",
      value: (
        <span className="font-mono text-xs">
          {alert.affected_kind.replace(/_/g, " ")} · {alert.affected_ref}
        </span>
      ),
    },
    { label: "Earliest occurrence", value: formatUtcDateTime(alert.first_occurred_at_utc) },
    { label: "Latest occurrence", value: formatUtcDateTime(alert.latest_occurred_at_utc) },
    { label: "Occurrences", value: `${alert.occurrences} (grouped)` },
    { label: "Resolution note", value: orDash(alert.resolution_note) },
  ];

  return (
    <>
      <nav
        aria-label="Breadcrumb"
        className="mb-3 flex items-center gap-2 text-xs text-muted"
      >
        <Link href="/alerts" className="font-medium text-teal hover:underline">
          Alerts
        </Link>
        <span aria-hidden>/</span>
        <span className="font-mono">{alert.alert_code}</span>
      </nav>

      <PageHeader
        title={alert.title}
        subtitle={`${alert.alert_type} · affected ${alert.affected_kind.replace(/_/g, " ")} ${alert.affected_ref}`}
        actions={
          <span className="flex items-center gap-2">
            <LiveSeverityBadge severity={alert.severity} />
            <StatusBadge status={alert.status} />
          </span>
        }
      />

      <p className="mb-6 text-xs text-muted-foreground">
        Live API · all timestamps UTC · the alert API is read-only in this
        portal build
      </p>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Recommended action" />
            <div className="px-5 py-4">
              <p className="rounded-lg border border-border bg-mint-soft px-4 py-3 text-sm leading-relaxed text-teal-dark">
                {alert.recommended_action ?? "—"}
              </p>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Affected entity"
              description="Codes only — participants by code, phones masked; IVR consent tracked separately from registration."
            />
            <div className="max-w-full overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left">
                <caption className="sr-only">
                  Entity affected by {alert.alert_code}
                </caption>
                <thead className="table-head">
                  <tr>
                    <th scope="col" className="px-5 py-3">Entity</th>
                    <th scope="col" className="px-5 py-3">Kind</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="table-row">
                    <td className="table-cell font-mono text-xs font-semibold">
                      {alert.affected_kind === "device" ? (
                        <Link
                          href={`/devices/${alert.affected_ref}`}
                          className="text-teal hover:underline"
                        >
                          {alert.affected_ref}
                        </Link>
                      ) : (
                        alert.affected_ref
                      )}
                    </td>
                    <td className="table-cell whitespace-nowrap text-muted">
                      {alert.affected_kind.replace(/_/g, " ")}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Resolution history"
              description="Ownership, acknowledgement and resolution audit trail."
            />
            <div className="px-5 py-4">
              <p className="text-sm text-muted">
                <Badge tone="gray">Not yet in the live API</Badge>{" "}
                Incident history requires the alert lifecycle endpoints.
                Current server-recorded state: status{" "}
                <span className="font-medium">{alert.status}</span>
                {alert.owner ? `, owner ${alert.owner}` : ", no owner assigned"}
                {alert.resolution_note ? `, resolution note “${alert.resolution_note}”` : ""}.
              </p>
            </div>
            <div className="border-t border-border/70 px-5 py-4">
              <p className="text-sm text-muted">
                <Badge tone="gray">Read-only</Badge> Acknowledge and resolve
                actions require the alert write endpoints — deliberately not
                wired in the portal yet.
              </p>
            </div>
          </Card>
        </div>

        {/* Aside */}
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Incident details"
              description="Severity, ownership and occurrence window."
            />
            <dl className="divide-y divide-border/70">
              {detailRows.map((row) => (
                <DetailRow key={row.label} label={row.label} value={row.value} />
              ))}
            </dl>
          </Card>

          <Card>
            <CardHeader
              title="Support ticket"
              description="Escalate when field actions cannot resolve the incident."
            />
            <div className="space-y-3 px-5 py-4">
              <p className="text-sm text-muted">
                No support-ticket linkage exists in the live API yet — tickets
                are tracked by the support service.
              </p>
              <p>
                <Link
                  href="/support"
                  className="inline-flex items-center gap-1 text-sm font-medium text-teal hover:underline"
                >
                  Create support ticket <span aria-hidden>→</span>
                </Link>
              </p>
              <p className="text-xs text-muted">
                Support contacts are internal — staff only. Participant codes
                and masked phone numbers stay as shown; no names in tickets.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
