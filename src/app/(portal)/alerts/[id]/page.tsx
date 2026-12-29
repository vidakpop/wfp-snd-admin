/**
 * Alert detail (admin brief §13) — underlying reason, affected entities,
 * recommended action, resolution history, acknowledge/resolve actions and
 * a link to create a support ticket (/support). Server component; only the
 * acknowledge/resolve block is interactive.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Card, CardHeader, FreshnessNote, PageHeader } from "@/components/ui";
import { DEMO_MODE } from "@/lib/api";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { AlertDetailLive } from "@/components/alerts/AlertDetailLive";
import { AlertActions } from "@/components/alerts/AlertActions";
import { AlertHistory } from "@/components/alerts/AlertHistory";
import { SeverityBadge, StatusBadge } from "@/components/alerts/badges";
import {
  ALERTS_AS_OF_LABEL,
  entityKindLabel,
  formatAlertDateTime,
  getAlertById,
  getAlerts,
  type Alert,
} from "@/lib/demo/alerts";

/** Demo codes are prerendered only in demo mode (live mode fetches by code). */
export function generateStaticParams(): Array<{ id: string }> {
  if (!DEMO_MODE) return [];
  return getAlerts().map((a) => ({ id: a.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!DEMO_MODE) return { title: `${id} — Alerts · WFP SND` };
  const alert = getAlertById(id);
  return {
    title: alert ? `${alert.id} — Alerts · WFP SND` : "Alert not found · WFP SND",
  };
}

function detailRows(alert: Alert): { label: string; value: ReactNode }[] {
  return [
    {
      label: "Alert ID",
      value: <span className="font-mono text-xs">{alert.id}</span>,
    },
    { label: "Type", value: alert.type },
    { label: "Severity", value: <SeverityBadge severity={alert.severity} /> },
    { label: "Status", value: <StatusBadge status={alert.status} /> },
    { label: "Owner", value: alert.owner },
    { label: "Community", value: alert.community },
    ...(alert.group ? [{ label: "Group", value: alert.group }] : []),
    ...(alert.audience
      ? [{ label: "Audience", value: alert.audience }]
      : []),
    ...(alert.module ? [{ label: "Module", value: alert.module }] : []),
    {
      label: "Earliest occurrence",
      value: formatAlertDateTime(alert.earliestOccurrence),
    },
    {
      label: "Latest occurrence",
      value: formatAlertDateTime(alert.latestOccurrence),
    },
    {
      label: "Occurrences",
      value: `${alert.occurrences} (grouped)`,
    },
    ...(alert.minSample
      ? [
          { label: "Sample observed", value: alert.minSample.observed },
          { label: "Approved minimum", value: alert.minSample.approvedMinimum },
          { label: "Sample rule", value: alert.minSample.note },
        ]
      : []),
    ...(alert.diagnostics?.map((d) => ({
      label: d.label,
      value: (
        <span>
          {d.value}
          {d.hint ? (
            <span className="block text-xs text-muted">{d.hint}</span>
          ) : null}
        </span>
      ),
    })) ?? []),
  ];
}

export default async function AlertDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // Live mode: fetch by the real alert code client-side (authed).
  if (!DEMO_MODE) {
    return <AlertDetailLive alertCode={id} />;
  }

  const alert = getAlertById(id);
  if (!alert) notFound();

  const details = detailRows(alert);
  const contextLine = [
    alert.community,
    alert.group,
    alert.audience ? `audience ${alert.audience}` : null,
    alert.module,
  ]
    .filter((part): part is string => part !== null && part !== undefined)
    .join(" · ");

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
        <span className="font-mono">{alert.id}</span>
      </nav>

      <PageHeader
        title={`${alert.title} · ${alert.entity}`}
        subtitle={contextLine}
        actions={
          <span className="flex items-center gap-2">
            <SeverityBadge severity={alert.severity} />
            <StatusBadge status={alert.status} />
          </span>
        }
      />
      <div className="mb-3 flex justify-end">
        <DataSourceChip source="demo" />
      </div>
      <div className="mb-6">
        <FreshnessNote asOf={ALERTS_AS_OF_LABEL} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Recommended action" />
            <div className="px-5 py-4">
              <p className="rounded-lg border border-border bg-mint-soft px-4 py-3 text-sm leading-relaxed text-teal-dark">
                {alert.recommendedAction}
              </p>
              {alert.suggestedFollowUp ? (
                <p className="mt-3 text-sm text-muted">
                  <span className="font-medium text-teal-dark">
                    Suggested follow-up:
                  </span>{" "}
                  {alert.suggestedFollowUp}
                </p>
              ) : null}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Underlying reason"
              description="What the monitor observed — and what it is not."
            />
            <div className="space-y-2 px-5 py-4">
              <p className="text-sm leading-relaxed text-teal-dark">
                {alert.cause}
              </p>
              {alert.reviewNote ? (
                <p className="text-sm italic text-muted">{alert.reviewNote}</p>
              ) : null}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Affected entities"
              description="Codes only — participants by code, phones masked; IVR consent tracked separately from registration."
            />
            <div className="max-w-full overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left">
                <caption className="sr-only">
                  Entities affected by {alert.id}
                </caption>
                <thead className="table-head">
                  <tr>
                    <th scope="col" className="px-5 py-3">
                      Entity
                    </th>
                    <th scope="col" className="px-5 py-3">
                      Kind
                    </th>
                    <th scope="col" className="px-5 py-3">
                      Notes
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {alert.affectedEntities.map((e) => (
                    <tr key={e.code + e.kind} className="table-row">
                      <td className="table-cell font-mono text-xs font-semibold">
                        {e.code}
                      </td>
                      <td className="table-cell whitespace-nowrap text-muted">
                        {entityKindLabel(e.kind)}
                      </td>
                      <td className="table-cell text-sm text-teal-dark/90">
                        {e.label}
                      </td>
                    </tr>
                  ))}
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
              <AlertHistory entries={alert.history} />
            </div>
            <div className="border-t border-border/70 px-5 py-4">
              <AlertActions alertId={alert.id} initialStatus={alert.status} />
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
              {details.map((d) => (
                <div
                  key={d.label}
                  className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-2.5"
                >
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                    {d.label}
                  </dt>
                  <dd className="text-right text-sm text-teal-dark">
                    {d.value}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card>
            <CardHeader
              title="Support ticket"
              description="Escalate when field actions cannot resolve the incident."
            />
            <div className="space-y-3 px-5 py-4">
              {alert.supportTicket ? (
                <div className="rounded-lg border border-border bg-mint-soft px-3 py-2">
                  <p className="font-mono text-xs font-semibold text-teal">
                    {alert.supportTicket.id}
                  </p>
                  <p className="mt-0.5 text-sm text-teal-dark">
                    {alert.supportTicket.subject}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    Status: open with the support queue
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted">
                  No support ticket linked to this alert yet.
                </p>
              )}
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
