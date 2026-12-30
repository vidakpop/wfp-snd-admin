"use client";

/**
 * Communities & cohorts — LIVE view (GET /admin/communities, /admin/cohorts,
 * /admin/overview).
 *
 * Field mapping demo ↔ live (CommunityRegisterRow → CommunityListItem):
 *   community.community_id    → community_code
 *   community.display_name   → display_name
 *   community.county/subcounty/ward → county/subcounty/ward (nullable → "—")
 *   community.status          → active (boolean; live has no archived state yet)
 *   community.default_language→ default_language (raw language code)
 *   groupCount/activeGroupCount → cohort_count (live has no per-status split)
 *   deviceCount               → device_count
 *   supportContact            → NOT in the live API — column omitted
 *   devicesReceived (period)  → fleet-level only (overview.synced_30d) — the
 *                               per-community sync coverage column is omitted
 *   community.notes           → notes
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Badge,
  Card,
  EmptyState,
  FilterBar,
  FilterSelect,
  FreshnessNote,
  StatCard,
} from "@/components/ui";
import {
  AS_OF,
  SUBCOUNTIES,
  getRegisterRows,
  getRegisterStats,
} from "@/lib/demo/communities";
import { CommunityRegister } from "@/components/communities/CommunityRegister";
import { RowActionsMenu } from "@/components/data/row-actions-menu";
import {
  SortableTh,
  compareCells,
  type SortState,
} from "@/components/data/sortable-th";
import {
  deleteCommunity,
  getCommunities,
  getCohorts,
  getProgrammeOverview,
  type CohortListItem,
  type CommunityListItem,
  type ProgrammeOverview,
} from "@/lib/api";
import { LiveSection } from "@/components/data/live-section";
import { useLiveResource } from "@/components/data/use-live-resource";
import { orDash, titleCase } from "@/components/data/format";

interface CommunitiesLiveData {
  communities: CommunityListItem[];
  cohorts: CohortListItem[];
  overview: ProgrammeOverview;
}

export function CommunitiesLive() {
  const resource = useLiveResource<CommunitiesLiveData>(() =>
    Promise.all([getCommunities(), getCohorts(), getProgrammeOverview()]).then(
      ([communities, cohorts, overview]) => ({
        communities,
        cohorts,
        overview,
      }),
    ),
  );

  return (
    <LiveSection
      resource={resource}
      label="community register"
      listHref="/communities"
      renderLive={(data) => <CommunitiesLiveContent data={data} />}
      renderDemo={() => <CommunitiesDemoFallback />}
    />
  );
}

/* ------------------------------------------------------------ live list -- */

const ALL_STATUSES = "All statuses";
const ALL_SUBCOUNTIES = "All subcounties";

