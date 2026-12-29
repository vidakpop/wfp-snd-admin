/**
 * Review & publish route (WFP-43) — /content/publish. Walkthrough screen
 * "Review, approve and publish": a content release is a verified offline
 * package with explicit audience, language and version.
 */
import { PageHeader } from "@/components/ui";
import { PublishWorkflow } from "@/components/content/PublishWorkflow";
import { RELEASE_PACKAGES } from "@/lib/demo/content";

export default async function PublishPage({
  searchParams,
}: {
  searchParams: Promise<{ pkg?: string }>;
}) {
  const sp = await searchParams;

  return (
    <>
      <PageHeader
        title="Review, approve and publish"
        subtitle="A content release is a verified offline package with explicit audience, language and version. Only authorised publishers release content."
        actions={
          <span className="text-xs text-muted">
            {RELEASE_PACKAGES.length} packages in the pipeline · internal staff only
          </span>
        }
      />
      <PublishWorkflow packages={RELEASE_PACKAGES} initialPkgId={sp.pkg ?? null} />
    </>
  );
}
