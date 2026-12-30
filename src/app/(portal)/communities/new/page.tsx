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
        subtitle="Codes are stable and permanent — deletion is guarded and audited, and a community with cohorts or participants cannot be removed until they are."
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
