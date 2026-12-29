"use client";

/**
 * Alert detail — LIVE view (GET /admin/alerts/{alert_code}).
 *
 * Field mapping demo ↔ live (demo Alert → AlertOut): see AlertsLive.
 * Acknowledge/resolve actions and the incident-history feed come from the
 * admin write API (POST /admin/alerts/{code}/acknowledge | /resolve,
 * GET /admin/alerts/{code}/events).
 */
import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  PageHeader,
} from "@/components/ui";
import { useAdminMutation } from "@/components/data/use-admin-mutation";
import { StatusBadge } from "@/components/alerts/badges";
import { LiveSeverityBadge } from "@/components/alerts/AlertsLive";
import {
  acknowledgeAlert,
  getAlert,
  getAlertEvents,
  resolveAlert,
  type AlertEventOut,
  type AlertOut,
} from "@/lib/api";
import { getAlertById } from "@/lib/demo/alerts";
import { DemoRecordFallback } from "@/components/data/demo-fallback";
import { LiveSection } from "@/components/data/live-section";
import { useLiveResource } from "@/components/data/use-live-resource";
import { DetailSkeleton } from "@/components/data/skeleton";
import { formatUtcDateTime, orDash } from "@/components/data/format";

export function AlertDetailLive({ alertCode }: { alertCode: string }) {
  const resource = useLiveResource<AlertOut>(() => getAlert(alertCode));
  const events = useLiveResource<AlertEventOut[]>(() =>
    getAlertEvents(alertCode),
  );

  const refresh = () => {
    resource.reload();
    events.reload();
  };

  return (
    <LiveSection
      resource={resource}
      label="alert"
      listHref="/alerts"
      notFoundCode={alertCode}
      skeleton={<DetailSkeleton />}
      renderLive={(alert) => (
        <AlertDetailLiveContent
          alert={alert}
          events={events.data ?? []}
          onRefresh={refresh}
        />
      )}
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

function AlertDetailLiveContent({
  alert,
  events,
  onRefresh,
}: {
  alert: AlertOut;
  events: AlertEventOut[];
  onRefresh: () => void;
}) {
  const [ackOpen, setAckOpen] = useState(false);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [note, setNote] = useState("");

  const ack = useAdminMutation(() => acknowledgeAlert(alert.alert_code), {
    successMessage: `${alert.alert_code} acknowledged.`,
    onDone: () => {
      setAckOpen(false);
      onRefresh();
    },
  });
  const resolve = useAdminMutation(
    () => resolveAlert(alert.alert_code, note.trim() || undefined),
    {
      successMessage: `${alert.alert_code} resolved.`,
      onDone: () => {
        setResolveOpen(false);
        setNote("");
        onRefresh();
      },
    },
  );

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

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">Timestamps shown in UTC</p>
        <div className="flex items-center gap-2">
          {alert.status === "open" ? (
            <Button variant="secondary" onClick={() => { ack.clear(); setAckOpen(true); }}>
              Acknowledge
            </Button>
          ) : null}
          {alert.status !== "resolved" ? (
            <Button variant="primary" onClick={() => { resolve.clear(); setResolveOpen(true); }}>
              Resolve
            </Button>
          ) : null}
        </div>
      </div>
      {ack.message || ack.error || resolve.message || resolve.error ? (
        <p
          role="status"
          aria-live="polite"
          className={
            ack.error || resolve.error
              ? "mb-6 rounded-lg border border-warning/50 bg-secondary/70 px-4 py-2.5 text-sm text-teal-dark"
              : "mb-6 rounded-lg border border-border bg-mint-soft px-4 py-2.5 text-sm text-teal-dark"
          }
        >
          {ack.error ?? resolve.error ?? ack.message ?? resolve.message}
        </p>
      ) : null}

      <ConfirmDialog
        open={ackOpen}
        title={`Acknowledge ${alert.alert_code}?`}
        description="Acknowledging marks the incident as seen and owned. It stays in the queue until resolved."
        confirmLabel="Acknowledge"
        busy={ack.busy}
        onConfirm={ack.run}
        onCancel={() => setAckOpen(false)}
      />
      <ConfirmDialog
        open={resolveOpen}
        title={`Resolve ${alert.alert_code}?`}
        description="Resolving closes the incident. You can add a closing note for the record."
        confirmLabel="Resolve alert"
        busy={resolve.busy}
        onConfirm={resolve.run}
        onCancel={() => setResolveOpen(false)}
      >
        <label className="mt-4 block text-xs font-medium text-muted-foreground">
          Resolution note (optional)
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            maxLength={2000}
            placeholder="What fixed the incident…"
            className="mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary"
          />
        </label>
      </ConfirmDialog>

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
              description="Who acted on this incident, and when."
            />
            <div className="px-5 py-4">
              {events.length === 0 ? (
                <p className="text-sm text-muted">
                  No actions recorded yet — this incident has not been
                  acknowledged or resolved.
                </p>
              ) : (
                <ol className="space-y-3">
                  {events.map((e) => (
                    <li
                      key={e.id}
                      className="flex flex-wrap items-baseline gap-x-2 gap-y-1 border-l-2 border-teal/40 pl-3"
                    >
                      <Badge tone={e.action === "resolved" ? "teal" : "sky"}>
                        {e.action === "resolved" ? "Resolved" : "Acknowledged"}
                      </Badge>
                      <span className="text-sm text-teal-dark">{e.actor_email}</span>
                      <span className="text-xs text-muted">
                        {formatUtcDateTime(e.created_at_utc)}
                      </span>
                      {e.note ? (
                        <p className="w-full text-sm leading-relaxed text-muted">
                          “{e.note}”
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ol>
              )}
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
                Support tickets are tracked in the support desk,
                separate from alerts.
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
