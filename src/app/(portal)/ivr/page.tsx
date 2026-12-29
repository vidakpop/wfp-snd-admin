import { FreshnessNote, PageHeader } from "@/components/ui";
import { IvrDashboard } from "@/components/ivr/IvrDashboard";
import { LinkButton } from "@/components/ivr/LinkButton";
import {
  ATTEMPTS,
  CAMPAIGNS,
  DEMO_AS_OF,
  ELIGIBILITY,
  LANGUAGE_NAMES,
  PROVIDER_AS_OF,
  fmtDateTime,
  triggerRuleLabel,
  type KpiAttempt,
  type KpiRecord,
} from "@/lib/demo/ivr";
import { LivePending } from "@/components/shell/LivePending";
import { DEMO_MODE } from "@/lib/api";

/**
 * IVR tracking dashboard (design p25, brief §11): consented follow-up calls,
 * reach and delivery exceptions — after tablet activity has successfully
 * synced. Draft campaigns show "—" (no eligibility evaluation), never zero.
 */
function IvrPageDemo() {
  const campaigns = CAMPAIGNS.map((c) => ({
    id: c.id,
    name: c.name,
    moduleId: c.moduleId,
    moduleVersion: c.moduleVersion,
    jingleId: c.jingleId,
    languageId: c.languageId,
    languageName: LANGUAGE_NAMES[c.languageId] ?? c.languageId,
    triggerRule: triggerRuleLabel(c.triggerRuleId),
    contactWindowStart: c.contactWindowStart,
    contactWindowEnd: c.contactWindowEnd,
    activeDays: c.activeDays,
    retryMax: c.retryMax,
    retryIntervalHours: c.retryIntervalHours,
    status: c.status,
  }));
  const records: KpiRecord[] = ELIGIBILITY.map((r) => ({
    campaignId: r.campaignId,
    participantCode: r.participantCode,
    consentState: r.consentState,
  }));
  const attempts: KpiAttempt[] = ATTEMPTS.map((a) => ({
    campaignId: a.campaignId,
    participantCode: a.participantCode,
    attemptOrdinal: a.attemptOrdinal,
    sentAt: a.sentAt,
    providerStatus: a.providerStatus,
    durationListenedSec: a.durationListenedSec,
  }));

  return (
    <>
      <PageHeader
        title="IVR tracking dashboard"
        subtitle="Track consented follow-up calls, reach and delivery exceptions, after tablet activity has successfully synced."
        actions={<LinkButton href="/ivr/campaigns/new">New campaign</LinkButton>}
      />
      <div className="mb-6 space-y-1">
        <FreshnessNote asOf={fmtDateTime(DEMO_AS_OF)} />
        <p className="text-xs text-muted">
          Provider callback reconciliation through{" "}
          <span className="font-medium text-teal-dark">
            {fmtDateTime(PROVIDER_AS_OF)}
          </span>{" "}
          (EAT) — dispatches without an outcome callback appear as Unknown.
          Internal staff only; participant contact details are never exposed.
        </p>
      </div>
      <IvrDashboard
        campaigns={campaigns}
        records={records}
        attempts={attempts}
      />
    </>
  );
}

export default function IvrPage() {
  if (!DEMO_MODE) {
    return (
      <>
        <PageHeader
          title="IVR tracking dashboard"
          subtitle="Track consented follow-up calls, reach and delivery exceptions, after tablet activity has successfully synced."
        />
        <LivePending
          title="IVR tracking dashboard"
          service="IVR reconciliation service"
          detail="Call tracking reconciles Safaricom usage exports against consented participants through the IVR ingestion endpoints. The campaigns dashboard ships with the IVR reconciliation epic."
          ticket="WFP-48"
        />
      </>
    );
  }
  return IvrPageDemo();
}
