"use client";

/**
 * Alert queue table — filters (severity / status / type), grouped-incident
 * columns and bulk owner assignment / acknowledgement / resolution.
 * Demo data is read-only: bulk changes apply in this browser session only.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Button, Card, CardHeader, EmptyState, FilterBar, FilterSelect } from "@/components/ui";
import { SeverityBadge, StatusBadge } from "./badges";
import {
  ALERT_OWNERS,
  ALERT_TYPES,
  formatAlertDate,
  sortAlertsForQueue,
  type Alert,
  type AlertOwner,
  type AlertSeverity,
  type AlertStatus,
} from "@/lib/demo/alerts";

const SEVERITY_OPTIONS = ["All severities", "Red", "Amber"];
const STATUS_OPTIONS = ["All statuses", "Open", "Acknowledged", "Resolved"];
const TYPE_OPTIONS = ["All types", ...ALERT_TYPES];

const severityMatch: Record<string, AlertSeverity | undefined> = {
  Red: "red",
  Amber: "amber",
};
const statusMatch: Record<string, AlertStatus | undefined> = {
  Open: "open",
  Acknowledged: "acknowledged",
  Resolved: "resolved",
};

interface AlertOverride {
  status?: AlertStatus;
  owner?: AlertOwner;
}

export function AlertsTable({ alerts }: { alerts: Alert[] }) {
  const [severity, setSeverity] = useState("All severities");
  const [status, setStatus] = useState("All statuses");
  const [type, setType] = useState("All types");
  const [ownerChoice, setOwnerChoice] = useState<string>(ALERT_OWNERS[0]);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [overrides, setOverrides] = useState<Record<string, AlertOverride>>({});

  const rows = useMemo(() => {
    const merged = alerts.map((a) => {
      const o = overrides[a.id];
      return o
        ? { ...a, status: o.status ?? a.status, owner: o.owner ?? a.owner }
        : a;
    });
    const sev = severityMatch[severity];
    const st = statusMatch[status];
    const ty = type === "All types" ? null : type;
    return sortAlertsForQueue(
      merged.filter(
        (a) =>
          (sev === undefined || a.severity === sev) &&
          (st === undefined || a.status === st) &&
          (ty === null || a.type === ty),
      ),
    );
  }, [alerts, overrides, severity, status, type]);

  const selectedAlerts = useMemo(() => {
    const out: Alert[] = [];
    for (const id of selected) {
      const base = alerts.find((a) => a.id === id);
      if (!base) continue;
      const o = overrides[id];
      out.push(
        o
          ? { ...base, status: o.status ?? base.status, owner: o.owner ?? base.owner }
          : base,
      );
    }
    return out;
  }, [alerts, overrides, selected]);

  const visibleIds = rows.map((r) => r.id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAllVisible = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) visibleIds.forEach((id) => next.delete(id));
      else visibleIds.forEach((id) => next.add(id));
      return next;
    });

  const applyToSelected = (
    patch: (a: Alert) => AlertOverride | null,
  ) => {
    setOverrides((prev) => {
      const next = { ...prev };
      for (const a of selectedAlerts) {
        const p = patch(a);
        if (!p) continue;
        next[a.id] = { ...next[a.id], ...p };
      }
      return next;
    });
  };

  const assignSelected = () =>
    applyToSelected(() => ({ owner: ownerChoice as AlertOwner }));
  const acknowledgeSelected = () =>
    applyToSelected((a) =>
      a.status === "open" ? { status: "acknowledged" } : null,
    );
  const resolveSelected = () =>
    applyToSelected((a) => (a.status !== "resolved" ? { status: "resolved" } : null));

  const clearFilters = () => {
    setSeverity("All severities");
    setStatus("All statuses");
    setType("All types");
  };

  const canAcknowledge = selectedAlerts.some((a) => a.status === "open");
  const canResolve = selectedAlerts.some((a) => a.status !== "resolved");

  return (
    <>
      <FilterBar>
        <FilterSelect
          label="Severity"
          options={SEVERITY_OPTIONS}
          value={severity}
          onChange={setSeverity}
        />
        <FilterSelect
          label="Status"
          options={STATUS_OPTIONS}
          value={status}
          onChange={setStatus}
        />
        <FilterSelect
          label="Type"
          options={TYPE_OPTIONS}
          value={type}
          onChange={setType}
        />
        <p className="ml-auto text-xs text-muted" aria-live="polite">
          {rows.length} / {alerts.length} incidents · amber after cadence +
          grace · red after extended delay
        </p>
      </FilterBar>

      <Card>
        <CardHeader
          title="Alert queue"
          description="Identical repeated alerts are grouped into one incident — earliest and latest occurrence shown with the raw event count."
        />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border/70 px-5 py-3">
          <p className="text-xs font-medium text-muted" aria-live="polite">
            <span className="font-semibold text-teal-dark">{selected.size}</span>{" "}
            selected
          </p>
          <FilterSelect
            label="Assign owner"
            options={[...ALERT_OWNERS]}
            value={ownerChoice}
            onChange={setOwnerChoice}
          />
          <Button
            variant="secondary"
            onClick={assignSelected}
            disabled={selected.size === 0}
          >
            Assign selected
          </Button>
          <Button
            variant="secondary"
            onClick={acknowledgeSelected}
            disabled={!canAcknowledge}
          >
            Acknowledge selected
          </Button>
          <Button
            variant="primary"
            onClick={resolveSelected}
            disabled={!canResolve}
          >
            Resolve selected
          </Button>
          {selected.size > 0 ? (
            <Button variant="ghost" onClick={() => setSelected(new Set())}>
              Clear
            </Button>
          ) : null}
          <p className="ml-auto text-[11px] text-muted">
            Demo: changes apply in this browser session only
          </p>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            title="No alerts match the current filters"
            description="Adjust severity, status or type filters — or clear them to see the full queue."
            action={
              <Button variant="ghost" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1180px] border-collapse text-left">
              <caption className="sr-only">
                Alerts and exceptions — grouped incidents with severity, type,
                affected entity, occurrences, owner, status and recommended
                action
              </caption>
              <thead className="table-head">
                <tr>
                  <th scope="col" className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-teal"
                      checked={allVisibleSelected}
                      onChange={toggleAllVisible}
                      ref={(el) => {
                        if (el) {
                          el.indeterminate =
                            selected.size > 0 && !allVisibleSelected;
                        }
                      }}
                      aria-label="Select all visible alerts"
                    />
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3">
                    Severity
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3">
                    Type
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3">
                    Affected
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3">
                    Earliest
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3">
                    Latest
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right">
                    Occurrences
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3">
                    Owner
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3">
                    Status
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3">
                    Recommended action
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3">
                    <span className="sr-only">Open alert</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id} className="table-row">
                    <td className="table-cell">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-teal"
                        checked={selected.has(a.id)}
                        onChange={() => toggle(a.id)}
                        aria-label={`Select alert ${a.id} — ${a.type}`}
                      />
                    </td>
                    <td className="table-cell">
                      <SeverityBadge severity={a.severity} />
                    </td>
                    <td className="table-cell">
                      <Link
                        href={`/alerts/${a.id}`}
                        className="font-medium text-teal hover:underline"
                      >
                        {a.type}
                      </Link>
                      <p className="mt-0.5 font-mono text-[11px] text-muted">
                        {a.id}
                      </p>
                    </td>
                    <td className="table-cell">
                      <p className="font-mono text-xs font-semibold text-teal-dark">
                        {a.entity}
                      </p>
                      <p
                        className="mt-0.5 max-w-[17rem] truncate text-xs text-muted"
                        title={a.entityLabel}
                      >
                        {a.entityLabel}
                      </p>
                    </td>
                    <td className="table-cell whitespace-nowrap text-muted">
                      {formatAlertDate(a.earliestOccurrence)}
                    </td>
                    <td className="table-cell whitespace-nowrap text-muted">
                      {formatAlertDate(a.latestOccurrence)}
                    </td>
                    <td className="table-cell text-right font-semibold tabular-nums">
                      {a.occurrences}
                    </td>
                    <td className="table-cell whitespace-nowrap text-muted">
                      {a.owner}
                    </td>
                    <td className="table-cell">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="table-cell">
                      <p
                        className="max-w-[21rem] text-xs leading-relaxed text-muted line-clamp-2"
                        title={a.recommendedAction}
                      >
                        {a.recommendedAction}
                      </p>
                    </td>
                    <td className="table-cell">
                      <Link
                        href={`/alerts/${a.id}`}
                        className="whitespace-nowrap text-xs font-medium text-teal hover:underline"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
