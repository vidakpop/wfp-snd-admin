"use client";

/**
 * Module detail — LIVE body (GET /admin/modules/{code}). Every role sees
 * the registry truth: header, lifecycle facts and the module's registered
 * assets. ADMIN sessions additionally get the registry's write controls,
 * each through useAdminMutation with honest busy/error states and a
 * reload so the page always shows what the registry believes:
 *   - status transitions (PATCH, ConfirmDialog): draft → In review, and
 *     retiring. review → published is NOT offered as a raw PATCH — that
 *     would mark a module published without minting its content package;
 *     the sanctioned path is the Publish package action (POST /publish).
 *   - the publishable sign-off toggle (PATCH; MIL06 is refused by the
 *     server with 422 — surfaced verbatim in the alert).
 *   - "Publish package" (POST /publish), enabled only when the server's
 *     preconditions hold (In review + publishable + ≥1 asset); otherwise
 *     it is disabled with the missing preconditions spelled out.
 *
 * The governance gate is never detected client-side: a 422 from a
 * publishing step keeps the server's own detail on screen as the
 * "Governance gate" note (e.g. MIL06 → "MIL06 stays locked until
 * programme sign-off"). No module code is special-cased here.
 */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
  PageHeader,
} from "@/components/ui";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { DetailSkeleton } from "@/components/data/skeleton";
import { LoadErrorBanner } from "@/components/administration/LoadErrorBanner";
import { NotFoundPanel } from "@/components/data/error-retry";
import { useAdminMutation } from "@/components/data/use-admin-mutation";
import { useLiveResource } from "@/components/data/use-live-resource";
import { formatEatDateTime } from "@/components/data/format";
import {
  ApiError,
  getModule,
  patchModule,
  publishModule,
  type ModuleAsset,
  type ModuleDetail,
  type ModuleStatus,
  type PublishResult,
} from "@/lib/api";
import { useSession } from "@/lib/auth/session";
import {
  ModuleStatusBadge,
  PublishableBadge,
  audienceLabel,
  formatAssetDuration,
  formatAssetSize,
  languageLabel,
  publishBlockers,
  shortSha,
} from "@/components/content/module-meta";
import { getModuleGames, type ModuleGameOut } from "@/lib/api";

const linkButtonClass =
  "inline-flex items-center rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft";

/** Status writes offered in the UI (see header comment for why published
 * is not among them). */
type PendingStatus = Extract<ModuleStatus, "review" | "retired">;

export function ModuleDetailLive({ moduleCode }: { moduleCode: string }) {
  const { user } = useSession();
  const isAdmin = user.role === "ADMIN";
  const resource = useLiveResource(() => getModule(moduleCode));

  // A failed refetch after a mutation drops data to null and shows the
  // honest error banner — the page never keeps showing stale registry
  // state as if it were current.
  if (resource.phase === "error" && resource.error !== null) {
    if (resource.error.isNotFound) {
      return (
        <NotFoundPanel code={moduleCode} label="module" backHref="/content" />
      );
    }
    return (
      <>
        <PageHeader
          title="Module detail"
          subtitle="Registry state for one curriculum module."
        />
        <LoadErrorBanner
          label="The module"
          error={resource.error}
          onRetry={resource.retry}
        />
      </>
    );
  }

  // The initial load shows the honest skeleton. A mutation refresh keeps
  // the current data on screen (useLiveResource holds it) while the
  // fresh registry state arrives.
  if (resource.data === null) {
    return (
      <>
        <div className="mb-3 flex justify-end">
          <DataSourceChip source="connecting" />
        </div>
        <DetailSkeleton />
      </>
    );
  }

  return (
    <>
      <div className="mb-3 flex justify-end">
        <DataSourceChip source="live" />
      </div>
      <ModuleDetailView
        module={resource.data}
        isAdmin={isAdmin}
        onRefresh={resource.reload}
      />
    </>
  );
}

