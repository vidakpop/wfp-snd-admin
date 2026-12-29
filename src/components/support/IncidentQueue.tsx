"use client";

/**
 * Admin support queue — incident tickets with device/user reference, issue
 * type, severity, owner, status and resolution (admin brief §05, ticket
 * WFP-42). Status flow is forward-only: open → acknowledged → resolved, and
 * closing a ticket requires an operational resolution note. Summaries and
 * resolutions stay factual — no sensitive personal narratives are stored.
 */
import { useState } from "react";
import type { BadgeTone } from "@/components/ui";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  FilterBar,
  FilterSelect,
} from "@/components/ui";
import {
  INCIDENT_ISSUE_LABELS,
  INCIDENT_OWNERS,
  formatDateEAT,
  formatDateTimeEAT,
  nowEatTimestamp,
  supportCommunityName,
  type IncidentReferenceType,
  type IncidentSeverity,
  type IncidentStatus,
  type SupportIncident,
} from "@/lib/demo/support";

const STATUS_FILTERS: string[] = [
  "All statuses",
  "Open",
  "Acknowledged",
  "Resolved",
];
const SEVERITY_FILTERS: string[] = [
  "All severities",
  "Critical",
  "High",
  "Medium",
  "Low",
];

const statusTone: Record<IncidentStatus, BadgeTone> = {
  open: "amber",
  acknowledged: "sky",
  resolved: "mint",
};
const statusLabel: Record<IncidentStatus, string> = {
  open: "Open",
  acknowledged: "Acknowledged",
  resolved: "Resolved",
};
const severityTone: Record<IncidentSeverity, BadgeTone> = {
  critical: "rose",
  high: "amber",
  medium: "sky",
  low: "gray",
};
const severityLabel: Record<IncidentSeverity, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};
const referenceTypeLabel: Record<IncidentReferenceType, string> = {
  device: "Device",
  participant: "Participant",
  facilitator: "Facilitator",
};

