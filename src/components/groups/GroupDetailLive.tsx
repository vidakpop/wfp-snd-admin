"use client";

/**
 * Group detail — LIVE hub (GET /admin/cohorts/{code}).
 *
 * The group is the delivery spine: this one page ties together the group
 * facts, its community, the facilitator assignment history, the roster
 * in register order (with the restricted master-roster names), the
 * tablets that pull this roster (manifest scope), and the synced session
 * history with attendance (typed projections). Every referenced entity
 * links to its own page.
 */
import Link from "next/link";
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
  type SessionListItem,
} from "@/lib/api";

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

function GroupDetailContent({
  detail,
  sessions,
}: {
  detail: CohortDetail;
  sessions: SessionListItem[];
}) {
  const { cohort, community, participants, devices, sessions: stats } = detail;
  const current = cohort.assignments.filter((a) => a.is_current);
  const history = cohort.assignments.filter((a) => !a.is_current);

  return (
    <>
      <div className="mb-3 flex justify-end">
        <DataSourceChip source="live" />
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Roster size" value={String(cohort.roster_size)} />
        <StatCard
          label="Sessions delivered"
          value={String(stats.sessions_total)}
        />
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
            />
            {participants.length === 0 ? (
              <EmptyState
                title="Roll-call-only group"
                description="No coded roster entries — attendance for this group is recorded as group roll-call counts, or the roster import has not run yet."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                      <th className="py-2 pr-4">Participant</th>
                      <th className="py-2 pr-4">Register PIN</th>
                      <th className="py-2 pr-4">Language</th>
                      <th className="py-2 pr-4">IVR</th>
                      <th className="py-2 pr-4">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {participants.map((p) => (
                      <tr
                        key={p.participant_code}
                        className="border-b border-border/60 transition-colors hover:bg-mint-soft/40"
                      >
                        <td className="py-2.5 pr-4">
                          <Link
                            href={`/participants/${encodeURIComponent(p.participant_code)}`}
                            className="text-teal hover:underline"
                          >
                            {p.display_name ?? p.participant_code}
                          </Link>
                          <span className="block font-mono text-xs text-muted">
                            {p.participant_code}
                          </span>
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-xs">
                          {p.pin_display ?? (
                            <span className="text-muted">not provisioned</span>
                          )}
                        </td>
                        <td className="py-2.5 pr-4">{p.preferred_language}</td>
                        <td className="py-2.5 pr-4">
                          {p.ivr_opt_in ? (
                            <Badge tone="teal">Opted in</Badge>
                          ) : (
                            <Badge tone="gray">No</Badge>
                          )}
                        </td>
                        <td className="py-2.5 pr-4">
                          {p.active ? (
                            <Badge tone="mint">Active</Badge>
                          ) : (
                            <Badge tone="gray">Inactive</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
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
                <table className="w-full min-w-[680px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                      <th className="py-2 pr-4">Date</th>
                      <th className="py-2 pr-4">Module</th>
                      <th className="py-2 pr-4">Facilitator</th>
                      <th className="py-2 pr-4">Duration</th>
                      <th className="py-2 pr-4">Registered</th>
                      <th className="py-2 pr-4">Present</th>
                      <th className="py-2 pr-4">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sessions.map((s) => (
                      <tr
                        key={s.session_uuid}
                        className="border-b border-border/60 transition-colors hover:bg-mint-soft/40"
                      >
                        <td className="py-2.5 pr-4">
                          {s.session_date_local ?? "—"}
                        </td>
                        <td className="py-2.5 pr-4">
                          {s.module_id ?? "—"}
                        </td>
                        <td className="py-2.5 pr-4">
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
                        <td className="py-2.5 pr-4">
                          {minutesLabel(s.active_duration_sec)}
                        </td>
                        <td className="py-2.5 pr-4 tabular-nums">
                          {s.attendees_registered_count ?? "—"}
                          {s.attendees_guest_count
                            ? ` +${s.attendees_guest_count} guests`
                            : ""}
                        </td>
                        <td className="py-2.5 pr-4 tabular-nums">
                          {s.present_count}
                        </td>
                        <td className="py-2.5 pr-4">
                          <Badge
                            tone={
                              STATUS_TONE[s.completion_status ?? ""] ?? "gray"
                            }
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
                  <div key={a.facilitator_code} className="flex items-center justify-between gap-3">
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
                    <Badge tone={d.sync_band === "active" ? "mint" : d.sync_band === "expected" ? "teal" : "amber"}>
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
  const resource = useLiveResource(async () => {
    const detail = await getCohortDetail(groupCode);
    const sessions = await getSessionsPage({
      groupCode,
      limit: 20,
      offset: 0,
    });
    return { detail, sessions };
  });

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
      renderLive={({ detail, sessions }) => (
        <>
          <PageHeader
            title={detail.cohort.cohort_name}
            subtitle={`Group ${detail.cohort.group_code} · ${detail.cohort.active ? "Active" : "Archived"} · ${AUDIENCE_LABEL[detail.cohort.audience] ?? detail.cohort.audience}${detail.community ? ` · ${detail.community.display_name}` : ""}`}
            actions={
              <>
                <Link
                  href={`/groups/${detail.cohort.group_code}/roster`}
                  className="inline-flex items-center gap-2 rounded-lg bg-teal px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-deep"
                >
                  Open call-out roster
                </Link>
                <Link
                  href={`/communities/${detail.community?.community_code ?? ""}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
                >
                  View community
                </Link>
              </>
            }
          />
          <GroupDetailContent detail={detail} sessions={sessions} />
        </>
      )}
      renderDemo={() => (
        <EmptyState
          title="Demo group detail unavailable"
          description="Live fetch failed — retry above. Demo-mode group detail is served through the community pages."
        />
      )}
    />
  );
}
