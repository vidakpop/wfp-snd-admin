import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, StatCard } from "@/components/ui";
import { DEMO_MODE } from "@/lib/api";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { Breadcrumbs } from "@/components/communities/Breadcrumbs";
import { CommunityDetailLive } from "@/components/communities/CommunityDetailLive";
import { CommunityDetailTabs } from "@/components/communities/CommunityDetailTabs";
import { ArchiveCommunityButton } from "@/components/communities/ArchiveCommunityButton";
import {
  AS_OF,
  getCommunityDetail,
  languageName,
  unassignedDevices,
} from "@/lib/demo/communities";

interface CommunityDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: CommunityDetailPageProps) {
  const { id } = await params;
  return { title: `Communities · ${id}` };
}

export default async function CommunityDetailPage({
  params,
}: CommunityDetailPageProps) {
  const { id } = await params;

  // Live mode: fetch by the real community code client-side (authed).
  if (!DEMO_MODE) {
    return <CommunityDetailLive communityCode={id} />;
  }

  const detail = getCommunityDetail(id);
  if (!detail) notFound();

  const { community } = detail;
  const activeCohorts = detail.cohortViews.filter(
    (v) => v.cohort.status === "active",
  ).length;
  const plannedCohorts = detail.cohortViews.filter(
    (v) => v.cohort.status === "planned",
  ).length;

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Communities", href: "/communities" },
          { label: community.community_id },
        ]}
      />
      <PageHeader
        title="Community detail"
        subtitle="View and manage groups within a selected community; open an assigned cohort to inspect users or devices."
        actions={
          <>
            <Link
              href={`/communities/${community.community_id}/edit`}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
            >
              Edit community
            </Link>
            <ArchiveCommunityButton
              communityId={community.community_id}
              displayName={community.display_name}
              cohortCount={detail.cohortViews.length}
              deviceCount={detail.devices.length}
              status={community.status}
            />
          </>
        }
      />

      <div className="mb-2 flex flex-wrap items-baseline gap-x-3">
        <p className="text-lg font-semibold tracking-tight text-foreground">
          {community.display_name}
        </p>
        <p className="text-sm text-muted-foreground">
          {community.community_id} · {community.county} County ·{" "}
          {community.subcounty} · {community.ward} ward · default language{" "}
          {languageName(community.default_language)}
        </p>
      </div>

      <div className="mb-3 flex justify-end">
        <DataSourceChip source="demo" />
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Cohorts"
          value={String(detail.cohortViews.length)}
          hint={`${activeCohorts} active${plannedCohorts > 0 ? ` · ${plannedCohorts} planned` : ""}`}
        />
        <StatCard
          label="Facilitators"
          value={String(detail.facilitators.length)}
          hint="Assigned to this community's cohorts"
        />
        <StatCard
          label="Tablets"
          value={String(detail.devices.length)}
          hint="Assigned to this community's cohorts"
        />
        <StatCard
          label="Sync coverage"
          value={String(detail.receivedInPeriod)}
          denominator={String(detail.devices.length)}
          tone={detail.receivedInPeriod === detail.devices.length ? "teal" : "amber"}
          hint="Assigned devices received 21-28 Dec"
        />
      </div>

      <CommunityDetailTabs
        detail={detail}
        unassignedFleetDevices={unassignedDevices()}
        asOf={AS_OF}
      />
    </>
  );
}
