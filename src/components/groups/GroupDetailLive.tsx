"use client";

/**
 * Group detail — LIVE hub (GET /admin/cohorts/{code}).
 *
 * The group is the delivery spine: this one page ties together the group
 * facts, its community, the facilitator custodianship with full transfer
 * history, the roster in register order (with the restricted master-roster
 * names), the synced session history with attendance, and the tablets
 * that pull this roster (manifest scope). Full CRUD lives here: edit the
 * group's metadata, change its custodian, add and edit participants.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { useLiveResource } from "@/components/data/use-live-resource";
import { LiveSection } from "@/components/data/live-section";
import { DataSourceChip } from "@/components/data/data-source-chip";
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  FreshnessNote,
  PageHeader,
  StatCard,
} from "@/components/ui";
import {
  getCohortDetail,
  getSessionsPage,
  type CohortDetail,
  type ParticipantOut,
  type SessionListItem,
} from "@/lib/api";
import {
  GroupMetadataDialog,
  type EditableGroupFields,
} from "./GroupWriteDialogs";
import { useCanWrite } from "@/lib/auth/session";
import { AssignFacilitatorButton } from "./AssignFacilitatorButton";
import { AddParticipantToGroupButton, EditParticipantDialog } from "@/components/participants/RosterWriteDialogs";

const AUDIENCE_LABEL: Record<string, string> = {
  MIL: "Mothers-in-law",
  HUSBAND: "Husbands",
  PBW: "Pregnant & breastfeeding women",
};

const STATUS_TONE: Record<string, "mint" | "amber" | "gray" | "teal"> = {
  COMPLETED: "mint",
  IN_PROGRESS: "teal",
  PAUSED: "amber",
  INCOMPLETE: "gray",
};

function ProfileRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-right text-sm font-medium text-ink">{children}</dd>
    </div>
  );
}

function minutesLabel(seconds: number | null): string {
  if (seconds === null || seconds === 0) return "—";
  return `${Math.round(seconds / 60)} min`;
}

/** One roster row with its edit affordance (master-roster details). */
function RosterRow({
  participant,
  onEdit,
  canWrite,
}: {
  participant: ParticipantOut;
  onEdit: () => void;
  canWrite: boolean;
}) {
  return (
    <tr className="table-row">
      <td className="table-cell">
        <Link
          href={`/participants/${encodeURIComponent(participant.participant_code)}`}
          className="text-teal hover:underline"
        >
          {participant.display_name ?? participant.participant_code}
        </Link>
        <span className="block font-mono text-xs text-muted">
          {participant.participant_code}
        </span>
      </td>
      <td className="table-cell font-mono text-xs">
        {participant.pin_display ?? (
          <span className="text-muted">not provisioned</span>
        )}
      </td>
      <td className="table-cell">{participant.preferred_language}</td>
      <td className="table-cell">
        {participant.ivr_opt_in ? (
          <Badge tone="teal">Opted in</Badge>
        ) : (
          <Badge tone="gray">No</Badge>
        )}
      </td>
      <td className="table-cell">
        {participant.active ? (
          <Badge tone="mint">Active</Badge>
        ) : (
          <Badge tone="gray">Inactive</Badge>
        )}
      </td>
      <td className="table-cell text-right">
        {canWrite ? (
          <button
            type="button"
            onClick={onEdit}
            className="text-sm font-medium text-teal hover:underline"
          >
            Edit
          </button>
        ) : null}
      </td>
    </tr>
  );
}

