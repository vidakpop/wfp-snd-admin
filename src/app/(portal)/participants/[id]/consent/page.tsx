import { notFound } from "next/navigation";
import { Card, FreshnessNote, PageHeader } from "@/components/ui";
import { Breadcrumb } from "@/components/participants/Breadcrumb";
import { LinkButton } from "@/components/participants/LinkButton";
import { ConsentActions } from "@/components/participants/ConsentActions";
import { AS_OF, getParticipantProfile } from "@/lib/demo/participants";

/**
 * Participant IVR consent and PIN management — separates voluntary phone
 * linkage and consent from registration and login credentials (walkthrough
 * screen 10). Restricted to authorised programme staff.
 */
export default async function ParticipantConsentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = getParticipantProfile(decodeURIComponent(id));
  if (!profile) notFound();

  const { participant, audit } = profile;

  return (
    <>
      <Breadcrumb
        items={[
          { label: "Participants", href: "/participants" },
          { label: participant.code, href: `/participants/${participant.code}` },
          { label: "Consent" },
        ]}
      />
      <PageHeader
        title="Participant IVR consent and PIN management"
        subtitle="Separate participant login credentials from voluntary phone linkage and consent. Restrict access to authorised programme staff."
        actions={
          <LinkButton href={`/participants/${participant.code}`}>
            Back to profile
          </LinkButton>
        }
      />
      <p className="mb-4 text-lg font-semibold tracking-tight text-foreground">
        {participant.code} • consent and credentials
      </p>

      <Card className="mb-4 border-amber-soft bg-amber-soft/60 px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-amber">
          Restricted access
        </p>
        <p className="mt-1.5 text-sm text-teal-dark">
          Masked phone shown by default. Only authorised staff may modify the
          phone link or provision and reset credentials. Consent changes must
          be auditable and reconciled with queued IVR attempts — PIN values and
          phone numbers are never exported to analytics.
        </p>
      </Card>

      <ConsentActions participant={participant} initialAudit={audit} />

      <div className="mt-4">
        <FreshnessNote asOf={AS_OF} />
      </div>
    </>
  );
}
