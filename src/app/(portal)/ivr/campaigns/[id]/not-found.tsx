import { EmptyState } from "@/components/ui";
import { LinkButton } from "@/components/ivr/LinkButton";

/** Campaign 404 boundary for /ivr/campaigns/[id] and its sub-sections. */
export default function CampaignNotFound() {
  return (
    <EmptyState
      title="Campaign not found"
      description="This campaign ID does not exist in the demo environment. Check the ID on the IVR tracking dashboard."
      action={
        <LinkButton href="/ivr" variant="secondary">
          Back to IVR tracking
        </LinkButton>
      }
    />
  );
}