function ModuleDetailView({
  module,
  isAdmin,
  onRefresh,
}: {
  module: ModuleDetail;
  isAdmin: boolean;
  onRefresh: () => void;
}) {
  return (
    <>
      <nav
        className="mb-2 flex flex-wrap items-center gap-1.5 text-xs text-muted"
        aria-label="Breadcrumb"
      >
        <Link href="/content" className="hover:text-teal">
          Course content
        </Link>
        <span aria-hidden="true">/</span>
        <span>{audienceLabel(module.audience_track)}</span>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{module.module_code}</span>
      </nav>

      <PageHeader
        title={module.title}
        subtitle={`${module.module_code} · ${audienceLabel(module.audience_track)} · module ${module.module_order} in the sequence`}
        actions={
          <>
            <Link href="/content" className={linkButtonClass}>
              Back to library
            </Link>
            <Link href="/content/publish" className={linkButtonClass}>
              Review &amp; publish
            </Link>
          </>
        }
      />

      <div className="-mt-4 mb-4 flex flex-wrap items-center gap-2">
        <ModuleStatusBadge status={module.status} />
        <PublishableBadge publishable={module.publishable} />
        <Badge tone="sky">{audienceLabel(module.audience_track)}</Badge>
      </div>

      <p className="mb-6 max-w-3xl text-xs text-muted">
        Registry view of one curriculum module. Screen-sequence editing and
        game authoring are not part of the registry API yet — this page
        shows the module&apos;s registry state and its publishing controls.
      </p>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Module configuration
          </p>
          <dl className="mt-3 space-y-2 text-sm">
            <Row label="Module code">
              <span className="font-mono text-teal-dark">
                {module.module_code}
              </span>
            </Row>
            <Row label="Audience">
              {audienceLabel(module.audience_track)}
            </Row>
            <Row label="Order in sequence">#{module.module_order}</Row>
            <Row label="Status">
              <ModuleStatusBadge status={module.status} />
            </Row>
            <Row label="Publishable">
              <PublishableBadge publishable={module.publishable} />
            </Row>
          </dl>
        </Card>

        <Card className="px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Registry record
          </p>
          <dl className="mt-3 space-y-2 text-sm">
            <Row label="Registered assets">{module.assets.length}</Row>
            <Row label="Languages">
              {module.assets.length === 0 ? (
                <span className="text-muted">—</span>
              ) : (
                <span>
                  {[...new Set(module.assets.map((a) => a.language))]
                    .map(languageLabel)
                    .join(", ")}
                </span>
              )}
            </Row>
            <Row label="Created">
              <span className="tabular-nums">
                {formatEatDateTime(module.created_at_utc)}
              </span>
            </Row>
            <Row label="Updated">
              <span className="tabular-nums">
                {formatEatDateTime(module.updated_at_utc)}
              </span>
            </Row>
          </dl>
        </Card>

        {isAdmin ? (
          <ModuleAdminControls
            moduleCode={module.module_code}
            status={module.status}
            publishable={module.publishable}
            assetCount={module.assets.length}
            onRefresh={onRefresh}
          />
        ) : (
          <Card className="px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Publishing controls
            </p>
            <p className="mt-3 text-sm leading-relaxed text-teal-dark">
              Status changes, programme sign-off and publishing are
              admin-only writes.
            </p>
            <p className="mt-2 text-xs text-muted">
              Your role can read the registry; the server refuses these
              writes for it on every request.
            </p>
          </Card>
        )}
      </div>

      <AssetsCard assets={module.assets} moduleCode={module.module_code} />
      <ModuleGamesCard moduleCode={module.module_code} />
    </>
  );
}

/** The module's mapped game templates — the one-to-one session-flow link,
 * surfaced read-only from the module record. Authoring lives on
 * /content/games (one editing surface, no duplication). */
