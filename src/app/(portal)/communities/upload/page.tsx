import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { DEMO_MODE } from "@/lib/api";
import { Breadcrumbs } from "@/components/communities/Breadcrumbs";
import { BulkImportWizard } from "@/components/communities/BulkImportWizard";

/**
 * Bulk community import — live wizard over POST /admin/communities/bulk
 * (create-only, per-row results). The import writes to the real admin
 * API, so the page is honest in demo mode: the wizard does not run
 * against fabricated fixtures.
 */
export const metadata = { title: "Import communities · WFP SND admin" };

export default function UploadCommunitiesPage() {
  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Communities", href: "/communities" },
          { label: "Import communities" },
        ]}
      />
      <PageHeader
        title="Bulk community import"
        subtitle="Import communities from a CSV file — every row is reported individually with the server's own reason."
      />
      {DEMO_MODE ? (
        <Card>
          <CardHeader
            title="Live feature"
            description="Bulk import writes to the admin API (POST /admin/communities/bulk) — it is available when the portal runs against the live backend."
          />
          <EmptyState
            title="Bulk import needs the live API"
            description="Configure NEXT_PUBLIC_API_BASE_URL and sign in with an admin account to import communities from CSV. The demo registry is read-only."
          />
        </Card>
      ) : (
        <BulkImportWizard />
      )}
    </>
  );
}
