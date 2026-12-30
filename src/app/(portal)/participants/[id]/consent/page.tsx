import { notFound } from "next/navigation";
import { DEMO_MODE } from "@/lib/api";
import { ConsentLive } from "@/components/participants/ConsentLive";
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
  const code = decodeURIComponent(id);
  // Live mode: the REAL participant's consent record with the audited
  // record/withdraw endpoint - never the demo walkthrough's fabricated
  // state. Phone/PIN management stays out until its backend service
  // exists (never fabricated).
  if (!DEMO_MODE) {
    return (
      <>
        <Breadcrumb
          items={[
            { label: "Participants", href: "/participants" },
            { label: code, href: `/participants/${code}` },
            { label: "Consent" },
          ]}
        />
        <PageHeader
          title="Participant IVR consent"
          subtitle="Voluntary consent recorded separately from registration — every change is audited with the acting staff account."
          actions={
            <LinkButton href={`/participants/${code}`}>Back to profile</LinkButton>
          }
        />
        <p className="mb-4 text-lg font-semibold tracking-tight text-foreground">
          {code} • consent
        </p>
        <ConsentLive participantCode={code} />
      </>
    );
  }
  const profile = getParticipantProfile(code);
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
