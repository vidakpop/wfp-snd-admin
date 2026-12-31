/**
 * Review & publish route (WFP-43), /content/publish. Walkthrough screen
 * "Review, approve and publish": a content release is a verified offline
 * package with explicit audience, language and version.
 *
 * Live mode: the real publish board from the content registry, modules
 * grouped by their pipeline stage (GET /admin/modules) with the per-
 * module publish action (POST /admin/modules/{code}/publish) and the
 * server's preconditions surfaced honestly.
 */
import { PageHeader } from "@/components/ui";
import { PublishWorkflow } from "@/components/content/PublishWorkflow";
import { PublishBoardLive } from "@/components/content/PublishBoardLive";
import { RELEASE_PACKAGES } from "@/lib/demo/content";
import { DEMO_MODE } from "@/lib/api";

async function PublishPageDemo({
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

export default async function PublishPage(props: {
  searchParams: Promise<{ pkg?: string; module?: string }>;
}) {
  if (!DEMO_MODE) {
    const sp = await props.searchParams;
    return (
      <>
        <PageHeader
          title="Review, approve and publish"
          subtitle="A content release is a verified offline package with explicit audience, language and version. Only authorised publishers release content."
        />
        <PublishBoardLive focusModule={sp.module} />
      </>
    );
  }
  return PublishPageDemo(props);
}
