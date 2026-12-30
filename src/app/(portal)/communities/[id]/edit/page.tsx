import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { Breadcrumbs } from "@/components/communities/Breadcrumbs";
import { CommunityForm } from "@/components/communities/CommunityForm";
import { DEMO_MODE } from "@/lib/api";
import { ArchiveCommunityButton } from "@/components/communities/ArchiveCommunityButton";
import {
  COHORTS,
  FACILITATORS,
  LANGUAGES,
  SUBCOUNTIES,
  SUPPORT_CONTACTS,
  getCommunityDetail,
} from "@/lib/demo/communities";

interface EditCommunityPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: EditCommunityPageProps) {
  const { id } = await params;
  return { title: `Edit community · ${id}` };
}

export default async function EditCommunityPage({ params }: EditCommunityPageProps) {
  const { id } = await params;
  // Live mode: editing lives on the community detail page (CommunityActions
  // -> PATCH /admin/communities), not on this demo walkthrough form. One
  // editing surface, real data only.
  if (!DEMO_MODE) redirect(`/communities/${id}`);
  const detail = getCommunityDetail(id);
  if (!detail) notFound();

  const { community } = detail;

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Communities", href: "/communities" },
          { label: community.community_id, href: `/communities/${community.community_id}` },
          { label: "Edit" },
        ]}
      />
      <PageHeader
        title={`Edit community — ${community.display_name}`}
        subtitle="Display name, hierarchy, language, support contact and notes can change. The community code is stable and never changes on rename."
        actions={
          <>
            <Link
              href={`/communities/${community.community_id}`}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
            >
              View community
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
      <CommunityForm
        mode="edit"
        community={community}
        existingCommunityIds={[]}
        existingGroupIds={COHORTS.map((c) => c.group_id)}
        languages={[...LANGUAGES]}
        subcounties={[...SUBCOUNTIES]}
        supportContacts={[...SUPPORT_CONTACTS]}
        facilitators={[...FACILITATORS]}
      />
    </>
  );
}
