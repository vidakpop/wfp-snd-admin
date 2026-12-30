import Link from "next/link";
import { PageHeader, StatCard } from "@/components/ui";
import { CommunityRegister } from "@/components/communities/CommunityRegister";
import { CommunitiesLive } from "@/components/communities/CommunitiesLive";
import { ExportXlsxButton } from "@/components/data/export-xlsx-button";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { DEMO_MODE } from "@/lib/api";
import {
  AS_OF,
  SUBCOUNTIES,
  getRegisterRows,
  getRegisterStats,
} from "@/lib/demo/communities";

export const metadata = { title: "Communities & groups" };

export default function CommunitiesPage() {
  return (
    <>
      <PageHeader
        title="Communities & groups"
        subtitle="Communities, cohorts, assigned facilitators and their devices."
        actions={
          DEMO_MODE ? (
            <Link
              href="/communities/new"
              className="inline-flex items-center gap-2 rounded-lg bg-teal px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-deep"
            >
              Add community
            </Link>
          ) : (
            <>
              <Link
                href="/communities/new"
                className="inline-flex items-center gap-2 rounded-lg bg-teal px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-deep"
              >
                Add community
              </Link>
              <Link
                href="/communities/upload"
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
              >
                Import communities
              </Link>
              <ExportXlsxButton
                entity="communities"
                fileName="communities-export.xlsx"
              />
              <ExportXlsxButton
                entity="cohorts"
                fileName="cohorts-export.xlsx"
                label="Export cohorts .xlsx"
              />
            </>
          )
        }
      />

      {DEMO_MODE ? <CommunitiesDemoContent /> : <CommunitiesLive />}
    </>
  );
}

/** Demo registry content — served when no API base is configured. */
function CommunitiesDemoContent() {
  const rows = getRegisterRows();
  const stats = getRegisterStats();

  return (
    <>
      <div className="mb-3 flex justify-end">
        <DataSourceChip source="demo" />
      </div>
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
    </>
  );
}
