"use client";

/**
 * Groups — LIVE list view (GET /admin/cohorts).
 *
 * The group (cohort) is the unit of delivery: every session runs with a
 * group, the register is a group's roll, facilitators and tablets are
 * assigned to groups. This page gives them a first-class home with full
 * CRUD: create (Add group), edit metadata, guarded delete — plus links
 * to every referenced entity.
 */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Badge,
  EmptyState,
  FilterBar,
  FilterSelect,
  StatCard,
} from "@/components/ui";
import { getCohorts, type CohortListItem } from "@/lib/api";
import { LiveSection } from "@/components/data/live-section";
import { useLiveResource } from "@/components/data/use-live-resource";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { ExportXlsxButton } from "@/components/data/export-xlsx-button";
import { SortableTh, type SortState } from "@/components/data/sortable-th";
import { AddGroupButton } from "./AddGroupButton";
import { GroupRowActions } from "./GroupWriteDialogs";

const ALL_COMMUNITIES = "All communities";
const ALL_AUDIENCES = "All pathways";
const ALL_STATUSES = "All statuses";

const AUDIENCE_LABEL: Record<string, string> = {
  MIL: "Mothers-in-law",
  HUSBAND: "Husbands",
  PBW: "Pregnant & breastfeeding women",
};

function GroupsTable({
  cohorts,
  sort,
  onSort,
  onRefresh,
}: {
  cohorts: CohortListItem[];
  sort: SortState;
  onSort: (next: SortState) => void;
  onRefresh: () => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[960px] border-collapse">
        <thead>
          <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
            <SortableTh label="Group" sortKey="code" sort={sort} onSort={onSort} />
            <SortableTh label="Pathway" sortKey="audience" sort={sort} onSort={onSort} />
            <SortableTh label="Community" sortKey="community" sort={sort} onSort={onSort} />
            <SortableTh label="Facilitator" sortKey="facilitator" sort={sort} onSort={onSort} />
            <SortableTh label="Members" sortKey="members" sort={sort} onSort={onSort} />
            <SortableTh label="Next module" sortKey="module" sort={sort} onSort={onSort} />
            <SortableTh label="Meets" sortKey="schedule" sort={sort} onSort={onSort} />
            <SortableTh label="Status" sortKey="status" sort={sort} onSort={onSort} />
            <th className="table-cell text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {cohorts.map((c) => (
            <tr key={c.group_code} className="table-row">
              <td className="table-cell">
                <Link
                  href={`/groups/${c.group_code}`}
                  className="font-medium text-teal hover:underline"
                >
                  {c.cohort_name}
                </Link>
                <span className="block font-mono text-xs text-muted">
                  {c.group_code}
                </span>
              </td>
              <td className="table-cell">
                <Badge tone="sky">
                  {AUDIENCE_LABEL[c.audience] ?? c.audience}
                </Badge>
              </td>
              <td className="table-cell">
                {c.community_code ? (
                  <Link
                    href={`/communities/${c.community_code}`}
                    className="text-teal hover:underline"
                  >
                    {c.community_name ?? c.community_code}
                  </Link>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </td>
              <td className="table-cell">
                {c.facilitator_code ? (
                  <Link
                    href={`/facilitators/${c.facilitator_code}`}
                    className="text-teal hover:underline"
                  >
                    {c.facilitator_name ?? c.facilitator_code}
                  </Link>
                ) : (
                  <Badge tone="amber">Unassigned</Badge>
                )}
              </td>
              <td className="table-cell">{c.participant_count}</td>
              <td className="table-cell">{c.target_module ?? "—"}</td>
              <td className="table-cell text-muted">{c.meeting_schedule ?? "—"}</td>
              <td className="table-cell">
                {c.active ? (
                  <Badge tone="mint">Active</Badge>
                ) : (
                  <Badge tone="gray">Archived</Badge>
                )}
              </td>
              <td className="table-cell text-right">
                <GroupRowActions cohort={c} onRefresh={onRefresh} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GroupsLiveContent({
  cohorts,
  reload,
}: {
  cohorts: CohortListItem[];
  reload: () => void;
}) {
  const [community, setCommunity] = useState(ALL_COMMUNITIES);
  const [audience, setAudience] = useState(ALL_AUDIENCES);
  const [status, setStatus] = useState(ALL_STATUSES);
  const [sort, setSort] = useState<SortState>(null);

  // Roster writes anywhere on the page (add/edit/delete) reload the list.
  useEffect(() => {
    const handler = () => reload();
    window.addEventListener("wfp:roster-changed", handler);
    return () => window.removeEventListener("wfp:roster-changed", handler);
  }, [reload]);

  const communities = useMemo(() => {
    const names = new Map<string, string>();
    for (const c of cohorts) {
      if (c.community_code && c.community_name)
        names.set(c.community_code, c.community_name);
    }
    return [...names.entries()].map(([code, name]) => ({ code, name }));
  }, [cohorts]);

  const filtered = useMemo(() => {
    const rows = cohorts.filter((c) => {
      if (community !== ALL_COMMUNITIES && c.community_code !== community)
        return false;
      if (audience !== ALL_AUDIENCES && c.audience !== audience) return false;
      if (status === "active" && !c.active) return false;
      if (status === "archived" && c.active) return false;
      return true;
    });
    const key = sort?.key as string;
    const dir = sort?.dir === "asc" ? 1 : -1;
    if (!key) return rows;
    return [...rows].sort((a, b) => {
      let cmp = 0;
      if (key === "code") cmp = a.group_code.localeCompare(b.group_code);
      else if (key === "audience") cmp = a.audience.localeCompare(b.audience);
      else if (key === "community")
        cmp = (a.community_name ?? "").localeCompare(b.community_name ?? "");
      else if (key === "facilitator")
        cmp = (a.facilitator_name ?? "").localeCompare(
          b.facilitator_name ?? "",
        );
      else if (key === "members") cmp = a.participant_count - b.participant_count;
      else if (key === "module")
        cmp = (a.target_module ?? "").localeCompare(b.target_module ?? "");
      else if (key === "schedule")
        cmp = (a.meeting_schedule ?? "").localeCompare(
          b.meeting_schedule ?? "",
        );
      else if (key === "status")
        cmp = Number(a.active) - Number(b.active);
      return cmp * dir;
    });
  }, [cohorts, community, audience, status, sort]);

  const activeCount = cohorts.filter((c) => c.active).length;
  const unassigned = cohorts.filter(
    (c) => c.active && !c.facilitator_code,
  ).length;

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <DataSourceChip source="live" />
        <div className="flex items-center gap-3">
          <ExportXlsxButton
            entity="cohorts"
            fileName="groups-export.xlsx"
            label="Export .xlsx"
          />
          <AddGroupButton onCreated={reload} />
        </div>
      </div>
      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Groups" value={String(cohorts.length)} />
        <StatCard label="Active" value={String(activeCount)} />
        <StatCard
          label="Without a facilitator"
          value={String(unassigned)}
          tone={unassigned > 0 ? "amber" : undefined}
        />
        <StatCard
          label="Participants"
          value={String(cohorts.reduce((sum, c) => sum + c.participant_count, 0))}
        />
      </div>

      <FilterBar>
        <FilterSelect
          label="Community"
          value={community}
          onChange={setCommunity}
          options={[ALL_COMMUNITIES, ...communities.map((c) => c.name)]}
        />
        <FilterSelect
          label="Pathway"
          value={audience}
          onChange={setAudience}
          options={[ALL_AUDIENCES, "MIL", "HUSBAND", "PBW"]}
        />
        <FilterSelect
          label="Status"
          value={status}
          onChange={setStatus}
          options={[ALL_STATUSES, "active", "archived"]}
        />
      </FilterBar>

      {filtered.length === 0 ? (
        <EmptyState
          title="No groups match these filters"
          description="Clear a filter to see the delivery groups again."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-white">
          <GroupsTable
            cohorts={filtered}
            sort={sort}
            onSort={setSort}
            onRefresh={reload}
          />
        </div>
      )}
    </>
  );
}

export function GroupsLive() {
  const resource = useLiveResource<CohortListItem[]>(() => getCohorts());
  const { reload } = resource;

  return (
    <LiveSection
      resource={resource}
      label="group register"
      listHref="/groups"
      skeleton={
        <div className="space-y-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-lg bg-mint-soft/60" />
          ))}
        </div>
      }
      renderLive={(cohorts) => <GroupsLiveContent cohorts={cohorts} reload={reload} />}
      renderDemo={() => (
        <EmptyState
          title="Demo group register unavailable"
          description="Live fetch failed — retry above. Demo-mode groups are listed on the groups page only in demo mode."
        />
      )}
    />
  );
}
