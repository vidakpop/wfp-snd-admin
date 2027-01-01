"use client";

/**
 * Alerts & exceptions. LIVE queue (GET /admin/alerts[?status=]).
 *
 * Field mapping demo ↔ live (demo Alert → AlertOut):
 *   id                  → alert_code
 *   severity red|amber  → severity critical|warning (labels follow the live
 *                          vocabulary: Critical / Warning)
 *   type                → alert_type
 *   title               → title
 *   entity/affected     → affected_kind + affected_ref (device refs link to
 *                          the device page)
 *   recommendedAction   → recommended_action
 *   status              → status (open|acknowledged|resolved, same states)
 *   owner               → owner
 *   occurrences         → occurrences
 *   earliest/latest     → first_/latest_occurred_at_utc
 *   history / supportTicket → NOT in the live API, placeholders on the
 *                          detail page; the list omits the demo bulk-action
 *                          bar (no alert write endpoints yet).
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  FilterBar,
  FilterSelect,
  StatCard,
  ConfirmDialog,
} from "@/components/ui";
import { StatusBadge } from "@/components/alerts/badges";
import { AlertsTable } from "@/components/alerts/AlertsTable";
import {
  ALERT_THRESHOLD_NOTES,
  getAlerts,
  summarizeAlerts,
} from "@/lib/demo/alerts";
import {
  acknowledgeAlert,
  getAlerts as getLiveAlerts,
  resolveAlert,
  type AlertOut,
} from "@/lib/api";
import { useAdminMutation } from "@/components/data/use-admin-mutation";
import { LiveSection } from "@/components/data/live-section";
import { useLiveResource } from "@/components/data/use-live-resource";
import { formatUtcDate, formatUtcDateTime, orDash, titleCase } from "@/components/data/format";

const ALL_SEVERITIES = "All severities";
const ALL_STATUSES = "All statuses";
const ALL_TYPES = "All types";

export function LiveSeverityBadge({
  severity,
}: {
  severity: AlertOut["severity"];
}) {
  return severity === "critical" ? (
    <Badge tone="rose">Critical</Badge>
  ) : (
    <Badge tone="amber">Warning</Badge>
  );
}

const STATUS_VALUE: Record<string, "open" | "acknowledged" | "resolved" | undefined> = {
  Open: "open",
  Acknowledged: "acknowledged",
  Resolved: "resolved",
};

/** Open (unacknowledged) criticals first, then open warnings, then recency. */
function sortAlerts(alerts: AlertOut[]): AlertOut[] {
  return [...alerts].sort((a, b) => {
    const rank = (alert: AlertOut): number =>
      alert.status === "open"
        ? alert.severity === "critical"
          ? 0
          : 1
        : alert.status === "acknowledged"
          ? 2
          : 3;
    const diff = rank(a) - rank(b);
    if (diff !== 0) return diff;
    return b.latest_occurred_at_utc.localeCompare(a.latest_occurred_at_utc);
  });
}

export function AlertsLive() {
  const [statusLabel, setStatusLabel] = useState(ALL_STATUSES);
  const statusValue = STATUS_VALUE[statusLabel];

  const resource = useLiveResource<AlertOut[]>(() => getLiveAlerts(statusValue));

  // Status filter runs server-side (?status=), reload refetches on change.
  const handleStatus = (value: string) => {
    setStatusLabel(value);
    resource.reload();
  };

  return (
    <LiveSection
      resource={resource}
      label="alert queue"
      listHref="/alerts"
      renderLive={(alerts) => (
        <AlertsLiveContent
          alerts={alerts}
          statusLabel={statusLabel}
          onStatus={handleStatus}
          onRefresh={resource.reload}
        />
      )}
      renderDemo={() => <AlertsDemoFallback />}
    />
  );
}

/**
 * Fetch-failure fallback: the deterministic demo alert queue beneath the
 * error panel, chip stays "Demo data".
 */
