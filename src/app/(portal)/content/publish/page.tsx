/**
 * Review & publish route (WFP-43) — /content/publish. Walkthrough screen
 * "Review, approve and publish": a content release is a verified offline
 * package with explicit audience, language and version.
 */
import { PageHeader } from "@/components/ui";
import { PublishWorkflow } from "@/components/content/PublishWorkflow";
import { RELEASE_PACKAGES } from "@/lib/demo/content";
import { LivePending } from "@/components/shell/LivePending";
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

export default function PublishPage(props: Parameters<typeof PublishPageDemo>[0]) {
  if (!DEMO_MODE) {
    return (
      <>
        <PageHeader
          title="Review, approve and publish"
          subtitle="A content release is a verified offline package with explicit audience, language and version. Only authorised publishers release content."
        />
        <LivePending
          title="Review, approve and publish"
          service="Content package registry"
          detail="Publishing signs and registers content package versions. The publish workflow ships with the content service; modules under review (including MIL06, publishable false) stay locked until programme sign-off."
          ticket="WFP-46"
        />
      </>
    );
  }
  return PublishPageDemo(props);
}
