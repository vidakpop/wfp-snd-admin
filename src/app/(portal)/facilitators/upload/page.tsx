/**
 * Bulk facilitator upload (walkthrough: "Bulk facilitator upload").
 * Server component; the wizard itself is a feature-local client island.
 */
import Link from "next/link";
import { Badge, PageHeader } from "@/components/ui";
import { UploadWizard } from "@/components/facilitators/upload-wizard";
import { DEMO_MODE } from "@/lib/api";
import {
  COMMUNITIES,
  FACILITATOR_DEVICES,
  GROUPS,
  fetchFacilitators,
} from "@/lib/demo/facilitators";

export const metadata = { title: "Bulk facilitator upload — WFP SND admin" };

export default async function FacilitatorUploadPage() {
  const facilitators = await fetchFacilitators();

  return (
    <>
      <nav
        aria-label="Breadcrumb"
        className="mb-3 flex items-center gap-2 text-xs text-muted"
      >
        <Link href="/facilitators" className="transition-colors hover:text-teal">
          Facilitators
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-teal-dark">Upload</span>
      </nav>

      <PageHeader
        title="Bulk facilitator upload"
        subtitle="Validate the roster of authorised facilitators, language skills and community/group assignments before account provisioning."
        actions={
          <Link
            href="/facilitators"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
          >
            Back to facilitators
          </Link>
        }
      />

      {DEMO_MODE ? (
        <p className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted">
          <Badge tone="sky">Demo mode</Badge>
          Validation runs in the browser against the bundled reference data
          (groups, communities, languages, device ownership). The connected import
          service performs the same checks transactionally on publish.
        </p>
      ) : null}

      <UploadWizard
        reference={{
          facilitators,
          groups: GROUPS,
          communities: COMMUNITIES,
          devices: FACILITATOR_DEVICES,
        }}
      />
    </>
  );
}