export function IncidentQueue({
  initialIncidents,
}: {
  initialIncidents: readonly SupportIncident[];
}) {
  const [incidents, setIncidents] = useState<SupportIncident[]>(() => [
    ...initialIncidents,
  ]);
  const [statusFilter, setStatusFilter] = useState(STATUS_FILTERS[0]);
  const [severityFilter, setSeverityFilter] = useState(SEVERITY_FILTERS[0]);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [resolutionDraft, setResolutionDraft] = useState("");
  const [resolutionError, setResolutionError] = useState<string | null>(null);

  const total = incidents.length;
  const counts: Record<IncidentStatus, number> = {
    open: incidents.filter((i) => i.status === "open").length,
    acknowledged: incidents.filter((i) => i.status === "acknowledged").length,
    resolved: incidents.filter((i) => i.status === "resolved").length,
  };

  const visible = incidents
    .filter(
      (i) => statusFilter === "All statuses" || statusLabel[i.status] === statusFilter,
    )
    .filter(
      (i) =>
        severityFilter === "All severities" ||
        severityLabel[i.severity] === severityFilter,
    )
    .sort((a, b) => b.opened_at.localeCompare(a.opened_at));

  const setOwner = (ticketId: string, owner: string) =>
    setIncidents((prev) =>
      prev.map((i) => (i.ticket_id === ticketId ? { ...i, owner: owner || null } : i)),
    );

  const acknowledge = (ticketId: string) =>
    setIncidents((prev) =>
      prev.map((i) =>
        i.ticket_id === ticketId && i.status === "open"
          ? { ...i, status: "acknowledged", acknowledged_at: nowEatTimestamp() }
          : i,
      ),
    );

  const beginResolve = (ticketId: string) => {
    setResolvingId(ticketId);
    setResolutionDraft("");
    setResolutionError(null);
  };

  const cancelResolve = () => {
    setResolvingId(null);
    setResolutionDraft("");
    setResolutionError(null);
  };

  const confirmResolve = (ticketId: string) => {
    const text = resolutionDraft.trim();
    if (text === "") {
      setResolutionError("A resolution note is required to close a ticket.");
      return;
    }
    setIncidents((prev) =>
      prev.map((i) =>
        i.ticket_id === ticketId && i.status === "acknowledged"
          ? {
              ...i,
              status: "resolved",
              resolved_at: nowEatTimestamp(),
              resolution: text,
            }
          : i,
      ),
    );
    cancelResolve();
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Admin support queue"
        description={`Open ${counts.open} / ${total} · Acknowledged ${counts.acknowledged} / ${total} · Resolved ${counts.resolved} / ${total}`}
      />
      <p className="border-b border-border/70 bg-offwhite px-5 py-2.5 text-xs text-muted">
        Status flow: open → acknowledged → resolved · a resolution note is
        required to close a ticket · assign an incident owner and restrict
        sensitive information — operational detail only, no personal
        narratives (admin brief §05).
      </p>
      <div className="px-5 pt-4">
        <FilterBar>
          <FilterSelect
            label="Status"
            options={STATUS_FILTERS}
            value={statusFilter}
            onChange={setStatusFilter}
          />
          <FilterSelect
            label="Severity"
            options={SEVERITY_FILTERS}
            value={severityFilter}
            onChange={setSeverityFilter}
          />
        </FilterBar>
      </div>
      <div className="max-w-full overflow-x-auto">
        <table className="min-w-full border-collapse">
          <thead className="table-head">
            <tr>
              <th scope="col" className="px-4 py-3 text-left">Ticket</th>
              <th scope="col" className="px-4 py-3 text-left">Reference</th>
              <th scope="col" className="px-4 py-3 text-left">Community</th>
              <th scope="col" className="px-4 py-3 text-left">Issue type</th>
              <th scope="col" className="px-4 py-3 text-left">Severity</th>
              <th scope="col" className="px-4 py-3 text-left">Summary</th>
              <th scope="col" className="px-4 py-3 text-left">Owner</th>
              <th scope="col" className="px-4 py-3 text-left">Status</th>
              <th scope="col" className="px-4 py-3 text-left">Opened</th>
              <th scope="col" className="px-4 py-3 text-left">Next step / resolution</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 ? (
              <tr className="table-row">
                <td colSpan={10} className="p-0">
                  <EmptyState
                    title="No incidents match the filters"
                    description="Adjust status or severity to see queued incident tickets."
                  />
                </td>
              </tr>
            ) : (
              visible.map((incident) => (
                <tr key={incident.ticket_id} className="table-row">
                  <td className="table-cell">
                    <span className="font-medium">{incident.ticket_id}</span>
                    <span className="block text-xs text-muted">
                      {formatDateEAT(incident.opened_at)}
                    </span>
                  </td>
                  <td className="table-cell">
                    <span className="font-mono text-xs">{incident.reference_id}</span>
                    <span className="block text-xs text-muted">
                      {referenceTypeLabel[incident.reference_type]}
                    </span>
                  </td>
                  <td className="table-cell text-xs">
                    {supportCommunityName(incident.community_id) ?? "—"}
                  </td>
                  <td className="table-cell text-xs">
                    {INCIDENT_ISSUE_LABELS[incident.issue_type]}
                  </td>
                  <td className="table-cell">
                    <Badge tone={severityTone[incident.severity]}>
                      {severityLabel[incident.severity]}
                    </Badge>
                  </td>
                  <td className="table-cell">
                    <p
                      className="max-w-[16rem] text-xs leading-5 text-muted line-clamp-2"
                      title={incident.summary}
                    >
                      {incident.summary}
                    </p>
                  </td>
                  <td className="table-cell">
                    <select
                      value={incident.owner ?? ""}
                      onChange={(e) => setOwner(incident.ticket_id, e.target.value)}
                      aria-label={`Owner for ${incident.ticket_id}`}
                      className="w-full max-w-[10rem] rounded-lg border border-border bg-white px-2 py-1.5 text-xs text-teal-dark"
                    >
                      <option value="">Unassigned</option>
                      {INCIDENT_OWNERS.map((owner) => (
                        <option key={owner} value={owner}>
                          {owner}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="table-cell">
                    <Badge tone={statusTone[incident.status]}>
                      {statusLabel[incident.status]}
                    </Badge>
                    {incident.status === "acknowledged" && incident.acknowledged_at ? (
                      <span className="mt-1 block whitespace-nowrap text-[11px] text-muted">
                        {formatDateTimeEAT(incident.acknowledged_at)}
                      </span>
                    ) : null}
                    {incident.status === "resolved" && incident.resolved_at ? (
                      <span className="mt-1 block whitespace-nowrap text-[11px] text-muted">
                        {formatDateTimeEAT(incident.resolved_at)}
                      </span>
                    ) : null}
                  </td>
                  <td className="table-cell whitespace-nowrap text-xs">
                    {formatDateTimeEAT(incident.opened_at)}
                  </td>
                  <td className="table-cell">
                    {incident.status === "open" ? (
                      <Button
                        variant="secondary"
                        onClick={() => acknowledge(incident.ticket_id)}
                      >
                        Acknowledge
                      </Button>
                    ) : incident.status === "acknowledged" ? (
                      resolvingId === incident.ticket_id ? (
                        <div className="flex w-56 flex-col gap-2">
                          <label
                            htmlFor={`resolution-${incident.ticket_id}`}
                            className="text-[11px] text-muted"
                          >
                            Resolution note
                          </label>
                          <input
                            id={`resolution-${incident.ticket_id}`}
                            type="text"
                            value={resolutionDraft}
                            onChange={(e) => setResolutionDraft(e.target.value)}
                            placeholder="What fixed it — operational detail only"
                            aria-invalid={resolutionError !== null}
                            className={`w-full rounded-lg border bg-white px-2.5 py-1.5 text-xs text-teal-dark ${
                              resolutionError !== null ? "border-rose" : "border-border"
                            }`}
                          />
                          {resolutionError !== null ? (
                            <p role="alert" className="text-xs text-rose">
                              {resolutionError}
                            </p>
                          ) : null}
                          <div className="flex gap-2">
                            <Button
                              variant="primary"
                              onClick={() => confirmResolve(incident.ticket_id)}
                            >
                              Save resolution
                            </Button>
                            <Button variant="ghost" onClick={cancelResolve}>
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button
                          variant="secondary"
                          onClick={() => beginResolve(incident.ticket_id)}
                        >
                          Resolve
                        </Button>
                      )
                    ) : (
                      <p
                        className="max-w-[16rem] text-xs leading-5 text-muted line-clamp-2"
                        title={incident.resolution ?? undefined}
                      >
                        {incident.resolution ?? "—"}
                      </p>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