function AlertsDemoFallback() {
  const alerts = getAlerts();
  const s = summarizeAlerts(alerts);
  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        <StatCard
          label="Red, critical"
          value={String(s.red)}
          denominator={String(s.total)}
          tone="rose"
          hint="Extended delay, repeated failure, consent or integrity risk"
        />
        <StatCard
          label="Amber, warning"
          value={String(s.amber)}
          denominator={String(s.total)}
          tone="amber"
          hint="Sync overdue, flagged for review"
        />
        <StatCard
          label="Open"
          value={String(s.open)}
          denominator={String(s.total)}
          tone="sky"
          hint={`${s.openOccurrences} events grouped into ${s.open} incidents`}
        />
        <StatCard
          label="Acknowledged"
          value={String(s.acknowledged)}
          denominator={String(s.total)}
          tone="teal"
          hint="Owner aware, action in progress"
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
          description="Configurable by cadence, baseline and approved minimum sample, proposed values must be agreed with field operations before enforcement."
        />
        <dl className="divide-y divide-border/70">
          {ALERT_THRESHOLD_NOTES.map((t) => (
            <div
              key={t.area}
              className="grid gap-1 px-5 py-3 md:grid-cols-[16rem_1fr] md:gap-4"
            >
              <dt className="text-xs font-semibold text-teal">
                {t.area}
              </dt>
              <dd className="text-sm leading-relaxed text-teal-dark/90">
                {t.rule}
              </dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  );
}

function AlertsLiveContent({
  alerts,
  statusLabel,
  onStatus,
  onRefresh,
}: {
  alerts: AlertOut[];
  statusLabel: string;
  onStatus: (value: string) => void;
  onRefresh: () => void;
}) {
  const [pending, setPending] = useState<AlertOut | null>(null);
  const [pendingAction, setPendingAction] = useState<"acknowledge" | "resolve">(
    "acknowledge",
  );

  const act = useAdminMutation(
    () =>
      pendingAction === "acknowledge"
        ? acknowledgeAlert(pending?.alert_code ?? "")
        : resolveAlert(pending?.alert_code ?? ""),
    {
      successMessage:
        pendingAction === "acknowledge"
          ? `${pending?.alert_code} acknowledged`
          : `${pending?.alert_code} resolved`,
      errorTitle: `${pending?.alert_code} was not ${pendingAction === "acknowledge" ? "acknowledged" : "resolved"}`,
      onDone: () => {
        setPending(null);
        onRefresh();
      },
    },
  );
  const [severity, setSeverity] = useState(ALL_SEVERITIES);
  const [type, setType] = useState(ALL_TYPES);

  const types = useMemo(
    () => [...new Set(alerts.map((a) => a.alert_type))].sort(),
    [alerts],
  );

  const rows = useMemo(
    () =>
      sortAlerts(
        alerts.filter(
          (a) =>
            (severity === ALL_SEVERITIES || a.severity === severity.toLowerCase()) &&
            (type === ALL_TYPES || a.alert_type === type),
        ),
      ),
    [alerts, severity, type],
  );

  const open = alerts.filter((a) => a.status === "open");
  const critical = open.filter((a) => a.severity === "critical").length;

  return (
    <>
      <p className="mb-4 text-sm text-muted-foreground">
        {open.length === 0 ? "Nothing open." : `${open.length} open.`}{" "}
        {critical > 0 ? (
          <span className="font-medium text-destructive">{critical} critical.</span>
        ) : null}
      </p>

      <FilterBar>
        <FilterSelect
          label="Status"
          options={[ALL_STATUSES, "Open", "Acknowledged", "Resolved"]}
          value={statusLabel}
          onChange={onStatus}
        />
        <FilterSelect
          label="Severity"
          options={[ALL_SEVERITIES, "Critical", "Warning"]}
          value={severity}
          onChange={setSeverity}
        />
        <FilterSelect
          label="Type"
          options={[ALL_TYPES, ...types]}
          value={type}
          onChange={setType}
        />
      </FilterBar>

      <div className="mb-6">
        <Card>
          {rows.length === 0 ? (
            <EmptyState
              title="No alerts match the current filters"
              description="Adjust the status, severity or type filter."
            />
          ) : (
            <div className="max-w-full overflow-x-auto">
              <table className="w-full min-w-[600px] text-left">
                <caption className="sr-only">
                  Alert queue, filter by status.
                </caption>
                <thead className="table-head">
                  <tr>
                    <th scope="col" className="px-4 py-3">Alert</th>
                    <th scope="col" className="px-4 py-3">Severity</th>
                    <th scope="col" className="px-4 py-3">Affected</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                    <th scope="col" className="hidden px-4 py-3 xl:table-cell">Owner</th>
                    <th scope="col" className="hidden px-4 py-3 xl:table-cell">Latest</th>
                    <th scope="col" className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((alert) => (
                    <tr key={alert.alert_code} className="table-row">
                      <td className="table-cell">
                        <Link
                          href={`/alerts/${alert.alert_code}`}
                          className="text-sm font-medium text-foreground hover:text-primary hover:underline"
                        >
                          {alert.title}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {alert.alert_code} · {titleCase(alert.alert_type.replace(/_/g, " ").toLowerCase())}
                        </p>
                      </td>
                      <td className="table-cell">
                        <LiveSeverityBadge severity={alert.severity} />
                      </td>
                      <td className="table-cell">
                        {alert.affected_kind === "device" ? (
                          <Link
                            href={`/devices/${alert.affected_ref}`}
                            className="whitespace-nowrap font-mono text-xs text-teal hover:underline"
                          >
                            {alert.affected_ref}
                          </Link>
                        ) : (
                          <span className="whitespace-nowrap font-mono text-xs">{alert.affected_ref}</span>
                        )}
                      </td>
                      <td className="table-cell">
                        <StatusBadge status={alert.status} />
                        {alert.occurrences > 1 ? (
                          <span className="ml-1 text-xs text-muted">
                            ×{alert.occurrences}
                          </span>
                        ) : null}
                      </td>
                      <td className="table-cell max-xl:hidden">
                        {orDash(alert.owner)}
                      </td>
                      <td
                        className="table-cell whitespace-nowrap max-xl:hidden"
                        title={formatUtcDateTime(alert.latest_occurred_at_utc)}
                      >
                        {formatUtcDate(alert.latest_occurred_at_utc)}
                      </td>
                      <td className="table-cell text-right">
                        <span className="inline-flex items-center justify-end gap-3">
                          {alert.status === "open" ? (
                            <button
                              type="button"
                              onClick={() => {
                                act.clear();
                                setPending(alert);
                                setPendingAction("acknowledge");
                              }}
                              className="text-sm font-medium text-teal hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
                            >
                              Acknowledge
                            </button>
                          ) : null}
                          {alert.status !== "resolved" ? (
                            <button
                              type="button"
                              onClick={() => {
                                act.clear();
                                setPending(alert);
                                setPendingAction("resolve");
                              }}
                              className="text-sm font-medium text-teal hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
                            >
                              Resolve
                            </button>
                          ) : null}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={pending !== null}
        title={
          pendingAction === "acknowledge"
            ? `Acknowledge ${pending?.alert_code}?`
            : `Resolve ${pending?.alert_code}?`
        }
        description={
          pendingAction === "acknowledge"
            ? "Acknowledging marks the incident as seen and owned. It stays in the queue until resolved."
            : "Resolving closes the incident. Open the record to add a closing note."
        }
        confirmLabel={pendingAction === "acknowledge" ? "Acknowledge" : "Resolve"}
        busy={act.busy}
        onConfirm={act.run}
        onCancel={() => setPending(null)}
      />
    </>
  );
}
