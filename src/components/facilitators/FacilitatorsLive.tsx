"use client";

/**
 * Facilitators — LIVE roster view (GET /admin/facilitators).
 *
 * Field mapping demo ↔ live (demo Facilitator → FacilitatorListItem):
 *   facilitator_id   → facilitator_code
 *   display_name     → display_name
 *   status           → status ("active" | "on_leave" | "inactive")
 *   languages        → languages
 *   device_id        → device_id (tablet code)
 *   community_id     → community_code + community_name (derived from the
 *                      facilitator's tablet server-side)
 *   group_ids        → cohort_codes
 *   provisioning / sessions / masked phone → NOT in the live API — the
 *                      provisioning and session columns are omitted and the
 *                      stats cards use only live-computable facts.
 */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Badge,
  Card,
  EmptyState,
  FilterBar,
  FilterSelect,
  StatCard,
} from "@/components/ui";
import { FacilitatorTable } from "@/components/facilitators/facilitator-table";
import { FACILITATORS, rosterSummary } from "@/lib/demo/facilitators";
import {
  deleteFacilitator,
  getFacilitators,
  type FacilitatorListItem,
} from "@/lib/api";
import { RowActionsMenu } from "@/components/data/row-actions-menu";
import {
  SortableTh,
  compareCells,
  type SortState,
} from "@/components/data/sortable-th";
import { LiveSection } from "@/components/data/live-section";
import { useLiveResource } from "@/components/data/use-live-resource";
import { titleCase } from "@/components/data/format";
import type { BadgeTone } from "@/components/ui";

const ALL_STATUSES = "All statuses";
const ALL_COMMUNITIES = "All communities";
const ALL_LANGUAGES = "All languages";

const STATUS_TONE: Record<string, BadgeTone> = {
  active: "mint",
  on_leave: "amber",
  inactive: "gray",
};

const STATUS_LABEL: Record<string, string> = {
  active: "Active",
  on_leave: "On leave",
  inactive: "Inactive",
};

export function FacilitatorsLive() {
  const resource = useLiveResource<FacilitatorListItem[]>(() =>
    getFacilitators(),
  );

  // Reload when a facilitator is created elsewhere on the page
  // (AddFacilitatorButton broadcasts this event after a 201).
  const { reload: reloadRoster } = resource;
  useEffect(() => {
    const handler = () => reloadRoster();
    window.addEventListener("wfp:roster-changed", handler);
    return () => window.removeEventListener("wfp:roster-changed", handler);
  }, [reloadRoster]);

  return (
    <LiveSection
      resource={resource}
      label="facilitator roster"
      listHref="/facilitators"
      renderLive={(facilitators) => (
        <FacilitatorsLiveContent facilitators={facilitators} />
      )}
      renderDemo={() => <FacilitatorsDemoFallback />}
    />
  );
}

/**
 * Fetch-failure fallback: the deterministic demo roster beneath the error
 * panel — chip stays "Demo data".
 */
function FacilitatorsDemoFallback() {
  const facilitators = FACILITATORS;
  const summary = rosterSummary(facilitators);
  return (
    <>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="On roster"
          value={String(summary.total)}
          hint={`${summary.active} active · ${summary.onLeave} on approved leave`}
        />
        <StatCard
          label="Group assignments current"
          value={String(summary.assignmentsCurrent)}
          denominator={String(summary.groupsTotal)}
          hint={`${summary.groupsUnassigned} groups awaiting facilitator assignment`}
        />
        <StatCard
          label="Sessions delivered (all cohorts)"
          value={String(summary.sessionsDelivered)}
          denominator={String(summary.sessionsPlanned)}
          hint="Completed checklists vs planned meetings"
        />
        <StatCard
          label="Facilitator tablets assigned"
          value={String(summary.tabletsAssigned)}
          denominator={String(summary.tabletsDeployed)}
          hint="Tablets assigned to facilitators"
        />
      </div>

      <FacilitatorTable facilitators={facilitators} />
    </>
  );
}

