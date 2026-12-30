/**
 * Media library route (WFP-43) — /content/assets. Walkthrough screen
 * "Media upload and asset library": versioned videos, read-aloud clips,
 * images, jingles, captions and game assets for offline packages.
 *
 * Live mode (WFP-EP-1 "Asset upload UI"): the body is the content
 * registry's asset library — the ADMIN-only upload card (POST
 * /admin/modules/{code}/assets/upload) and the registered-asset table
 * (GET /admin/assets, both roles). ?module= deep-links from a module's
 * detail page and prefills the upload's module select.
 */
import { PageHeader } from "@/components/ui";
import { AssetLibrary } from "@/components/content/AssetLibrary";
import { AssetUploadForm } from "@/components/content/AssetUploadForm";
import { CONTENT_AS_OF, CONTENT_ASSETS, getModule } from "@/lib/demo/content";
import { AssetsLive } from "@/components/content/AssetsLive";
import { DEMO_MODE } from "@/lib/api";

async function AssetsPageDemo({
  searchParams,
}: {
  searchParams: Promise<{ module?: string; key?: string }>;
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

export default async function AssetsPage(
  props: Parameters<typeof AssetsPageDemo>[0],
) {
  if (!DEMO_MODE) {
    const sp = await props.searchParams;
    const initialModule =
      typeof sp.module === "string" && sp.module.length > 0
        ? sp.module
        : null;
    // Canonical slot key deep-linked from a module's session screen —
    // the upload form prefills it (grammar-checked client-side too).
    const initialKey =
      typeof sp.key === "string" && sp.key.length > 0 ? sp.key : null;
    return (
      <>
        <PageHeader
          title="Media library"
          subtitle="Upload audio, video, image and document assets against curriculum modules — Samburu and Swahili versions, integrity-pinned by SHA-256 in the content registry."
        />
        <AssetsLive initialModule={initialModule} initialKey={initialKey} />
      </>
    );
  }
  return AssetsPageDemo(props);
}
