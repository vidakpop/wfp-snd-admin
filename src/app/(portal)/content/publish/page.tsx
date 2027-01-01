/**
 * Review & publish route (WFP-43), /content/publish. Walkthrough screen
 * "Review, approve and publish": a content release is a verified offline
 * package with explicit audience, language and version.
 */
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { PublishWorkflow } from "@/components/content/PublishWorkflow";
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

/** Live: publishing happens in the module, over the content it checks. */
export default async function PublishPage(props: {
  searchParams: Promise<{ pkg?: string; module?: string }>;
}) {
  if (!DEMO_MODE) {
    const sp = await props.searchParams;
    redirect(
      sp.module ? `/content/${encodeURIComponent(sp.module)}?check=1` : "/content?stage=review",
    );
  }
  return PublishPageDemo(props);
}