function ModuleGamesCard({ moduleCode }: { moduleCode: string }) {
  const [games, setGames] = useState<ModuleGameOut[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    getModuleGames(moduleCode)
      .then((rows) => {
        if (!cancelled) setGames(rows);
      })
      .catch(() => {
        if (!cancelled) setGames([]);
      });
    return () => {
      cancelled = true;
    };
  }, [moduleCode]);

  return (
    <Card className="mt-6">
      <CardHeader
        title="Mapped games"
        description="The reusable game templates in this module's session flow. Decks are authored on the game authoring page."
        actions={
          <Link
            href={`/content/games?module=${moduleCode}`}
            className="text-sm font-medium text-teal hover:underline"
          >
            Author decks →
          </Link>
        }
      />
      {games === null ? (
        <p className="px-5 py-4 text-sm text-muted">Loading…</p>
      ) : games.length === 0 ? (
        <p className="px-5 py-4 text-sm text-muted">
          No game templates mapped to this module yet.
        </p>
      ) : (
        <table className="w-full text-left">
          <caption className="sr-only">
            Game templates mapped to {moduleCode}
          </caption>
          <thead className="table-head">
            <tr>
              <th scope="col" className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide">Template</th>
              <th scope="col" className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide">Order</th>
              <th scope="col" className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide">Cards</th>
              <th scope="col" className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide">Status</th>
            </tr>
          </thead>
          <tbody>
            {games.map((g) => (
              <tr key={g.id} className="table-row">
                <td className="px-5 py-2.5 text-sm text-teal-dark">
                  {g.game_code} · {g.game_label}
                </td>
                <td className="px-5 py-2.5 text-sm tabular-nums text-muted">{g.order_in_module}</td>
                <td className="px-5 py-2.5 text-sm tabular-nums text-muted">{g.deck.cards.length}</td>
                <td className="px-5 py-2.5 text-sm">
                  <Badge tone={g.active ? "mint" : "gray"}>
                    {g.active ? "Active" : "Paused"}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}

/** One definition-list row — label left, value right. */
function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right text-teal-dark">{children}</dd>
    </div>
  );
}

/**
 * ADMIN-only card: status transitions, the publishable sign-off toggle
 * and the publish action. One control per registry write, each with its
 * own busy flag and honest error line; every success reloads the module
 * so the page shows what the registry now believes.
 */
function ModuleAdminControls({
  moduleCode,
  status,
  publishable,
  assetCount,
  onRefresh,
}: {
  moduleCode: string;
  status: ModuleStatus;
  publishable: boolean;
  assetCount: number;
  onRefresh: () => void;
}) {
  const [pendingStatus, setPendingStatus] = useState<PendingStatus | null>(null);
  // The governance note appears when the server has refused a publishing
  // step with a 422 — its own words, kept visible (no client-side gate
  // detection, no per-module logic).
  const [gateDetail, setGateDetail] = useState<string | null>(null);
  const [lastPublish, setLastPublish] = useState<PublishResult | null>(null);

  const statusAct = useAdminMutation(
    () =>
      pendingStatus === null
        ? Promise.resolve(null)
        : patchModule(moduleCode, { status: pendingStatus }),
    {
      successMessage:
        pendingStatus === "review"
          ? "Moved to review — the module now appears on the publish board."
          : "Module retired — it is removed from the active programme.",
      onDone: () => {
        setPendingStatus(null);
        onRefresh();
      },
    },
  );

  const toggleAct = useAdminMutation(
    async () => {
      const next = !publishable;
      try {
        await patchModule(moduleCode, { publishable: next });
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 422) {
          setGateDetail(cause.detail ?? cause.message);
        }
        throw cause;
      }
    },
    {
      successMessage: publishable
        ? "Publishing clearance withdrawn — the publish action is gated again."
        : "Cleared for publishing — programme sign-off recorded in the registry.",
      onDone: onRefresh,
    },
  );

  const publishAct = useAdminMutation(
    async () => {
      try {
        setLastPublish(null);
        const result = await publishModule(moduleCode);
        setLastPublish(result);
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 422) {
          setGateDetail(cause.detail ?? cause.message);
        }
        throw cause;
      }
    },
    {
      successMessage: "Content package published.",
      onDone: onRefresh,
    },
  );

  const blockers = publishBlockers({ status, publishable, assetCount });

  return (
    <>
      <Card className="px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Review &amp; publishing
        </p>
        <p className="mt-2 text-xs text-muted">
          Admin-only registry writes; every change is audited.
        </p>

        <div className="mt-4 space-y-4">
          {gateDetail ? (
            <div
              role="alert"
              className="rounded-lg border border-warning/40 bg-warning-soft px-3 py-2"
            >
              <p className="text-xs font-semibold text-warning">
                Governance gate
              </p>
              <p className="mt-1 text-xs font-medium text-warning">
                {gateDetail}
              </p>
              <p className="mt-1 text-xs text-muted">
                The registry refused this change — the message above is the
                server&apos;s own wording.
              </p>
            </div>
          ) : null}

          {lastPublish ? (
            <div
              role="status"
              aria-live="polite"
              className="rounded-lg border border-primary/25 bg-mint-soft px-3 py-2 text-xs font-medium text-teal"
            >
              Published {lastPublish.module_code} — content package{" "}
              <span className="font-mono">{lastPublish.package_version}</span>{" "}
              minted ({lastPublish.asset_count}{" "}
              {lastPublish.asset_count === 1 ? "asset" : "assets"}).
            </div>
          ) : null}

          {/* Status transitions — PATCH with ConfirmDialog. */}
          <div>
            <p className="text-sm font-medium text-teal-dark">Module status</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {status === "draft" ? (
                <Button
                  variant="secondary"
                  disabled={statusAct.busy}
                  onClick={() => {
                    statusAct.clear();
                    setPendingStatus("review");
                  }}
                >
                  Move to review
                </Button>
              ) : null}
              {status !== "retired" ? (
                <Button
                  variant="secondary"
                  disabled={statusAct.busy}
                  onClick={() => {
                    statusAct.clear();
                    setPendingStatus("retired");
                  }}
                >
                  Retire module
                </Button>
              ) : null}
              {status === "published" ? (
                <span className="text-xs text-muted">
                  Published modules are retired or republished after a change.
                </span>
              ) : null}
              {status === "retired" ? (
                <span className="text-xs text-muted">
                  Retired — the module stays in the registry for its history.
                </span>
              ) : null}
            </div>
            {statusAct.message || statusAct.error ? (
              <p
                role={statusAct.error ? "alert" : "status"}
                aria-live="polite"
                className={
                  statusAct.error
                    ? "mt-2 text-xs font-medium text-warning"
                    : "mt-2 text-xs font-medium text-teal"
                }
              >
                {statusAct.error ?? statusAct.message}
              </p>
            ) : null}
          </div>

          {/* Publishable sign-off toggle — PATCH; a refused change is the
              server's 422, shown verbatim in the alert + governance note. */}
          <div>
            <label className="flex items-start gap-2 text-sm text-teal-dark">
              <input
                type="checkbox"
                checked={publishable}
                disabled={toggleAct.busy}
                onChange={() => {
                  toggleAct.clear();
                  void toggleAct.run();
                }}
                className="mt-0.5 h-4 w-4 accent-teal"
              />
              <span>
                Cleared for publishing (programme sign-off)
                <span className="mt-0.5 block text-xs text-muted">
                  The registry gates every publish attempt on this flag.
                </span>
              </span>
            </label>
            {toggleAct.message || toggleAct.error ? (
              <p
                role={toggleAct.error ? "alert" : "status"}
                aria-live="polite"
                className={
                  toggleAct.error
                    ? "mt-2 text-xs font-medium text-warning"
                    : "mt-2 text-xs font-medium text-teal"
                }
              >
                {toggleAct.error ?? toggleAct.message}
              </p>
            ) : null}
          </div>

          {/* Publish package — POST /publish; enabled only when the
              server's preconditions hold, disabled-with-reason otherwise. */}
          <div>
            <span
              title={
                blockers.length > 0
                  ? `Publishing is unavailable: ${blockers.join("; ")}`
                  : "Publishes the module's content package to the registry"
              }
            >
              <Button
                onClick={publishAct.run}
                disabled={publishAct.busy || blockers.length > 0}
              >
                {publishAct.busy ? "Publishing…" : "Publish package"}
              </Button>
            </span>
            {blockers.length > 0 ? (
              <p className="mt-2 text-xs leading-relaxed text-muted">
                Publishing needs: {blockers.join("; ")}.
              </p>
            ) : (
              <p className="mt-2 text-xs text-muted">
                Mints a published content package — the registry records
                the package version and manifest digest.
              </p>
            )}
            {publishAct.message || publishAct.error ? (
              <p
                role={publishAct.error ? "alert" : "status"}
                aria-live="polite"
                className={
                  publishAct.error
                    ? "mt-2 text-xs font-medium text-warning"
                    : "mt-2 text-xs font-medium text-teal"
                }
              >
                {publishAct.error ?? publishAct.message}
              </p>
            ) : null}
          </div>
        </div>
      </Card>

      <ConfirmDialog
        open={pendingStatus === "review"}
        title={`Move ${moduleCode} to review?`}
        description="The module joins the publish board. Publishing still requires programme sign-off (publishable) and at least one registered asset."
        confirmLabel="Move to review"
        busy={statusAct.busy}
        onConfirm={statusAct.run}
        onCancel={() => setPendingStatus(null)}
      >
        <InlineMutationError error={statusAct.error} />
      </ConfirmDialog>

      <ConfirmDialog
        open={pendingStatus === "retired"}
        title={`Retire ${moduleCode}?`}
        description="Retiring removes the module from the active programme. Tablets that already hold its package keep it until their next sync."
        confirmLabel="Retire module"
        focusCancel
        tone="danger"
        busy={statusAct.busy}
        onConfirm={statusAct.run}
        onCancel={() => setPendingStatus(null)}
      >
        <InlineMutationError error={statusAct.error} />
      </ConfirmDialog>
    </>
  );
}

/** Server-detail error line inside an open confirm dialog. */
function InlineMutationError({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p
      role="alert"
      aria-live="polite"
      className="mt-3 rounded-lg border border-warning/30 bg-warning-soft px-3 py-2 text-xs font-medium text-warning"
    >
      {error}
    </p>
  );
}

/** The module's registered assets — registry rows, honestly empty when
 * the media library has not begun uploading. */
function AssetsCard({
  moduleCode,
  assets,
}: {
  moduleCode: string;
  assets: ModuleAsset[];
}) {
  return (
    <Card>
      <CardHeader
        title="Registered assets"
        description={`Files registered against ${moduleCode} in the content registry, integrity-pinned by SHA-256. Upload and replace assets in the media library.`}
        actions={
          <Link
            href={`/content/assets?module=${moduleCode}`}
            className={linkButtonClass}
          >
            Upload asset
          </Link>
        }
      />
      {assets.length === 0 ? (
        <EmptyState
          title="No assets registered yet"
          description="Upload the first asset in the media library — the module cannot be published until at least one asset is registered."
        />
      ) : (
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[52rem] text-left">
            <caption className="sr-only">
              Registered assets: key, type, language, checksum, duration,
              size and last update
            </caption>
            <thead className="table-head">
              <tr>
                <th scope="col" className="px-4 py-3">Asset key</th>
                <th scope="col" className="px-4 py-3">Type</th>
                <th scope="col" className="px-4 py-3">Language</th>
                <th scope="col" className="px-4 py-3">SHA-256</th>
                <th scope="col" className="px-4 py-3">Duration</th>
                <th scope="col" className="px-4 py-3">Size</th>
                <th scope="col" className="px-4 py-3">Updated</th>
              </tr>
            </thead>
            <tbody>
              {assets.map((asset) => (
                <tr key={asset.id} className="table-row">
                  <td className="table-cell">
                    <span
                      className="font-mono text-xs text-teal-dark"
                      title={asset.file_uri}
                    >
                      {asset.asset_key}
                    </span>
                  </td>
                  <td className="table-cell text-sm capitalize">
                    {asset.asset_type}
                  </td>
                  <td className="table-cell text-sm" title={asset.language}>
                    {languageLabel(asset.language)}
                  </td>
                  <td className="table-cell">
                    <span
                      className="font-mono text-xs text-teal-dark"
                      title={asset.sha256}
                    >
                      {shortSha(asset.sha256)}…
                    </span>
                  </td>
                  <td className="table-cell text-sm tabular-nums">
                    {formatAssetDuration(asset.duration_sec)}
                  </td>
                  <td className="table-cell text-sm tabular-nums">
                    {formatAssetSize(asset.size_bytes)}
                  </td>
                  <td className="table-cell text-xs tabular-nums text-muted">
                    {formatEatDateTime(asset.updated_at_utc)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="border-t border-border/70 px-5 py-3 text-xs text-muted-foreground">
        Assets reference uploaded files by URI and digest · timestamps
        shown in EAT
      </p>
    </Card>
  );
}
