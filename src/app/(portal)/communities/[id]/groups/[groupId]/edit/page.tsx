import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { Breadcrumbs } from "@/components/communities/Breadcrumbs";
import { CohortForm } from "@/components/communities/CohortForm";
import {
  COHORTS,
  FACILITATORS,
  devicesForCohort,
  getCommunity,
  getCohort,
} from "@/lib/demo/communities";

interface EditCohortPageProps {
  params: Promise<{ id: string; groupId: string }>;
}

export async function generateMetadata({ params }: EditCohortPageProps) {
  const { groupId } = await params;
  return { title: `Edit cohort · ${groupId}` };
}

export default async function EditCohortPage({ params }: EditCohortPageProps) {
  const { id, groupId } = await params;
  const community = getCommunity(id);
  if (!community) notFound();
  const cohort = getCohort(groupId);
  if (!cohort || cohort.community_id !== id) notFound();

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Communities", href: "/communities" },
          { label: community.community_id, href: `/communities/${community.community_id}` },
          { label: cohort.group_id },
          { label: "Edit" },
        ]}
      />
      <PageHeader
        title={`Edit cohort — ${cohort.cohort_name}`}
        subtitle={`${cohort.group_id} · ${community.display_name}. Audience, schedule and facilitator can change; the group code is stable and never changes on rename. Archive — never delete — preserves reporting history.`}
      />
      <CohortForm
        mode="edit"
        community={community}
        cohort={cohort}
        existingGroupIds={COHORTS.map((c) => c.group_id)}
        facilitators={[...FACILITATORS]}
        linkedDevices={devicesForCohort(cohort.group_id)}
      />
    </>
  );
}
