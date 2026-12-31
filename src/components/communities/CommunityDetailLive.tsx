"use client";

/**
 * Community detail — LIVE view (GET /admin/communities/{community_code}).
 *
 * Field mapping demo ↔ live (demo CommunityDetail → CommunityDetail payload):
 *   community.community_id → community.community_code
 *   community.status       → community.active
 *   cohortViews            → cohorts (CohortOut[] — assignments included)
 *   facilitators           → derived: distinct current-assignment
 *                            facilitator codes in cohorts[].assignments
 *   devices                → devices (DeviceOut[])
 *   receivedInPeriod       → computed: devices with days_since_sync ≤ 30
 *                            (days_since_sync null = never synced)
 *   support contact        → NOT in the live API — omitted
 *   cohort/device write actions → CommunityActions (edit, archive,
 *                            add cohort, assign device) — live writes
 */
import Link from "next/link";
import { Badge, Card, CardHeader, PageHeader, StatCard } from "@/components/ui";
import { CommunityActions } from "@/components/communities/CommunityActions";
import { CohortRowActions } from "@/components/communities/CohortRowActions";
import { EntityDangerZone } from "@/components/data/entity-danger-zone";
import { Breadcrumbs } from "@/components/communities/Breadcrumbs";
import {
  LiveDevicesTable,
  sortDevicesBySeverity,
} from "@/components/devices/LiveDevicesTable";
import { deleteCommunity, getCommunityDetail, type CommunityDetail } from "@/lib/api";
import { getCommunityDetail as getDemoCommunityDetail, languageName } from "@/lib/demo/communities";
import { DemoRecordFallback } from "@/components/data/demo-fallback";
import { LiveSection } from "@/components/data/live-section";
import { useLiveResource } from "@/components/data/use-live-resource";
import { DetailSkeleton } from "@/components/data/skeleton";
import { formatUtcDate, orDash, titleCase } from "@/components/data/format";

export function CommunityDetailLive({
  communityCode,
}: {
  communityCode: string;
}) {
  const resource = useLiveResource<CommunityDetail>(() =>
    getCommunityDetail(communityCode),
  );

  return (
    <LiveSection
      resource={resource}
      label="community"
      listHref="/communities"
      notFoundCode={communityCode}
      skeleton={<DetailSkeleton />}
      renderLive={(detail) => (
        <CommunityDetailLiveContent detail={detail} onRefresh={resource.reload} />
      )}
      renderDemo={() => <CommunityDemoRecord code={communityCode} />}
    />
  );
}

/** Fetch-failure fallback: the demo registry record for this community code. */
function CommunityDemoRecord({ code }: { code: string }) {
  const detail = getDemoCommunityDetail(code);
  if (!detail) return null;
  const { community } = detail;
  return (
    <DemoRecordFallback
      code={code}
      title="community"
      rows={[
        { label: "Community", value: `${community.display_name} (${community.community_id})` },
        { label: "Location", value: `${community.county} County · ${community.subcounty} · ${community.ward} ward` },
        { label: "Default language", value: languageName(community.default_language) },
        { label: "Status", value: community.status },
        { label: "Cohorts", value: String(detail.cohortViews.length) },
        { label: "Tablets", value: String(detail.devices.length) },
      ]}
    />
  );
}

