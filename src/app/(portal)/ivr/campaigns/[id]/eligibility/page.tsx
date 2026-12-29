import {PageHeader,  Card, CardHeader, FreshnessNote } from "@/components/ui";
import { EligibilityTable } from "@/components/ivr/EligibilityTable";
import {
  DEMO_AS_OF,
  eligibilityFor,
  fmtDateTime,
  getCampaign,
} from "@/lib/demo/ivr";
import { notFound } from "next/navigation";
import { LivePending } from "@/components/shell/LivePending";
import { DEMO_MODE } from "@/lib/api";

/**
 * Eligibility (design p27 tab, brief §11): milestone records with consent
 * state, phone link and dispatch state. Offline-specific logic is stated
 * explicitly: eligibility is evaluated only after event + consent sync;
 * withdrawal stops future calls.
 */
async function EligibilityPageDemo({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const campaign = getCampaign(id);
  if (!campaign) notFound();
  const records = eligibilityFor(id);

  return (
    <div className="space-y-4">
      <FreshnessNote asOf={fmtDateTime(DEMO_AS_OF)} />
      <Card>
        <CardHeader
          title="Offline eligibility rules"
          description="Evaluated only after event + consent sync — never on presumed activity."
        />
        <ul className="list-disc space-y-1.5 px-5 py-4 pl-9 text-xs leading-relaxed text-muted">
          <li>
            Eligibility is evaluated only after the qualifying event{" "}
            <em>and</em> the consent state have successfully synced. A
            milestone recorded on a tablet that has not synced is not yet
            visible here.
          </li>
          <li>
            On reconnect, stale and duplicate calls are avoided: eligibility
            is re-evaluated at dispatch time, inside the approved campaign
            window, against the latest consent state.
          </li>
          <li>
            Withdrawals stop future calls and remove the record from the
            queue; pending withdrawals sync promptly. No learning penalty —
            participants learn without providing a phone.
          </li>
          <li>
            A shared household phone is flagged, not rejected; it is answered
            by whoever picks up, so connected calls are delivery indicators
            only.
          </li>
        </ul>
      </Card>
      <Card>
        <CardHeader
          title="Eligible records"
          description="Synced milestone records for this campaign, with consent evaluation at dispatch. Codes only — never names; numbers stay masked."
        />
        <EligibilityTable campaign={campaign} records={records} />
      </Card>
    </div>
  );
}

export default function EligibilityPage(props: Parameters<typeof EligibilityPageDemo>[0]) {
  if (!DEMO_MODE) {
    return (
      <>
        <PageHeader
          title="IVR eligibility"
          subtitle="Eligibility and pacing queue."
        />
        <LivePending
          title="IVR eligibility"
          service="IVR reconciliation service"
          detail="Eligibility queues ship with the IVR reconciliation epic."
          ticket="WFP-48"
        />
      </>
    );
  }
  return EligibilityPageDemo(props);
}