function GroupDetailContent({
  detail,
  sessions,
  reload,
  canWrite,
}: {
  detail: CohortDetail;
  sessions: SessionListItem[];
  reload: () => void;
  canWrite: boolean;
}) {
  const { cohort, community, participants, devices } = detail;
  const stats = detail.sessions;
  const current = cohort.assignments.filter((a) => a.is_current);
  const history = cohort.assignments.filter((a) => !a.is_current);
  const [editing, setEditing] = useState<ParticipantOut | null>(null);

  return (
    <>
      <div className="mb-3 flex justify-end">
        <DataSourceChip source="live" />
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Roster size" value={String(cohort.roster_size)} />
        <StatCard label="Sessions delivered" value={String(stats.sessions_total)} />
        <StatCard
          label="Attendance rate"
          value={
            stats.attendance_rate_pct === null
              ? "—"
              : `${stats.attendance_rate_pct}%`
          }
        />
        <StatCard
          label="Last session"
          value={stats.last_session_date_local ?? "—"}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader
              title="Roster"
              description={`${participants.length} of ${detail.participants_total} coded participants · register order · the call-out list for roll call.`}
              actions={
                canWrite ? (
                  <AddParticipantToGroupButton
                    groupCode={cohort.group_code}
                    onAdded={reload}
                  />
                ) : undefined
              }
            />
            {participants.length === 0 ? (
              <EmptyState
                title="Roll-call-only group"
                description="No coded roster entries yet — add participants here or run the roster import from the Participants page."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                      <th className="table-cell">Participant</th>
                      <th className="table-cell">Register PIN</th>
                      <th className="table-cell">Language</th>
                      <th className="table-cell">IVR</th>
                      <th className="table-cell">Status</th>
                      <th className="table-cell text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {participants.map((p) => (
                      <RosterRow
                        key={p.participant_code}
                        participant={p}
                        canWrite={canWrite}
                        onEdit={() => setEditing(p)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {editing ? (
              <EditParticipantDialog
                participant={editing}
                onClose={() => setEditing(null)}
                onSaved={() => {
                  setEditing(null);
                  reload();
                }}
              />
            ) : null}
          </Card>

          <Card>
            <CardHeader
              title="Recent sessions"
              description="Synced delivery history — newest first; present counts come from the register roll-call."
            />
            {sessions.length === 0 ? (
              <EmptyState
                title="No sessions synced yet"
                description="Sessions appear here after a tablet's first sync window (Wi-Fi or cellular, typically every 14–30 days in the field)."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                      <th className="table-cell">Date</th>
                      <th className="table-cell">Module</th>
                      <th className="table-cell">Facilitator</th>
                      <th className="table-cell">Duration</th>
                      <th className="table-cell">Registered</th>
                      <th className="table-cell">Present</th>
                      <th className="table-cell">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sessions.map((s) => (
                      <tr key={s.session_uuid} className="table-row">
                        <td className="table-cell">{s.session_date_local ?? "—"}</td>
                        <td className="table-cell">{s.module_id ?? "—"}</td>
                        <td className="table-cell">
                          {s.facilitator_code ? (
                            <Link
                              href={`/facilitators/${s.facilitator_code}`}
                              className="text-teal hover:underline"
                            >
                              {s.facilitator_code}
                            </Link>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="table-cell">
                          {minutesLabel(s.active_duration_sec)}
                        </td>
                        <td className="table-cell">
                          {s.attendees_registered_count ?? "—"}
                          {s.attendees_guest_count
                            ? ` +${s.attendees_guest_count} guests`
                            : ""}
                        </td>
                        <td className="table-cell">{s.present_count}</td>
                        <td className="table-cell">
                          <Badge
                            tone={STATUS_TONE[s.completion_status ?? ""] ?? "gray"}
                          >
                            {(s.completion_status ?? "—").replace("_", " ")}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Group facts"
              description="The delivery unit's configuration."
            />
            <dl className="divide-y divide-border/70 px-5 py-1">
              <ProfileRow label="Group code">
                <span className="font-mono text-xs">{cohort.group_code}</span>
              </ProfileRow>
              <ProfileRow label="Pathway">
                <Badge tone="sky">
                  {AUDIENCE_LABEL[cohort.audience] ?? cohort.audience}
                </Badge>
              </ProfileRow>
              <ProfileRow label="Community">
                {community ? (
                  <Link
                    href={`/communities/${community.community_code}`}
                    className="text-teal hover:underline"
                  >
                    {community.display_name}
                  </Link>
                ) : (
                  "—"
                )}
              </ProfileRow>
              <ProfileRow label="Status">
                {cohort.active ? (
                  <Badge tone="mint">Active</Badge>
                ) : (
                  <Badge tone="gray">Archived</Badge>
                )}
              </ProfileRow>
              <ProfileRow label="Start date">
                {cohort.start_date ?? "—"}
              </ProfileRow>
              <ProfileRow label="Next module">
                {cohort.target_module ?? "—"}
              </ProfileRow>
              <ProfileRow label="Meets">
                {cohort.meeting_schedule ?? "—"}
              </ProfileRow>
              <ProfileRow label="Roster size">{cohort.roster_size}</ProfileRow>
            </dl>
          </Card>

          <Card>
            <CardHeader
              title="Facilitators"
              description="Current custodianship with full transfer history (§03)."
            />
            <div className="space-y-4 px-5 py-4">
              {current.length === 0 ? (
                <Badge tone="amber">No facilitator currently assigned</Badge>
              ) : (
                current.map((a) => (
                  <div
                    key={a.facilitator_code}
                    className="flex items-center justify-between gap-3"
                  >
                    <div>
                      <Link
                        href={`/facilitators/${a.facilitator_code}`}
                        className="text-sm font-medium text-teal hover:underline"
                      >
                        {a.facilitator_name}
                      </Link>
                      <span className="block text-xs text-muted">
                        since {a.valid_from}
                      </span>
                    </div>
                    <Badge tone="mint">Current</Badge>
                  </div>
                ))
              )}
              {history.length > 0 && (
                <>
                  <div className="border-t border-border/70 pt-3" />
                  <p className="text-xs uppercase tracking-wide text-muted">
                    Previous custodians
                  </p>
                  {history.map((a) => (
                    <div
                      key={`${a.facilitator_code}-${a.valid_from}`}
                      className="flex items-center justify-between gap-3"
                    >
                      <div>
                        <Link
                          href={`/facilitators/${a.facilitator_code}`}
                          className="text-sm text-teal hover:underline"
                        >
                          {a.facilitator_name}
                        </Link>
                        <span className="block text-xs text-muted">
                          {a.valid_from} → {a.valid_to ?? "now"}
                        </span>
                      </div>
                      <Badge tone="gray">Superseded</Badge>
                    </div>
                  ))}
                </>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Tablets pulling this roster"
              description="Devices pinned to the group or hosting a currently-assigned facilitator — the manifest scope."
            />
            {devices.length === 0 ? (
              <EmptyState
                title="No tablets in scope"
                description="Assign a device to this group (or its facilitator) so the register can pull the roster."
              />
            ) : (
              <div className="space-y-3 px-5 py-4">
                {devices.map((d) => (
                  <div
                    key={d.tablet_device_id}
                    className="flex items-center justify-between gap-3"
                  >
                    <div>
                      <Link
                        href={`/devices/${d.tablet_device_id}`}
                        className="text-sm font-medium text-teal hover:underline"
                      >
                        {d.tablet_device_id}
                      </Link>
                      <span className="block text-xs text-muted">
                        {d.asset_tag ?? d.device_profile}
                        {d.roster_version
                          ? ` · roster ${d.roster_version.slice(0, 8)}`
                          : " · roster not pulled"}
                      </span>
                    </div>
                    <Badge
                      tone={
                        d.sync_band === "active"
                          ? "mint"
                          : d.sync_band === "expected"
                            ? "teal"
                            : "amber"
                      }
                    >
                      {d.sync_band}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <FreshnessNote asOf={new Date().toISOString().slice(0, 16) + "Z"} />
        </div>
      </div>
    </>
  );
}

export function GroupDetailLive({ groupCode }: { groupCode: string }) {
  const canWrite = useCanWrite();
  const resource = useLiveResource(async () => {
    const detail = await getCohortDetail(groupCode);
    const sessions = await getSessionsPage({
      groupCode,
      limit: 20,
      offset: 0,
    });
    return { detail, sessions };
  });
  const { reload } = resource;
  const [editOpen, setEditOpen] = useState(false);

  // Roster writes elsewhere (facilitator assign) reload this hub.
  useEffect(() => {
    const handler = () => reload();
    window.addEventListener("wfp:roster-changed", handler);
    return () => window.removeEventListener("wfp:roster-changed", handler);
  }, [reload]);

  return (
    <LiveSection
      resource={resource}
      label="group"
      listHref="/groups"
      notFoundCode={groupCode}
      skeleton={
        <div className="space-y-3">
          <div className="h-24 animate-pulse rounded-xl bg-mint-soft/60" />
          <div className="h-48 animate-pulse rounded-xl bg-mint-soft/60" />
        </div>
      }
      renderLive={({ detail, sessions }) => {
        const cohort: EditableGroupFields = {
          group_code: detail.cohort.group_code,
          cohort_name: detail.cohort.cohort_name,
          start_date: detail.cohort.start_date,
          target_module: detail.cohort.target_module,
          meeting_schedule: detail.cohort.meeting_schedule,
          roster_size: detail.cohort.roster_size,
          active: detail.cohort.active,
        };
        const currentName =
          detail.cohort.assignments.find((a) => a.is_current)
            ?.facilitator_name ?? null;
        return (
          <>
            <PageHeader
              title={detail.cohort.cohort_name}
              subtitle={`Group ${detail.cohort.group_code} · ${detail.cohort.active ? "Active" : "Archived"} · ${AUDIENCE_LABEL[detail.cohort.audience] ?? detail.cohort.audience}${detail.community ? ` · ${detail.community.display_name}` : ""}`}
              actions={
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href={`/groups/${detail.cohort.group_code}/roster`}
                    className="inline-flex items-center gap-2 rounded-lg bg-teal px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-deep"
                  >
                    Open call-out roster
                  </Link>
                  {canWrite ? (
                    <button
                      type="button"
                      onClick={() => setEditOpen(true)}
                      className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
                    >
                      Edit group
                    </button>
                  ) : null}
                  <AssignFacilitatorButton
                    groupCode={detail.cohort.group_code}
                    currentName={currentName}
                    onAssigned={reload}
                  />
                  <Link
                    href={`/communities/${detail.community?.community_code ?? ""}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
                  >
                    View community
                  </Link>
                </div>
              }
            />
            <GroupDetailContent
              detail={detail}
              sessions={sessions}
              reload={reload}
              canWrite={canWrite}
            />
            {editOpen ? (
              <GroupMetadataDialog
                cohort={cohort}
                onClose={() => setEditOpen(false)}
                onSaved={() => {
                  setEditOpen(false);
                  reload();
                }}
              />
            ) : null}
          </>
        );
      }}
      renderDemo={() => (
        <EmptyState
          title="Demo group detail unavailable"
          description="Live fetch failed — retry above. Demo-mode group detail is served through the community pages."
        />
      )}
    />
  );
}
