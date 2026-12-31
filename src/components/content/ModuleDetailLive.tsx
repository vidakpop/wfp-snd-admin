"use client";

/**
 * LIVE module detail (GET /admin/modules/{code}) - now the authoring
 * WORKSPACE: inline-editable module facts, the session-flow outline,
 * per-screen authoring with uploads in place, then the review &
 * publish controls. One guided surface, no page hops mid-authoring.
 */
import { useState } from "react";

import { Button, Card, ConfirmDialog, PageHeader } from "@/components/ui";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { DetailSkeleton } from "@/components/data/skeleton";
import { LoadErrorBanner } from "@/components/administration/LoadErrorBanner";
import { NotFoundPanel } from "@/components/data/error-retry";
import { useAdminMutation } from "@/components/data/use-admin-mutation";
import { useLiveResource } from "@/components/data/use-live-resource";
import { useSession } from "@/lib/auth/session";
import {
  ApiError,
  getModule,
  patchModule,
  publishModule,
  type ModuleDetail,
  type ModuleStatus,
  type PublishResult,
} from "@/lib/api";
import { publishBlockers } from "@/components/content/module-meta";
import { ModuleAuthoring } from "@/components/content/authoring/ModuleAuthoring";

/** Status writes offered in the UI (see header comment for why published
 * is not among them). */
type PendingStatus = Extract<ModuleStatus, "review" | "retired">;

export function ModuleDetailLive({ moduleCode }: { moduleCode: string }) {
  const { user } = useSession();
  const isAdmin = user.role === "ADMIN";
  const resource = useLiveResource(() => getModule(moduleCode));

  // A failed refetch after a mutation drops data to null and shows the
  // honest error banner, the page never keeps showing stale registry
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
      <ModuleAuthoring module={module} isAdmin={isAdmin} onRefresh={onRefresh} />

      {isAdmin ? (
        <section aria-label="Review and publish" className="mt-6">
          <ModuleAdminControls
            moduleCode={module.module_code}
            status={module.status}
            publishable={module.publishable}
            assetCount={module.assets.length}
            onRefresh={onRefresh}
          />
        </section>
      ) : (
        <Card className="mt-6 px-5 py-4">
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
    </>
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
  // step with a 422, its own words, kept visible (no client-side gate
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
          ? "Moved to review, the module now appears on the publish board."
          : "Module retired, it is removed from the active programme.",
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
        ? "Publishing clearance withdrawn, the publish action is gated again."
        : "Cleared for publishing, programme sign-off recorded in the registry.",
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
                The registry refused this change, the message above is the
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
              Published {lastPublish.module_code}, content package{" "}
              <span className="font-mono">{lastPublish.package_version}</span>{" "}
              minted ({lastPublish.asset_count}{" "}
              {lastPublish.asset_count === 1 ? "asset" : "assets"}).
            </div>
          ) : null}

          {/* Status transitions. PATCH with ConfirmDialog. */}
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
                  Retired, the module stays in the registry for its history.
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

          {/* Publishable sign-off toggle. PATCH; a refused change is the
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

          {/* Publish package. POST /publish; enabled only when the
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
                Mints a published content package, the registry records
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

