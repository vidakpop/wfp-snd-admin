"use client";

/**
 * Community detail tabs (walkthrough "Community detail"): Overview (community
 * record, device allocation, needs-attention), Groups (cohort drill-in) and
 * History (assignment changes — history is retained when people or devices
 * move, admin brief §03).
 */
import Link from "next/link";
import { useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import { Badge, Card, CardHeader, FreshnessNote } from "@/components/ui";
import { CohortTable } from "@/components/communities/CohortTable";
import {
  AUDIENCE_LABEL,
  DELIVERY_LABEL,
  formatDate,
  formatSync,
  languageName,
  type CommunityDetail,
  type DemoDevice,
} from "@/lib/demo/communities";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "groups", label: "Groups" },
  { id: "history", label: "History" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const DEVICE_TYPE_LABEL = {
  facilitator: "Facilitator",
  "household-rotation": "Household rotation",
} as const;

const QUEUE_LABEL = {
  empty: "Empty",
  pending: "Pending",
  failed: "Failed — retry due",
} as const;

const HISTORY_TYPE_LABEL = {
  community: "Community",
  cohort: "Cohort",
  facilitator: "Facilitator",
  device: "Device",
} as const;

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm text-teal-dark">{children}</dd>
    </div>
  );
}

export function CommunityDetailTabs({
  detail,
  unassignedFleetDevices,
  asOf,
}: {
  detail: CommunityDetail;
  unassignedFleetDevices: DemoDevice[];
  asOf: string;
}) {
  const [tab, setTab] = useState<TabId>("overview");
  const { community, supportContact, escalation } = detail;

  const activeTab = TABS.findIndex((t) => t.id === tab);
  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const dir = e.key === "ArrowRight" ? 1 : -1;
      const next = (activeTab + dir + TABS.length) % TABS.length;
      setTab(TABS[next].id);
      document.getElementById(`tab-${TABS[next].id}`)?.focus();
    }
  };

  return (
    <>
      <div
        role="tablist"
        aria-label="Community detail sections"
        onKeyDown={onKeyDown}
        className="mb-4 flex gap-1 rounded-xl border border-border bg-white p-1"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === t.id
                ? "bg-mint text-teal"
                : "text-muted hover:bg-mint-soft hover:text-teal"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {community.status === "archived" ? (
        <p className="mb-4 rounded-lg border border-border bg-offwhite px-4 py-2.5 text-xs text-muted">
          Archived {community.archived_on ? formatDate(community.archived_on) : ""}
          {" "}— historical cohorts, assignments and metrics are preserved. No
          new cohorts or device assignments.
        </p>
      ) : null}

      <div
        role="tabpanel"
        id={`panel-${tab}`}
        aria-labelledby={`tab-${tab}`}
        className="space-y-4"
      >
        {tab === "overview" ? (
          <>
            <Card>
              <CardHeader
                title="Community record"
                description="Stable community_id — the code never changes when the display name or assignments change. No exact household GPS coordinates are stored."
              />
              <dl className="grid grid-cols-1 gap-x-8 gap-y-4 px-5 py-4 sm:grid-cols-2 lg:grid-cols-3">
                <Fact label="Community ID">
                  <span className="font-mono">{community.community_id}</span>
                </Fact>
                <Fact label="Display name">{community.display_name}</Fact>
                <Fact label="Status">
                  {community.status === "active" ? (
                    <Badge tone="mint">Active</Badge>
                  ) : (
                    <Badge tone="gray">Archived</Badge>
                  )}
                </Fact>
                <Fact label="County / subcounty / ward">
                  {community.county} · {community.subcounty} · {community.ward}
                </Fact>
                <Fact label="Default language">
                  {languageName(community.default_language)} (
                  {community.default_language})
                </Fact>
                <Fact label="Registered on">
                  {formatDate(community.registered_on)}
                </Fact>
                <Fact label="Designated support contact">
                  {supportContact ? (
                    <span>
                      {supportContact.role} · {supportContact.contact_id}
                      <span className="block text-xs text-muted">
                        {supportContact.phone_masked} · {supportContact.operating_hours}
                      </span>
                      {escalation ? (
                        <span className="block text-xs text-muted">
                          Escalation: {escalation.role} · {escalation.contact_id}
                        </span>
                      ) : null}
                    </span>
                  ) : (
                    "—"
                  )}
                </Fact>
                <div className="sm:col-span-2 lg:col-span-3">
                  <Fact label="Notes">{community.notes}</Fact>
                </div>
              </dl>
            </Card>

            <Card>
              <CardHeader
                title="Device allocation"
                description="One facilitator tablet and one household rotation tablet per planned allocation where applicable; multiple groups per facilitator are allowed per approved rules."
                actions={
                  <span className="text-xs text-muted">
                    {detail.receivedInPeriod} / {detail.devices.length} received
                    this period
                  </span>
                }
              />
              <div className="max-w-full overflow-x-auto">
                <table className="w-full min-w-[820px]">
                  <thead className="table-head">
                    <tr>
                      <th scope="col" className="px-4 py-2.5 text-left">Device</th>
                      <th scope="col" className="px-4 py-2.5 text-left">Type</th>
                      <th scope="col" className="px-4 py-2.5 text-left">Assigned cohort</th>
                      <th scope="col" className="px-4 py-2.5 text-left">Custodian</th>
                      <th scope="col" className="px-4 py-2.5 text-left">Last sync</th>
                      <th scope="col" className="px-4 py-2.5 text-left">Versions</th>
                      <th scope="col" className="px-4 py-2.5 text-left">Queue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {detail.devices.map((device) => {
                      const cohort = detail.cohortViews.find(
                        (v) => v.cohort.group_id === device.group_id,
                      );
                      return (
                        <tr key={device.device_id} className="table-row">
                          <td className="table-cell">
                            <span className="font-mono text-xs">{device.device_id}</span>
                            <span className="ml-2 text-xs text-muted">{device.asset_tag}</span>
                          </td>
                          <td className="table-cell text-xs">
                            {DEVICE_TYPE_LABEL[device.tablet_type]}
                          </td>
                          <td className="table-cell font-mono text-xs">
                            {device.group_id ?? "—"}
                            {cohort ? (
                              <span className="ml-2 font-sans text-xs text-muted">
                                {AUDIENCE_LABEL[cohort.cohort.audience]} ·{" "}
                                {DELIVERY_LABEL[cohort.cohort.delivery_mode]}
                              </span>
                            ) : null}
                          </td>
                          <td className="table-cell font-mono text-xs">
                            {device.custodian_id ?? "—"}
                          </td>
                          <td className="table-cell text-xs">
                            {device.last_sync ? (
                              formatSync(device.last_sync)
                            ) : (
                              <span className="text-muted">Never synced</span>
                            )}
                          </td>
                          <td className="table-cell text-xs text-muted">
                            app {device.app_version} · content {device.content_version} ·
                            roster {device.roster_version}
                          </td>
                          <td className="table-cell text-xs">
                            <span
                              className={device.queue_status === "empty" ? "" : "text-amber"}
                              title={device.queue_note ?? undefined}
                            >
                              {QUEUE_LABEL[device.queue_status]}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
                {detail.devices.length} assigned devices · an offline device
                may hold unsynced records — missing sync does not mean no
                learning.
              </p>
            </Card>

            <Card>
              <CardHeader
                title="Needs attention"
                description="Cohorts missing facilitators or devices, and unassigned devices in the fleet."
              />
              <div className="space-y-4 px-5 py-4">
                {detail.cohortIssues.length > 0 ? (
                  <ul className="space-y-2">
                    {detail.cohortIssues.map((issue) => (
                      <li key={`${issue.cohortId}-${issue.issue}`} className="flex gap-2 text-sm">
                        <span className="font-mono text-xs text-amber">{issue.cohortId}</span>
                        <span className="text-muted">{issue.issue}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted">
                    All cohorts have a facilitator and at least one assigned device.
                  </p>
                )}

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                    Unassigned devices in the fleet
                  </p>
                  {unassignedFleetDevices.length > 0 ? (
                    <ul className="mt-1.5 space-y-1">
                      {unassignedFleetDevices.map((device) => (
                        <li key={device.device_id} className="text-sm">
                          <span className="font-mono text-xs">{device.device_id}</span>
                          <span className="ml-2 text-xs text-muted">
                            {DEVICE_TYPE_LABEL[device.tablet_type]} · {device.location}
                            {" · "}
                            {device.last_sync
                              ? `last sync ${formatSync(device.last_sync)}`
                              : "never synced"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1.5 text-sm text-muted">
                      Every device in the fleet is assigned to a cohort.
                    </p>
                  )}
                </div>
              </div>
            </Card>
          </>
        ) : null}

        {tab === "groups" ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted">
                {detail.cohortViews.length} cohorts ·{" "}
                {detail.cohortViews.filter((v) => v.cohort.status === "active").length}{" "}
                active · {detail.rosterTotal} roster participants in total
              </p>
              <Link
                href={`/communities/${community.community_id}/groups/new`}
                className="inline-flex items-center gap-2 rounded-lg bg-teal px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-deep"
              >
                Add cohort
              </Link>
            </div>
            <CohortTable
              communityId={community.community_id}
              cohortViews={detail.cohortViews}
            />
          </>
        ) : null}

        {tab === "history" ? (
          <Card>
            <CardHeader
              title="Assignment history"
              description="Registration, cohort, facilitator and device changes. Transfers retain the previous group and device associations for reporting."
            />
            <ul className="divide-y divide-border/70">
              {detail.history.map((entry) => (
                <li
                  key={`${entry.date}-${entry.summary}`}
                  className="flex flex-wrap items-start gap-3 px-5 py-3"
                >
                  <span className="w-24 shrink-0 text-xs text-muted tabular-nums">
                    {formatDate(entry.date)}
                  </span>
                  <Badge tone="sky">{HISTORY_TYPE_LABEL[entry.type]}</Badge>
                  <span className="min-w-0 flex-1 text-sm text-teal-dark">
                    {entry.summary}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}
      </div>

      <div className="mt-4">
        <FreshnessNote asOf={asOf} />
      </div>
    </>
  );
}
