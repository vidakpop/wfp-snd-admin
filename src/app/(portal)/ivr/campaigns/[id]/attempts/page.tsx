import { notFound } from "next/navigation";
import {PageHeader,  Card, CardHeader, FreshnessNote } from "@/components/ui";
import { AttemptHistory } from "@/components/ivr/AttemptHistory";
import type { ConsentView } from "@/components/ivr/AttemptHistory";
import {
  attemptsFor,
  DEMO_AS_OF,
  eligibilityFor,
  fmtDateTime,
  getCampaign,
} from "@/lib/demo/ivr";
import { LivePending } from "@/components/shell/LivePending";
import { DEMO_MODE } from "@/lib/api";

/**
 * Attempt history (design p27, brief §11 delivery records): unique attempt
 * ID, message version, eligible participant code, attempt ordinal,
 * scheduled/sent/connected/end timestamps, provider status, duration
 * listened, keypress outcome, failure reason — with a consent-state column
 * showing withdraw effects.
 */
async function AttemptHistoryPageDemo({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const campaign = getCampaign(id);
  if (!campaign) notFound();

  const attempts = attemptsFor(id);
  const consentByCode: Record<string, ConsentView> = {};
  for (const r of eligibilityFor(id)) {
    consentByCode[r.participantCode] = {
      state: r.consentState,
      withdrawnAt: r.withdrawnAt,
      withdrawalChannel: r.withdrawalChannel,
      consentNote: r.consentNote,
      msisdnMasked: r.msisdnMasked,
    };
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold tracking-tight text-foreground">
        Campaign delivery and attempt history
      </h2>
      <p className="text-sm text-muted-foreground">
        Follow the lifecycle from eligible record to individual provider
        attempt; preserve privacy and stop dispatch on withdrawal.
      </p>
      <FreshnessNote asOf={fmtDateTime(DEMO_AS_OF)} />
      <Card>
        <CardHeader
          title="Provider signals & attribution"
          description="How to read the provider records below."
        />
        <ul className="list-disc space-y-1.5 px-5 py-4 pl-9 text-xs leading-relaxed text-muted">
          <li>
            Provider outcomes are distinct from tablet events. Unknown status
            (missing callback) is not failure, and queued at the provider is
            not dialled.
          </li>
          <li>
            Connected calls are a delivery proxy: a shared phone may be
            answered by another household member. Treat answered or listened
            calls as delivery indicators, not verified individual
            comprehension.
          </li>
          <li>
            Timestamps are EAT (UTC+3). Attempts appear only after the
            provider dispatch log reconciles through the callback cut-off
            shown above.
          </li>
        </ul>
      </Card>
      <AttemptHistory
        retryMax={campaign.retryMax}
        attempts={attempts}
        consentByCode={consentByCode}
      />
    </div>
  );
}

export default function AttemptHistoryPage(props: Parameters<typeof AttemptHistoryPageDemo>[0]) {
  if (!DEMO_MODE) {
    return (
      <>
        <PageHeader
          title="IVR attempts"
          subtitle="Per-call attempt history."
        />
        <LivePending
          title="IVR attempts"
          service="IVR reconciliation service"
          detail="Attempt history ships with the IVR reconciliation epic."
          ticket="WFP-48"
        />
      </>
    );
  }
  return AttemptHistoryPageDemo(props);
}
