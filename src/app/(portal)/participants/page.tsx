import { Card, FreshnessNote, PageHeader } from "@/components/ui";
import { LinkButton } from "@/components/participants/LinkButton";
import { ParticipantRegisterTable } from "@/components/participants/ParticipantRegisterTable";
import {
  AS_OF,
  getParticipants,
  getRegisterSummary,
  MASKED_PHONE,
} from "@/lib/demo/participants";

/**
 * Participant register — coded roster across the three audiences with the
 * approved delivery pathways. Registration, PIN credentials and IVR consent
 * are deliberately separate concerns (admin brief §04).
 */
export default function ParticipantsPage() {
  const participants = getParticipants();
  const summary = getRegisterSummary(participants);

  return (
    <>
      <PageHeader
        title="Participant register"
        subtitle="Manage coded participant profiles across the three audience types and approved delivery pathways."
        actions={
          <LinkButton href="/participants/upload" variant="primary">
            Upload participants
          </LinkButton>
        }
      />

      <Card className="mb-4 px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Privacy &amp; access
        </p>
        <p className="mt-1.5 text-sm text-teal-dark">
          Participants are identified by opaque codes only — no names are
          stored. Phones are masked ({MASKED_PHONE}) and restricted to
          authorised staff; unmasking is logged. {summary.total} coded
          participants · {summary.active} active · {summary.consentGranted}{" "}
          with recorded IVR consent · {summary.phonesLinked} with a linked
          phone. Learning continues without a phone, and consent is never
          assumed from registration or PIN provisioning.
        </p>
      </Card>

      <ParticipantRegisterTable participants={participants} />

      <div className="mt-4">
        <FreshnessNote asOf={AS_OF} />
      </div>
    </>
  );
}