function CommunityDetailLiveContent({
  detail,
  onRefresh,
}: {
  detail: CommunityDetail;
  onRefresh: () => void;
}) {
  const { community, cohorts, devices } = detail;

  const activeCohorts = cohorts.filter((c) => c.active).length;
  const facilitatorCodes = [
    ...new Set(
      cohorts.flatMap((c) =>
        c.assignments.filter((a) => a.is_current).map((a) => a.facilitator_code),
      ),
    ),
  ].sort();
  const synced30 = devices.filter(
    (d) => d.days_since_sync !== null && d.days_since_sync <= 30,
  ).length;

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Communities", href: "/communities" },
          { label: community.community_code },
        ]}
      />
      <PageHeader
        title="Community detail"
        subtitle="View and manage groups within a selected community; open an assigned cohort to inspect users or devices."
        actions={
          <CommunityActions
            community={detail.community}
            onRefresh={onRefresh}
          />
        }
      />

      <div className="mb-2 flex flex-wrap items-baseline gap-x-3">
        <p className="text-lg font-semibold tracking-tight text-foreground">
          {community.display_name}
        </p>
        <p className="text-sm text-muted-foreground">
          {community.community_code} · {orDash(community.county)} County ·{" "}
          {orDash(community.subcounty)} · {orDash(community.ward)} ward ·
          default language {titleCase(community.default_language)}
        </p>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Cohorts"
          value={String(cohorts.length)}
          hint={`${activeCohorts} active · assignment history preserved`}
        />
        <StatCard
          label="Facilitators"
          value={String(facilitatorCodes.length)}
          hint="Currently assigned to this community's cohorts"
        />
        <StatCard
          label="Tablets"
          value={String(devices.length)}
          hint="Linked to this community in the live register"
        />
        <StatCard
          label="Synced · 30 d"
          value={String(synced30)}
          denominator={String(devices.length)}
          tone={synced30 === devices.length ? "teal" : "amber"}
          hint="Devices with a successful sync in the last 30 days"
        />
      </div>

      <Card className="mb-6">
        <CardHeader
          title="Cohorts"
          description="Roster, module and meeting schedule per cohort; the facilitator column shows the current assignment (replacements and transfers are kept in the history)."
        />
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[1080px] text-left">
            <caption className="sr-only">
              Cohorts of {community.display_name}
            </caption>
            <thead className="table-head">
              <tr>
                <th scope="col" className="px-4 py-3">Cohort</th>
                <th scope="col" className="px-4 py-3">Audience</th>
                <th scope="col" className="px-4 py-3">Roster</th>
                <th scope="col" className="px-4 py-3">Start date</th>
                <th scope="col" className="px-4 py-3">Target module</th>
                <th scope="col" className="px-4 py-3">Meeting schedule</th>
                <th scope="col" className="px-4 py-3">Facilitator</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {cohorts.map((cohort) => {
                const current = cohort.assignments.filter((a) => a.is_current);
                return (
                  <tr key={cohort.group_code} className="table-row">
                    <td className="table-cell">
                      <Link
                        href={`/groups/${cohort.group_code}`}
                        className="font-medium text-teal-dark hover:underline"
                      >
                        {cohort.cohort_name}
                      </Link>
                      <p className="font-mono text-xs text-muted">{cohort.group_code}</p>
                    </td>
                    <td className="table-cell">
                      <Badge tone="mint">{cohort.audience}</Badge>
                    </td>
                    <td className="table-cell tabular-nums">{cohort.participant_count}</td>
                    <td className="table-cell tabular-nums">
                      {cohort.start_date ? formatUtcDate(cohort.start_date) : "—"}
                    </td>
                    <td className="table-cell tabular-nums">
                      {orDash(cohort.target_module)}
                    </td>
                    <td className="table-cell text-xs text-muted">
                      {orDash(cohort.meeting_schedule)}
                    </td>
                    <td className="table-cell">
                      {current.length > 0 ? (
                        current.map((a) => (
                          <span key={a.facilitator_code} className="block text-xs">
                            <Link
                              href={`/facilitators/${a.facilitator_code}`}
                              className="font-medium text-teal hover:underline"
                            >
                              {a.facilitator_name}
                            </Link>{" "}
                            <span className="font-mono text-muted">
                              {a.facilitator_code}
                            </span>
                          </span>
                        ))
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="table-cell">
                      {cohort.active ? (
                        <Badge tone="mint">Active</Badge>
                      ) : (
                        <Badge tone="gray">Archived</Badge>
                      )}
                    </td>
                    <td className="table-cell">
                      <CohortRowActions cohort={cohort} onRefresh={onRefresh} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {cohorts.length === 0 ? (
          <p className="px-5 py-4 text-sm text-muted">
            No cohorts are registered for this community yet.
          </p>
        ) : null}
      </Card>

      <Card className="mb-6">
        <CardHeader
          title="Devices"
          description="Tablets linked to this community — last reported versions, queue and sync band (UTC)."
        />
        {devices.length > 0 ? (
          <LiveDevicesTable devices={sortDevicesBySeverity(devices)} />
        ) : (
          <p className="px-5 py-4 text-sm text-muted">
            No devices are linked to this community in the live register.
          </p>
        )}
      </Card>

      {community.notes ? (
        <Card className="mb-6 px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Community notes
          </p>
          <p className="mt-1.5 text-sm text-teal-dark">{community.notes}</p>
        </Card>
      ) : null}

      <EntityDangerZone
        entityLabel="Community"
        code={community.community_code}
        consequence={`This permanently removes ${community.display_name} (${community.community_code}) from the register. Cohorts or tablet devices still referencing it will block the delete with their codes — nothing is cascaded.`}
        action={() => deleteCommunity(community.community_code)}
        listHref="/communities"
      />

      <p className="text-xs text-muted-foreground">
        Registered {formatUtcDate(community.created_at_utc)} ·
        timestamps shown in UTC · codes are permanent; archiving keeps
        history, guarded deletes are audited and never cascade.
      </p>
    </>
  );
}
