import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { CampaignConfigForm } from "@/components/ivr/CampaignConfigForm";
import { AUDIO_ASSETS } from "@/lib/demo/ivr";
import { LivePending } from "@/components/shell/LivePending";
import { DEMO_MODE } from "@/lib/api";

/**
 * New IVR campaign (design p26): select approved jingle/message, trigger
 * rule, language, schedule + contact window, retries and opt-out before any
 * calls are dispatched. Consent is a precondition, not a field.
 */
function NewCampaignPageDemo() {
  return (
    <>
      <nav
        aria-label="Breadcrumb"
        className="mb-3 flex items-center gap-2 text-xs text-muted"
      >
        <Link href="/ivr" className="text-teal hover:underline">
          IVR tracking
        </Link>
        <span aria-hidden>/</span>
        <span aria-current="page" className="font-medium text-teal-dark">
          New campaign
        </span>
      </nav>
      <PageHeader
        title="Configure an IVR campaign"
        subtitle="Select approved audio, trigger rule, language, schedule, retries and opt-out before any calls are dispatched. No dispatch without recorded consent."
      />
      <div className="mt-4">
        <CampaignConfigForm
          mode="create"
          campaign={null}
          audioAssets={AUDIO_ASSETS}
          consentStats={null}
        />
      </div>
    </>
  );
}

export default function NewCampaignPage() {
  if (!DEMO_MODE) {
    return (
      <>
        <PageHeader
          title="Configure an IVR campaign"
          subtitle="Select approved audio, trigger rule, language, schedule, retries and opt-out before any calls are dispatched. No dispatch without recorded consent."
        />
        <LivePending
          title="IVR campaign setup"
          service="IVR reconciliation service"
          detail="Campaigns are configured against approved audio and consent rules once the IVR reconciliation service ships."
          ticket="WFP-48"
        />
      </>
    );
  }
  return NewCampaignPageDemo();
}
