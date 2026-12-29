"use client";

/**
 * Cohort (group) table for a community, with drill-in rows: each cohort
 * expands to its full §03 record — cohort name, start date, target module,
 * facilitator, meeting schedule, roster, linked devices — plus edit and
 * archive actions. Archive keeps history; nothing is ever deleted.
 */
import Link from "next/link";
import { Fragment, useState } from "react";
import { Badge, Card } from "@/components/ui";
import { ConfirmDialog } from "@/components/communities/ConfirmDialog";
import {
  AUDIENCE_LABEL,
  AUDIENCE_SHORT,
  DELIVERY_LABEL,
  formatDate,
  formatSync,
  type CohortView,
} from "@/lib/demo/communities";

const DEVICE_TYPE_LABEL = {
  facilitator: "Facilitator",
  "household-rotation": "Household rotation",
} as const;

const QUEUE_LABEL = {
  empty: "Empty",
  pending: "Pending",
  failed: "Failed — retry due",
} as const;

export function CohortTable({
  communityId,
  cohortViews,
}: {
  communityId: string;
  cohortViews: CohortView[];
}) {
  const [expanded, setExpanded] = useState<string[]>([]);
  const [archivedIds, setArchivedIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingArchive, setPendingArchive] = useState<CohortView | null>(null);

  const toggle = (groupId: string) =>
    setExpanded((prev) =>
      prev.includes(groupId)
        ? prev.filter((id) => id !== groupId)
        : [...prev, groupId],
    );

  const isArchivedLocally = (groupId: string) => archivedIds.includes(groupId);

  const confirmArchive = () => {
    if (!pendingArchive) return;
    const groupId = pendingArchive.cohort.group_id;
    setArchivedIds((prev) => (prev.includes(groupId) ? prev : [...prev, groupId]));
    setNotice(
      `${groupId} archived — roster, attendance and synced events are preserved for reporting. The cohort cannot receive new assignments.`,
    );
    setPendingArchive(null);
  };

  return (
    <Card>
      {notice ? (
        <p
          role="status"
          className="border-b border-border/70 bg-mint-soft px-5 py-2.5 text-xs text-teal-dark"
        >
          {notice}
        </p>
      ) : null}
      <div className="max-w-full overflow-x-auto">
        <table className="w-full min-w-[900px]">
          <caption className="sr-only">
            Cohorts for {communityId}. Select a cohort row to expand its full
            record.
          </caption>
          <thead className="table-head">
            <tr>
              <th scope="col" className="px-4 py-3 text-left">Group</th>
              <th scope="col" className="px-4 py-3 text-left">Audience</th>
              <th scope="col" className="px-4 py-3 text-left">Pathway</th>
              <th scope="col" className="px-4 py-3 text-left">Facilitator</th>
              <th scope="col" className="px-4 py-3 text-left">Devices</th>
              <th scope="col" className="px-4 py-3 text-left">Roster</th>
              <th scope="col" className="px-4 py-3 text-left">Status</th>
              <th scope="col" className="px-4 py-3 text-right">Details</th>
            </tr>
          </thead>
          <tbody>
            {cohortViews.map((view) => {
              const { cohort, facilitator, devices } = view;
              const archived = isArchivedLocally(cohort.group_id) || cohort.status === "archived";
              const isOpen = expanded.includes(cohort.group_id);
              const detailId = `cohort-${cohort.group_id}-detail`;
              return (
                <Fragment key={cohort.group_id}>
                  <tr className="table-row">
                    <td className="table-cell">
                      <p className="font-mono text-xs font-medium text-teal">
                        {cohort.group_id}
                      </p>
                      <p className="text-xs text-muted">{cohort.cohort_name}</p>
                    </td>
                    <td className="table-cell">
                      <span title={AUDIENCE_LABEL[cohort.audience]}>
                        {AUDIENCE_SHORT[cohort.audience]}
                      </span>
                    </td>
                    <td className="table-cell text-xs">
                      {DELIVERY_LABEL[cohort.delivery_mode]}
                    </td>
                    <td className="table-cell">
                      {facilitator ? (
                        <>
                          <p className="font-mono text-xs">{facilitator.facilitator_id}</p>
                          <p className="text-xs text-muted">{facilitator.display_name}</p>
                        </>
                      ) : (
                        <span className="text-muted" title="To be confirmed before the start date">
                          —
                        </span>
                      )}
                    </td>
                    <td className="table-cell">
                      {devices.length > 0 ? (
                        `${devices.length} assigned`
                      ) : (
                        <span className="text-amber" title="No devices allocated yet">
                          0 · pending allocation
                        </span>
                      )}
                    </td>
                    <td className="table-cell tabular-nums">
                      {cohort.roster_size !== null ? (
                        cohort.roster_size
                      ) : (
                        <span className="text-muted" title="Awaiting roster import">
                          —
                        </span>
                      )}
                    </td>
                    <td className="table-cell">
                      {archived ? (
                        <Badge tone="gray">Archived</Badge>
                      ) : cohort.status === "planned" ? (
                        <Badge tone="sky">Planned</Badge>
                      ) : (
                        <Badge tone="mint">Active</Badge>
                      )}
                    </td>
                    <td className="table-cell text-right">
                      <button
                        type="button"
                        onClick={() => toggle(cohort.group_id)}
                        aria-expanded={isOpen}
                        aria-controls={detailId}
                        className="inline-flex items-center gap-1 text-sm font-medium text-teal hover:underline"
                      >
                        {isOpen ? "Hide" : "Open"}
                        <span aria-hidden="true" className="text-xs">
                          {isOpen ? "▲" : "▼"}
                        </span>
                      </button>
                    </td>
                  </tr>
                  {isOpen ? (
                    <tr className="border-b border-border/70">
                      <td colSpan={8} className="bg-offwhite px-4 py-4" id={detailId}>
                        <div className="grid grid-cols-1 gap-x-8 gap-y-3 md:grid-cols-3">
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                              Start date
                            </p>
                            <p className="mt-0.5 text-sm">
                              {formatDate(cohort.start_date)}
                              {cohort.status === "planned" ? (
                                <span className="text-xs text-muted"> (planned)</span>
                              ) : null}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                              Target module
                            </p>
                            <p className="mt-0.5 text-sm">
                              {cohort.target_module} · {AUDIENCE_LABEL[cohort.audience]}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                              Meeting schedule
                            </p>
                            {cohort.meeting_schedule ? (
                              <p className="mt-0.5 text-sm">{cohort.meeting_schedule}</p>
                            ) : (
                              <p className="mt-0.5 text-sm text-muted" title="Schedule not yet agreed with the community">
                                — to be agreed
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="mt-4">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                            Linked devices
                          </p>
                          {devices.length > 0 ? (
                            <div className="mt-1.5 overflow-x-auto rounded-lg border border-border bg-white">
                              <table className="w-full min-w-[640px]">
                                <thead className="table-head">
                                  <tr>
                                    <th scope="col" className="px-3 py-2 text-left">Device</th>
                                    <th scope="col" className="px-3 py-2 text-left">Type</th>
                                    <th scope="col" className="px-3 py-2 text-left">Custodian</th>
                                    <th scope="col" className="px-3 py-2 text-left">Last sync</th>
                                    <th scope="col" className="px-3 py-2 text-left">Queue</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {devices.map((device) => (
                                    <tr key={device.device_id} className="table-row">
                                      <td className="table-cell px-3 py-2">
                                        <span className="font-mono text-xs">{device.device_id}</span>
                                        <span className="ml-2 text-xs text-muted">{device.asset_tag}</span>
                                      </td>
                                      <td className="table-cell px-3 py-2 text-xs">
                                        {DEVICE_TYPE_LABEL[device.tablet_type]}
                                      </td>
                                      <td className="table-cell px-3 py-2 font-mono text-xs">
                                        {device.custodian_id ?? "—"}
                                      </td>
                                      <td className="table-cell px-3 py-2 text-xs">
                                        {device.last_sync ? (
                                          formatSync(device.last_sync)
                                        ) : (
                                          <span className="text-muted">Never synced</span>
                                        )}
                                      </td>
                                      <td className="table-cell px-3 py-2 text-xs">
                                        <span
                                          className={
                                            device.queue_status === "empty" ? "" : "text-amber"
                                          }
                                          title={device.queue_note ?? undefined}
                                        >
                                          {QUEUE_LABEL[device.queue_status]}
                                        </span>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <p className="mt-1.5 text-sm text-amber">
                              No devices allocated yet
                              {cohort.delivery_mode === "self-guided"
                                ? " — household rotation tablets required before the cohort can start."
                                : "."}
                            </p>
                          )}
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-3">
                          <Link
                            href={`/communities/${communityId}/groups/${cohort.group_id}/edit`}
                            className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
                          >
                            Edit cohort
                          </Link>
                          {!archived ? (
                            <button
                              type="button"
                              onClick={() => setPendingArchive(view)}
                              className="text-sm font-medium text-rose hover:underline"
                            >
                              Archive cohort
                            </button>
                          ) : (
                            <span className="text-xs text-muted">
                              Archived {cohort.archived_on ? formatDate(cohort.archived_on) : "(demo)"}
                              — history preserved
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
        Showing {cohortViews.length} cohorts · Select a cohort to open its
        full record, linked devices and actions
      </p>

      <ConfirmDialog
        open={pendingArchive !== null}
        title={`Archive cohort ${pendingArchive?.cohort.group_id ?? ""}?`}
        body={
          <>
            <p>
              {pendingArchive?.cohort.cohort_name} has{" "}
              {pendingArchive?.cohort.roster_size ?? "—"} roster participants
              and {pendingArchive?.devices.length ?? 0} linked device
              {(pendingArchive?.devices.length ?? 0) === 1 ? "" : "s"}.
            </p>
            <p className="mt-2">
              Archiving preserves roster, attendance and synced event history
              for reports. Cohorts with reporting history are never deleted;
              devices keep their historical assignment records.
            </p>
          </>
        }
        confirmLabel="Archive cohort"
        onConfirm={confirmArchive}
        onCancel={() => setPendingArchive(null)}
      />
    </Card>
  );
}
