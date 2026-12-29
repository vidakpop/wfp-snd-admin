import { FreshnessNote, PageHeader } from "@/components/ui";
import { HelpContractCard } from "@/components/support/HelpContractCard";
import { SupportDirectory } from "@/components/support/SupportDirectory";
import { IncidentQueue } from "@/components/support/IncidentQueue";
import {
  SUPPORT_AS_OF,
  SUPPORT_CONTACTS,
  SUPPORT_INCIDENTS,
} from "@/lib/demo/support";

/**
 * Support contacts & escalation (ticket WFP-42, admin brief §05).
 * Server Component: fixtures come from src/lib/demo/support.ts until the
 * FastAPI backend is connected; only the directory/queue interactions are
 * client-side.
 */
export default function SupportPage() {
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
