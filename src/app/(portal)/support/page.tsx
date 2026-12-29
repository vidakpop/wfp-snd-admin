import { FreshnessNote, PageHeader } from "@/components/ui";
import { HelpContractCard } from "@/components/support/HelpContractCard";
import { SupportDirectory } from "@/components/support/SupportDirectory";
import { IncidentQueue } from "@/components/support/IncidentQueue";
import {
  SUPPORT_AS_OF,
  SUPPORT_CONTACTS,
  SUPPORT_INCIDENTS,
} from "@/lib/demo/support";
import { LivePending } from "@/components/shell/LivePending";
import { DEMO_MODE } from "@/lib/api";

/**
 * Support contacts & escalation (ticket WFP-42, admin brief §05).
 * Server Component: fixtures come from src/lib/demo/support.ts until the
 * FastAPI backend is connected; only the directory/queue interactions are
 * client-side.
 */
function SupportPageDemo() {
  return (
    <>
      <PageHeader
        title="Support contacts and escalation"
        subtitle="Maintain the offline help directory for community-specific and programme-wide support, and triage the admin support queue."
      />
      <div className="space-y-6">
        <FreshnessNote asOf={SUPPORT_AS_OF} />
        <HelpContractCard />
        <SupportDirectory initialContacts={SUPPORT_CONTACTS} />
        <IncidentQueue initialIncidents={SUPPORT_INCIDENTS} />
      </div>
    </>
  );
}

export default function SupportPage() {
  if (!DEMO_MODE) {
    return (
      <>
        <PageHeader
          title="Support contacts and escalation"
          subtitle="Maintain the offline help directory for community-specific and programme-wide support, and triage the admin support queue."
        />
        <LivePending
          title="Support contacts"
          service="Support directory service"
          detail="Support contacts are maintained by SND programme staff through the support directory service. The bundled directory entries are walkthrough fixtures and are not shown in connected deployments."
          ticket="WFP-49"
        />
      </>
    );
  }
  return SupportPageDemo();
}
