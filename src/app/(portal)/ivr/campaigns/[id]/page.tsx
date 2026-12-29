import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { CampaignConfigForm } from "@/components/ivr/CampaignConfigForm";
import {
  AUDIO_ASSETS,
  campaignKpis,
  fmtDate,
  fmtDateTime,
  getCampaign,
} from "@/lib/demo/ivr";
import { LivePending } from "@/components/shell/LivePending";
import { DEMO_MODE } from "@/lib/api";

/**
 * Campaign overview — configuration page (design p26, brief §11): audio
 * selection, trigger rule, language, schedule + contact window, retry
 * interval/max, opt-out handling, and the test & approval gates. No
 * dispatch without consent: the precondition is explicit.
 */
async function CampaignOverviewPageDemo({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const campaign = getCampaign(id);
  if (!campaign) notFound();

  const kpis = campaignKpis(id);

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted">
        Configuration last updated{" "}
        <span className="font-medium text-teal-dark">
          {fmtDateTime(campaign.updatedAt)}
        </span>{" "}
        (EAT) · created {fmtDate(campaign.createdAt)} ·{" "}
        {campaign.groups.map((g) => `${g.id} (${g.community})`).join(" · ")}
      </p>
      {campaign.summary ? (
        <div className="rounded-xl border border-border bg-sky-soft px-5 py-3 text-xs leading-relaxed text-sky">
          {campaign.summary}
        </div>
      ) : null}
      <CampaignConfigForm
        mode="edit"
        campaign={campaign}
        audioAssets={AUDIO_ASSETS}
        consentStats={
          kpis.hasData
            ? {
                eligible: kpis.eligible,
                withdrawn: kpis.optedOut,
                noConsent: kpis.noConsent,
                milestoneSynced: kpis.milestoneSynced,
              }
            : null
        }
      />
    </div>
  );
}

export default function CampaignOverviewPage(props: Parameters<typeof CampaignOverviewPageDemo>[0]) {
  if (!DEMO_MODE) {
    return (
      <>
        <PageHeader
          title="IVR campaign"
          subtitle="Campaign reach, attempts and exceptions."
        />
        <LivePending
          title="IVR campaign"
          service="IVR reconciliation service"
          detail="Campaign monitoring ships with the IVR reconciliation epic."
          ticket="WFP-48"
        />
      </>
    );
  }
  return CampaignOverviewPageDemo(props);
}