function CommunitiesLiveContent({ data }: { data: CommunitiesLiveData }) {
  const { communities, overview } = data;
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState(ALL_STATUSES);
  const [subcountyFilter, setSubcountyFilter] = useState(ALL_SUBCOUNTIES);

  const subcounties = useMemo(
    () =>
      [...new Set(communities.map((c) => c.subcounty).filter((s): s is string => s !== null))].sort(),
    [communities],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return communities.filter((community) => {
      if (
        q &&
        !community.community_code.toLowerCase().includes(q) &&
        !community.display_name.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (statusFilter !== ALL_STATUSES) {
        const isActive = statusFilter.toLowerCase() === "active";
        if (community.active !== isActive) return false;
      }
      if (
        subcountyFilter !== ALL_SUBCOUNTIES &&
        community.subcounty !== subcountyFilter
      ) {
        return false;
      }
      return true;
    });
  }, [communities, query, statusFilter, subcountyFilter]);

  /** Column sort — client-side over the filtered rows. */
  const [sort, setSort] = useState<SortState>(null);
  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const accessors: Record<
      string,
      (c: (typeof filtered)[number]) => string | number | null
    > = {
      name: (c) => c.display_name,
      location: (c) => c.subcounty ?? c.ward ?? "",
      cohorts: (c) => c.cohort_count,
      devices: (c) => c.device_count,
      language: (c) => c.default_language,
      status: (c) => (c.active ? "Active" : "Archived"),
    };
    const get = accessors[sort.key];
    if (!get) return filtered;
    return [...filtered].sort((a, b) => {
      const cmp = compareCells(get(a), get(b));
      return sort.dir === "asc" ? cmp : -cmp;
    });
  }, [filtered, sort]);

  const activeCommunities = communities.filter((c) => c.active).length;
  const cohortTotal = communities.reduce((sum, c) => sum + c.cohort_count, 0);
  const allocatedDevices = communities.reduce((sum, c) => sum + c.device_count, 0);
  const audiences = Object.keys(overview.cohorts.by_audience).sort();

  return (
    <>
      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Communities"
          value={String(communities.length)}
          hint={`${activeCommunities} active`}
        />
        <StatCard
          label="Cohorts"
          value={String(cohortTotal)}
          hint={
            audiences
              .map((audience) => `${overview.cohorts.by_audience[audience]} ${audience}`)
              .join(" · ") || "No cohorts"
          }
        />
        <StatCard
          label="Devices allocated"
          value={String(allocatedDevices)}
          denominator={String(overview.devices.total)}
          hint={`${overview.devices.total - allocatedDevices} not linked to a community`}
        />
        <StatCard
          label="Synced · 30 d"
          value={String(overview.devices.synced_30d)}
          denominator={String(overview.devices.total)}
          hint="Devices with a successful sync in the last 30 days (fleet-wide)"
        />
      </div>

      <FilterBar>
        <label className="flex items-center gap-2 text-xs font-medium text-muted">
          Search
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Community code or name…"
            aria-label="Search by community code or name"
            className="w-56 rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary"
          />
        </label>
        <FilterSelect
          label="Status"
          options={[ALL_STATUSES, "Active", "Archived"]}
          value={statusFilter}
          onChange={setStatusFilter}
        />
        <FilterSelect
          label="Subcounty"
          options={[ALL_SUBCOUNTIES, ...subcounties]}
          value={subcountyFilter}
          onChange={setSubcountyFilter}
        />
      </FilterBar>

      <Card>
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[960px]">
            <caption className="sr-only">
              Communities, searchable by code or name, filterable by
              status and subcounty.
            </caption>
            <thead className="table-head">
              <tr>
                <SortableTh label="Community" sortKey="name" sort={sort} onSort={setSort} />
                <SortableTh label="Location" sortKey="location" sort={sort} onSort={setSort} />
                <SortableTh label="Cohorts" sortKey="cohorts" sort={sort} onSort={setSort} />
                <SortableTh label="Devices" sortKey="devices" sort={sort} onSort={setSort} />
                <SortableTh label="Language" sortKey="language" sort={sort} onSort={setSort} />
                <SortableTh label="Status" sortKey="status" sort={sort} onSort={setSort} />
                <th scope="col" className="px-4 py-3 text-left">Notes</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((community) => (
                <tr key={community.community_code} className="table-row">
                  <td className="table-cell">
                    <Link
                      href={`/communities/${community.community_code}`}
                      className="font-medium text-teal hover:underline"
                    >
                      {community.display_name}
                    </Link>
                    <p className="font-mono text-xs text-muted">
                      {community.community_code}
                    </p>
                  </td>
                  <td className="table-cell">
                    <p>
                      {orDash(community.subcounty)} · {orDash(community.ward)}
                    </p>
                    <p className="text-xs text-muted">
                      {orDash(community.county)} County
                    </p>
                  </td>
                  <td className="table-cell tabular-nums">
                    {community.cohort_count}
                  </td>
                  <td className="table-cell tabular-nums">
                    {community.device_count}
                  </td>
                  <td className="table-cell">
                    {titleCase(community.default_language)}
                  </td>
                  <td className="table-cell">
                    {community.active ? (
                      <Badge tone="mint">Active</Badge>
                    ) : (
                      <Badge tone="gray">Archived</Badge>
                    )}
                  </td>
                  <td className="table-cell max-w-[13rem]">
                    <p
                      className="truncate text-xs text-muted"
                      title={community.notes ?? undefined}
                    >
                      {orDash(community.notes)}
                    </p>
                  </td>
                  <td className="table-cell text-right">
                    <RowActionsMenu
                      entityLabel="Community"
                      code={community.community_code}
                      viewHref={`/communities/${community.community_code}`}
                      consequence={`This permanently removes ${community.display_name} (${community.community_code}) from the register. Cohorts or tablet devices still referencing it will block the delete with their codes — nothing is cascaded.`}
                      action={() => deleteCommunity(community.community_code)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 ? (
          <EmptyState
            title="No communities match the current filters"
            description="Adjust the search term, status or subcounty filter — the list shows every community by default."
          />
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 px-5 py-3">
          <p className="text-xs text-muted">
            Showing {filtered.length} of {communities.length} communities
          </p>
          <p className="text-xs text-muted-foreground">
            Timestamps shown in UTC · recent activity may arrive late
          </p>
        </div>
      </Card>
    </>
  );
}

/* ---------------------------------------------------- demo-mode content -- */

/**
 * Demo registry content (env-unset / fetch-failure fallback) — identical to
 * the server-rendered demo page, kept here so the live and demo branches
 * live behind one honest chip.
 */
function CommunitiesDemoFallback() {
  const rows = getRegisterRows();
  const stats = getRegisterStats();
  return (
    <>
      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Communities"
          value={String(stats.communities)}
          hint="Samburu County · approved hierarchy"
        />
        <StatCard
          label="Cohorts"
          value={String(stats.cohorts)}
          hint={`${stats.audienceCounts.MIL} MIL · ${stats.audienceCounts.HUSBAND} HUSBAND · ${stats.audienceCounts.PBW} PBW`}
        />
        <StatCard
          label="Devices allocated"
          value={String(stats.devicesAssigned)}
          denominator={String(stats.devicesTotal)}
          hint={`${stats.devicesUnassigned} spares unassigned · 10 facilitator + 10 household planned`}
        />
        <StatCard
          label="Sync coverage"
          value={String(stats.devicesReceived)}
          denominator={String(stats.devicesAssigned)}
          hint="Assigned devices received 21–28 Dec · pending is not zero"
        />
      </div>
      <CommunityRegister
        rows={rows}
        subcounties={[...SUBCOUNTIES]}
        asOf={AS_OF}
      />
      <div className="mt-4">
        <FreshnessNote asOf={AS_OF} />
      </div>
    </>
  );
}
