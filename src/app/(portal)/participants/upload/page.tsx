import { FreshnessNote, PageHeader } from "@/components/ui";
import { Breadcrumb } from "@/components/participants/Breadcrumb";
import { LinkButton } from "@/components/participants/LinkButton";
import { BulkUploadWizard } from "@/components/participants/BulkUploadWizard";
import {
  AS_OF,
  getImportHistory,
  getParticipants,
} from "@/lib/demo/participants";

/**
 * Bulk participant upload — validate an approved CSV/XLSX roster, preview it,
 * and commit transactionally after an explicit dry-run confirmation
 * (walkthrough screen 08, admin brief §04 import workflow).
 */
export default function UploadParticipantsPage() {
  const participants = getParticipants();
  const history = getImportHistory();

  return (
    <>
      <Breadcrumb
        items={[
          { label: "Participants", href: "/participants" },
          { label: "Import participants" },
        ]}
      />
      <PageHeader
        title="Bulk participant upload"
        subtitle="Preview and validate an approved CSV/XLSX roster before committing records or publishing to tablets."
        actions={<LinkButton href="/participants">Participant register</LinkButton>}
      />

      <BulkUploadWizard participants={participants} initialHistory={history} />

      <div className="mt-4">
        <FreshnessNote asOf={AS_OF} />
      </div>
    </>
  );
}
