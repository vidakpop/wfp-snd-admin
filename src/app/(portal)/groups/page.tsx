import Link from "next/link";
import { PageHeader, StatCard, Badge } from "@/components/ui";
import { GroupsLive } from "@/components/groups/GroupsLive";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { ExportXlsxButton } from "@/components/data/export-xlsx-button";
import { DEMO_MODE } from "@/lib/api";
import { COMMUNITIES, GROUPS } from "@/lib/demo/registry";

export const metadata = { title: "Groups" };

/**
 * Groups — first-class delivery roster. The group (cohort) is the unit
 * of delivery: sessions run with a group, the register is a group's
 * roll, facilitators and tablets are assigned to groups. This list page
 * replaces the old "cohort rows buried inside community pages" pattern.
 */
export default function GroupsPage() {
  return (
    <>
      <PageHeader
        title="Groups"
        subtitle="Every delivery cohort across communities — pathway, custodian, roster and meeting schedule."
        actions={
          DEMO_MODE ? null : (
            <ExportXlsxButton
              entity="cohorts"
              fileName="groups-export.xlsx"
              label="Export groups .xlsx"
            />
          )
        }
      />

      {DEMO_MODE ? <GroupsDemoContent /> : <GroupsLive />}
    </>
  );
}

/** Demo registry content — served when no API base is configured. */
function GroupsDemoContent() {
  const communityName = new Map(
    COMMUNITIES.map((c) => [c.community_id, c.display_name]),
  );

  return (
    <>
      <div className="mb-3 flex justify-end">
        <DataSourceChip source="demo" />
      </div>
      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Groups" value={String(GROUPS.length)} />
        <StatCard
          label="Active"
          value={String(GROUPS.filter((g) => g.status === "active").length)}
        />
        <StatCard
          label="Without a facilitator"
          value={String(
            GROUPS.filter((g) => g.status === "active" && !g.facilitator_id)
              .length,
          )}
        />
        <StatCard
          label="Enrolled across rosters"
          value={String(GROUPS.reduce((sum, g) => sum + (g.roster_size ?? 0), 0))}
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-white">
        <table className="w-full min-w-[880px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3">Group</th>
              <th className="px-4 py-3">Pathway</th>
              <th className="px-4 py-3">Community</th>
              <th className="px-4 py-3">Facilitator</th>
              <th className="px-4 py-3">Roster</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {GROUPS.map((g) => (
              <tr
                key={g.group_id}
                className="border-b border-border/60 transition-colors hover:bg-mint-soft/40"
              >
                <td className="px-4 py-3">
                  <span className="font-medium">{g.cohort_name}</span>
                  <span className="block font-mono text-xs text-muted">
                    {g.group_id}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <Badge tone="sky">{g.audience}</Badge>
                </td>
                <td className="px-4 py-3">
                  {communityName.get(g.community_id) ?? g.community_id}
                </td>
                <td className="px-4 py-3">
                  {g.facilitator_id ?? (
                    <Badge tone="amber">Unassigned</Badge>
                  )}
                </td>
                <td className="px-4 py-3 tabular-nums">{g.roster_size ?? "—"}</td>
                <td className="px-4 py-3">
                  {g.status === "active" ? (
                    <Badge tone="mint">Active</Badge>
                  ) : (
                    <Badge tone="gray">{g.status}</Badge>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-sm text-muted">
        Demo registry values —{" "}
        <Link href="/communities" className="text-teal hover:underline">
          communities &amp; groups
        </Link>{" "}
        holds the same cohorts inside their communities.
      </p>
    </>
  );
}
