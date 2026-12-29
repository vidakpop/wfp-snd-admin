/**
 * Media library route (WFP-43) — /content/assets. Walkthrough screen
 * "Media upload and asset library": versioned videos, read-aloud clips,
 * images, jingles, captions and game assets for offline packages.
 */
import { PageHeader } from "@/components/ui";
import { AssetLibrary } from "@/components/content/AssetLibrary";
import { AssetUploadForm } from "@/components/content/AssetUploadForm";
import { CONTENT_AS_OF, CONTENT_ASSETS, getModule } from "@/lib/demo/content";
import { LivePending } from "@/components/shell/LivePending";
import { DEMO_MODE } from "@/lib/api";

async function AssetsPageDemo({
  searchParams,
}: {
  searchParams: Promise<{ module?: string }>;
}) {
  const sp = await searchParams;
  const initialModule = sp.module && getModule(sp.module) ? sp.module : null;

  return (
    <>
      <PageHeader
        title="Media library"
        subtitle="Upload versioned videos, read-aloud clips, images, jingles, captions and game assets for offline packages."
        actions={
          <span className="text-xs text-muted">
            {CONTENT_ASSETS.length} assets · catalogue as of{" "}
            <span className="font-medium text-teal-dark">{CONTENT_AS_OF}</span>
          </span>
        }
      />

      <div className="space-y-6">
        <AssetLibrary assets={CONTENT_ASSETS} initialModule={initialModule} />
        <AssetUploadForm initialModule={initialModule} />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-border bg-white px-5 py-4 shadow-[0_1px_2px_rgba(36,59,53,0.05)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Versioning
            </p>
            <p className="mt-2 text-sm leading-relaxed text-teal-dark">
              Replacing an asset creates a new version; old reports retain
              original references.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-white px-5 py-4 shadow-[0_1px_2px_rgba(36,59,53,0.05)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Offline formats
            </p>
            <p className="mt-2 text-sm leading-relaxed text-teal-dark">
              Store optimised local playback formats; no external streaming
              dependencies. Illustrative sizes — limits set after target-tablet
              testing.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-white px-5 py-4 shadow-[0_1px_2px_rgba(36,59,53,0.05)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Approval gate
            </p>
            <p className="mt-2 text-sm leading-relaxed text-teal-dark">
              Asset status must be approved before module publish; jingles ship
              as standalone .wav masters (≤55s, IVR-ready at export).
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

export default function AssetsPage(props: Parameters<typeof AssetsPageDemo>[0]) {
  if (!DEMO_MODE) {
    return (
      <>
        <PageHeader
          title="Media library"
          subtitle="Upload versioned videos, read-aloud clips, images, jingles, captions and game assets for offline packages."
        />
        <LivePending
          title="Media library"
          service="Content registry asset API"
          detail="Modules and assets are now managed in the content registry — each module's page lists its registered assets. The asset upload UI ships next."
          ticket="WFP-EP-1"
        />
      </>
    );
  }
  return AssetsPageDemo(props);
}
