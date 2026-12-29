import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { Breadcrumbs } from "@/components/communities/Breadcrumbs";
import { CohortForm } from "@/components/communities/CohortForm";
import {
  COHORTS,
  FACILITATORS,
  getCommunity,
} from "@/lib/demo/communities";

interface NewCohortPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: NewCohortPageProps) {
  const { id } = await params;
  return { title: `Add cohort · ${id}` };
}

export default async function NewCohortPage({ params }: NewCohortPageProps) {
  const { id } = await params;
  const community = getCommunity(id);
  if (!community) notFound();

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Communities", href: "/communities" },
          { label: community.community_id, href: `/communities/${community.community_id}` },
          { label: "New cohort" },
        ]}
      />
      <PageHeader
        title={`Add cohort — ${community.display_name}`}
        subtitle="A cohort has a stable group ID, audience, delivery pathway and date range. Draft cohorts are not active until their required fields and assignments are valid."
      />
      <CohortForm
        mode="create"
        community={community}
        existingGroupIds={COHORTS.map((c) => c.group_id)}
        facilitators={[...FACILITATORS]}
        linkedDevices={[]}
      />
    </>
  );
}
