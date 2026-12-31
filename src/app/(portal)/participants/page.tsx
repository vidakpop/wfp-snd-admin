import { Card, FreshnessNote, PageHeader } from "@/components/ui";
import { DEMO_MODE } from "@/lib/api";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { LinkButton } from "@/components/participants/LinkButton";
import { AddParticipantButton } from "@/components/participants/AddParticipantButton";
import { ExportXlsxButton } from "@/components/data/export-xlsx-button";
import { ParticipantRegisterTable } from "@/components/participants/ParticipantRegisterTable";
import { ParticipantsLive } from "@/components/participants/ParticipantsLive";
import {
  AS_OF,
  getParticipants,
  getRegisterSummary,
  MASKED_PHONE,
} from "@/lib/demo/participants";

/**
 * Participant register — the roster across the three audiences with the
 * approved delivery pathways. Live API roster (authed client fetch, 50-row
 * server-side paging) when an API base is configured; deterministic demo
 * registry otherwise — always labelled by the data-source chip.
 */
export default function ParticipantsPage() {
  return (
    <>
      <PageHeader
        title="Participant register"
        subtitle="The participant roster across all cohorts and audiences."
        actions={
          DEMO_MODE ? (
            <LinkButton href="/participants/upload" variant="primary">
              Upload participants
            </LinkButton>
          ) : (
            <>
              <AddParticipantButton />
              <LinkButton href="/participants/upload" variant="secondary">
                Upload participants
              </LinkButton>
              <ExportXlsxButton
                entity="participants"
                fileName="participants-export.xlsx"
              />
            </>
          )
        }
      />

      {DEMO_MODE ? <ParticipantsDemoBody /> : <ParticipantsLive />}
    </>
  );
}

/** Demo registry content — served when no API base is configured. */
function ParticipantsDemoBody() {
  const participants = getParticipants();
  const summary = getRegisterSummary(participants);

  return (
    <>
      <div className="mb-3 flex justify-end">
        <DataSourceChip source="demo" />
      </div>

      <Card className="mb-4 px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Privacy &amp; access
        </p>
        <p className="mt-1.5 text-sm text-teal-dark">
          Participants carry a stable code plus (in this portal only) the
          private name used on roll-call sheets. Phones are masked
          ({MASKED_PHONE}) and restricted to authorised staff; unmasking is
          logged. {summary.total} participants · {summary.active} active ·{" "}
          {summary.consentGranted} with recorded IVR consent ·{" "}
          {summary.phonesLinked} with a linked phone. Learning continues
          without a phone, and consent is never assumed from registration
          or PIN provisioning.
        </p>
      </Card>

      <ParticipantRegisterTable participants={participants} />

      <div className="mt-4">
        <FreshnessNote asOf={AS_OF} />
      </div>
    </>
  );
}
