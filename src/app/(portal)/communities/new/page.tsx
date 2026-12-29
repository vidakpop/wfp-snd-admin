import { DEMO_MODE } from "@/lib/api";
import { NewCommunityLive } from "@/components/communities/NewCommunityLive";
import { PageHeader } from "@/components/ui";
import { Breadcrumbs } from "@/components/communities/Breadcrumbs";
import { CommunityForm } from "@/components/communities/CommunityForm";
import {
  COHORTS,
  COMMUNITIES,
  FACILITATORS,
  LANGUAGES,
  SUBCOUNTIES,
  SUPPORT_CONTACTS,
} from "@/lib/demo/communities";

export const metadata = { title: "New community" };

export default function NewCommunityPage() {
  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Communities", href: "/communities" },
          { label: "New" },
        ]}
      />
      <PageHeader
        title="New community & cohort"
        subtitle="Use structured forms rather than free-text mapping. IDs remain stable even when names or assignments change; communities are archived, never deleted."
      />
      {DEMO_MODE ? (
        <CommunityForm
          mode="create"
          existingCommunityIds={COMMUNITIES.map((c) => c.community_id)}
          existingGroupIds={COHORTS.map((c) => c.group_id)}
          languages={[...LANGUAGES]}
          subcounties={[...SUBCOUNTIES]}
          supportContacts={[...SUPPORT_CONTACTS]}
          facilitators={[...FACILITATORS]}
        />
      ) : (
        <NewCommunityLive />
      )}
    </>
  );
}