function FacilitatorsLiveContent({
  facilitators,
}: {
  facilitators: FacilitatorListItem[];
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState(ALL_STATUSES);
  const [community, setCommunity] = useState(ALL_COMMUNITIES);
  const [language, setLanguage] = useState(ALL_LANGUAGES);

  const communities = useMemo(
    () =>
      [
        ...new Set(
          facilitators
            .map((f) => f.community_name)
            .filter((name): name is string => name !== null),
        ),
      ].sort(),
    [facilitators],
  );

  const languages = useMemo(
    () => [...new Set(facilitators.flatMap((f) => f.languages))].sort(),
    [facilitators],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return facilitators.filter((f) => {
      if (
        q &&
        !f.facilitator_code.toLowerCase().includes(q) &&
        !f.display_name.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (status !== ALL_STATUSES && f.status !== status.toLowerCase()) {
        return false;
      }
      if (community !== ALL_COMMUNITIES && f.community_name !== community) {
        return false;
      }
      if (language !== ALL_LANGUAGES && !f.languages.includes(language)) {
        return false;
      }
      return true;
    });
  }, [facilitators, query, status, community, language]);

  /** Column sort — client-side over the filtered rows. */
  const [sort, setSort] = useState<SortState>(null);
  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const accessors: Record<
      string,
      (f: (typeof filtered)[number]) => string | number | null
    > = {
      name: (f) => f.display_name,
      status: (f) => STATUS_LABEL[f.status] ?? f.status,
      languages: (f) => f.languages.join(", "),
      community: (f) => f.community_name ?? "",
      device: (f) => f.device_id ?? "",
      cohorts: (f) => f.cohort_codes.length,
    };
    const get = accessors[sort.key];
    if (!get) return filtered;
    return [...filtered].sort((a, b) => {
      const cmp = compareCells(get(a), get(b));
      return sort.dir === "asc" ? cmp : -cmp;
    });
  }, [filtered, sort]);

  const activeCount = facilitators.filter(
    (f) => f.status.toLowerCase() === "active",
  ).length;
  const onLeaveCount = facilitators.filter(
    (f) => f.status.toLowerCase() === "on_leave",
  ).length;
  const withDevice = facilitators.filter((f) => f.device_id !== null).length;
  const communitiesCovered = new Set(
    facilitators
      .map((f) => f.community_code)
      .filter((code): code is string => code !== null),
  ).size;

  const unassigned = facilitators.filter((f) => f.cohort_codes.length === 0).length;

  return (
    <>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Facilitators"
          value={String(facilitators.length)}
          hint={`${activeCount} active · ${onLeaveCount} on approved leave`}
        />
        <StatCard
          label="Cohort assignments"
          value={String(
            facilitators.reduce((sum, f) => sum + f.cohort_codes.length, 0),
          )}
          hint={`${unassigned} ${unassigned === 1 ? "facilitator" : "facilitators"} without a current cohort`}
        />
        <StatCard
          label="Facilitator tablets assigned"
          value={String(withDevice)}
          denominator={String(facilitators.length)}
          hint="Community is derived from each facilitator's tablet"
        />
        <StatCard
          label="Communities covered"
          value={String(communitiesCovered)}
          hint="Distinct communities with at least one facilitator"
        />
      </div>

      <FilterBar>
        <label className="flex items-center gap-2 text-xs font-medium text-muted">
          Search
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Facilitator code or name…"
            aria-label="Search by facilitator code or name"
            className="w-56 rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary"
          />
        </label>
        <FilterSelect
          label="Status"
          options={[ALL_STATUSES, "Active", "On leave", "Inactive"]}
          value={status}
          onChange={setStatus}
        />
        <FilterSelect
          label="Community"
          options={[ALL_COMMUNITIES, ...communities]}
          value={community}
          onChange={setCommunity}
        />
        <FilterSelect
          label="Language"
          options={[ALL_LANGUAGES, ...languages]}
          value={language}
          onChange={setLanguage}
        />
      </FilterBar>

      <Card>
        <div className="flex items-center justify-between px-5 py-4">
          <p className="text-sm font-semibold text-teal-dark">Staff roster</p>
          <span className="text-xs text-muted">
            {filtered.length} shown · {facilitators.length} on roster
          </span>
        </div>
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[980px] text-left">
            <caption className="sr-only">
              Facilitator roster — codes, assignments and tablets.
            </caption>
            <thead className="table-head">
              <tr>
                <SortableTh label="Facilitator" sortKey="name" sort={sort} onSort={setSort} />
                <SortableTh label="Status" sortKey="status" sort={sort} onSort={setSort} />
                <SortableTh label="Languages" sortKey="languages" sort={sort} onSort={setSort} />
                <SortableTh label="Community" sortKey="community" sort={sort} onSort={setSort} />
                <SortableTh label="Tablet" sortKey="device" sort={sort} onSort={setSort} />
                <th scope="col" className="px-4 py-3">Tablet code</th>
                <SortableTh label="Current cohorts" sortKey="cohorts" sort={sort} onSort={setSort} />
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((facilitator) => (
                <tr key={facilitator.facilitator_code} className="table-row">
                  <td className="table-cell">
                    <Link
                      href={`/facilitators/${facilitator.facilitator_code}`}
                      className="font-medium text-teal hover:underline"
                    >
                      {facilitator.display_name}
                    </Link>
                    <p className="font-mono text-xs text-muted">
                      {facilitator.facilitator_code}
                    </p>
                  </td>
                  <td className="table-cell">
                    <Badge tone={STATUS_TONE[facilitator.status] ?? "gray"}>
                      {STATUS_LABEL[facilitator.status] ?? titleCase(facilitator.status)}
                    </Badge>
                  </td>
                  <td className="table-cell text-sm text-teal-dark/90">
                    {facilitator.languages.map((l) => titleCase(l)).join(", ")}
                  </td>
                  <td className="table-cell">
                    {facilitator.community_name ? (
                      <>
                        <p>{facilitator.community_name}</p>
                        <p className="text-xs text-muted">
                          {facilitator.community_code}
                        </p>
                      </>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="table-cell">
                    {facilitator.device_id ? (
                      <Link
                        href={`/devices/${facilitator.device_id}`}
                        className="font-mono text-xs font-medium text-teal hover:underline"
                      >
                        {facilitator.device_id}
                      </Link>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="table-cell">
                    {facilitator.login_code ? (
                      <span
                        className="inline-flex items-center rounded-md border border-border bg-offwhite px-2 py-1 font-mono text-xs font-semibold tracking-widest text-teal-dark"
                        title={`Keypad code ${facilitator.login_code} — typed on the tablet's sign-in screen`}
                      >
                        {facilitator.login_code}
                      </span>
                    ) : (
                      <span className="text-xs text-muted" title="No code provisioned — this facilitator cannot sign in on a tablet until one is set">
                        Not set
                      </span>
                    )}
                  </td>
                  <td className="table-cell">
                    {facilitator.cohort_codes.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {facilitator.cohort_codes.map((code) => (
                          <Link
                            key={code}
                            href={`/groups/${code}`}
                            className="rounded-full border border-border bg-mint-soft px-2.5 py-0.5 font-mono text-xs text-teal transition-colors hover:border-teal"
                          >
                            {code}
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-muted">—</span>
                    )}
                  </td>
                  <td className="table-cell text-right">
                    <RowActionsMenu
                      entityLabel="Facilitator"
                      code={facilitator.facilitator_code}
                      viewHref={`/facilitators/${facilitator.facilitator_code}`}
                      consequence={`This permanently removes ${facilitator.display_name} (${facilitator.facilitator_code}) from the roster. Any cohort assignment — current or historical — will block the delete with its codes.`}
                      action={() => deleteFacilitator(facilitator.facilitator_code)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 ? (
          <EmptyState
            title="No facilitators match the current filters"
            description="Adjust the search, status, community or language filter."
          />
        ) : null}
        <p className="border-t border-border/70 px-5 py-3 text-xs text-muted-foreground">
          Names as provisioned · session history arrives with the analytics
          release
        </p>
      </Card>
    </>
  );
}
