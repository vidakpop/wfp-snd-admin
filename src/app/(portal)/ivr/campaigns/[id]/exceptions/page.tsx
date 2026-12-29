import { notFound } from "next/navigation";
import {PageHeader,  Card, CardHeader, FreshnessNote } from "@/components/ui";
import { ExceptionsTable } from "@/components/ivr/ExceptionsTable";
import {
  campaignExceptions,
  DEMO_AS_OF,
  fmtDateTime,
  getCampaign,
} from "@/lib/demo/ivr";
import { LivePending } from "@/components/shell/LivePending";
import { DEMO_MODE } from "@/lib/api";

/**
 * Exceptions (brief §13 IVR exceptions): missing consent or audio, invalid
 * phone, provider failure, excessive retries, callback delay, duplicate
 * candidates and opt-out conflicts — hold dispatch and reconcile.
 */
async function ExceptionsPageDemo({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const campaign = getCampaign(id);
  if (!campaign) notFound();
  const exceptions = campaignExceptions(id);

  return (
    <div className="space-y-4">
      <FreshnessNote asOf={fmtDateTime(DEMO_AS_OF)} />
      <Card>
        <CardHeader
          title="Exceptions"
          description="Hold dispatch and reconcile. Affected records are held; the campaign pauses only operationally (see configuration)."
        />
        <ExceptionsTable exceptions={exceptions} />
      </Card>
      <Card>
        <CardHeader
          title="Handling guidance"
          description="Alerts carry severity, affected record, recommended action and status (brief §13)."
        />
        <ul className="list-disc space-y-1.5 px-5 py-4 pl-9 text-xs leading-relaxed text-muted">
          <li>
            Critical items hold dispatch for the affected record until the
            provider reconciles: missing callbacks and provider send
            failures are technical tickets.
          </li>
          <li>
            Consent-related items never resolve by calling: verify with the
            field team and wait for the consent record to sync. Registration
            and PIN linking are not consent.
          </li>
          <li>
            Opt-out conflicts resolve in favour of the participant: scheduled
            retries are cancelled, the record leaves the queue, and learning
            continues unaffected.
          </li>
          <li>
            Grouped to avoid noise: identical repeated provider signals appear
            once per attempt, with the recommended action attached.
          </li>
        </ul>
      </Card>
    </div>
  );
}

export default function ExceptionsPage(props: Parameters<typeof ExceptionsPageDemo>[0]) {
  if (!DEMO_MODE) {
    return (
      <>
        <PageHeader
          title="IVR exceptions"
          subtitle="Delivery exceptions and retries."
        />
        <LivePending
          title="IVR exceptions"
          service="IVR reconciliation service"
          detail="Exception tracking ships with the IVR reconciliation epic."
          ticket="WFP-48"
        />
      </>
    );
  }
  return ExceptionsPageDemo(props);
}
