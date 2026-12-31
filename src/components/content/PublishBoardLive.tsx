"use client";

/**
 * Review & publish. LIVE publish board (GET /admin/modules + POST
 * /admin/modules/{code}/publish). Modules are grouped by where they sit
 * in the registry's publish pipeline:
 *
 *   In review        status "review", preconditions still unmet, each row
 *                    says which ones (the same blockers as the module
 *                    detail page, never a dead button).
 *   Ready to publish status "review" + publishable + ≥1 registered asset -
 *                    the publish action is live (ADMIN; the server
 *                    refuses writes from other roles on every request).
 *   Published        status "published", the registry's current published
 *                    set; the minted package facts live on the module's
 *                    detail page.
 *
 * Draft and retired modules stay off the board, they are managed from
 * the course library. No demo fallback: a failed fetch is the honest
 * load error with Retry, never fixture modules.
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button, Card, CardHeader, EmptyState } from "@/components/ui";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { LoadErrorBanner } from "@/components/administration/LoadErrorBanner";
import { TableSkeleton } from "@/components/data/skeleton";
import { useAdminMutation } from "@/components/data/use-admin-mutation";
import { useLiveResource } from "@/components/data/use-live-resource";
import { formatEatDateTime } from "@/components/data/format";
import {
  ApiError,
  getModules,
  publishModule,
  type ModuleListItem,
  type PublishResult,
} from "@/lib/api";
import { useSession } from "@/lib/auth/session";
import {
  ModuleStatusBadge,
  PublishableBadge,
  audienceLabel,
  publishBlockers,
} from "@/components/content/module-meta";

export function PublishBoardLive({
  focusModule,
}: {
  /** The ?module= the workspace links here with: its row is highlighted
   * when it sits on the board, otherwise an honest notice says why it is
   * not here yet (draft and retired modules stay off the board). */
  focusModule?: string;
}) {
  const { user } = useSession();
  const isAdmin = user.role === "ADMIN";
  const resource = useLiveResource<ModuleListItem[]>(() => getModules());

  const modules = resource.data;

  return (
    <>
      <div className="mb-3 flex justify-end">
        {resource.phase === "loading" && modules === null ? (
          <DataSourceChip source="connecting" />
        ) : modules !== null ? (
          <DataSourceChip source="live" />
        ) : null}
      </div>

      {resource.phase === "error" && resource.error !== null ? (
        <LoadErrorBanner
          label="The publish board"
          error={resource.error}
          onRetry={resource.retry}
        />
      ) : modules === null ? (
        <>
          <TableSkeleton rows={5} cols={6} filterBar={false} />
          <div className="mt-6">
            <TableSkeleton rows={5} cols={6} filterBar={false} />
          </div>
        </>
      ) : (
        <PublishBoardContent
          modules={modules}
          isAdmin={isAdmin}
          onRefresh={resource.reload}
          focusModule={focusModule}
        />
      )}
    </>
  );
}

function PublishBoardContent({
  modules,
  isAdmin,
  onRefresh,
  focusModule,
}: {
  modules: ModuleListItem[];
  isAdmin: boolean;
  onRefresh: () => void;
  focusModule?: string;
}) {
  // The module whose publish is in flight, a ref, not state: the click
  // handler sets it and runs the mutation in the same tick, so the
  // action must read it synchronously (React state would still be null
  // in that render's closure). The 422s surface verbatim, and the
  // governance note stays once the server has said it (e.g. MIL06 →
  // "MIL06 stays locked until programme sign-off").
  const pendingRef = useRef<ModuleListItem | null>(null);
  const [gateDetail, setGateDetail] = useState<string | null>(null);
  const [lastPublish, setLastPublish] = useState<PublishResult | null>(null);

  const publishAct = useAdminMutation(
    async () => {
      const code = pendingRef.current?.module_code;
      if (!code) return;
      try {
        setLastPublish(null);
        const result = await publishModule(code);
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
      onDone: () => {
        pendingRef.current = null;
        onRefresh();
      },
    },
  );

  const inReview = modules.filter(
    (m) => m.status === "review" && !(m.publishable && m.asset_count > 0),
  );
  const ready = modules.filter(
    (m) => m.status === "review" && m.publishable && m.asset_count > 0,
  );
  const published = modules.filter((m) => m.status === "published");

  // The workspace links here with ?module=; when that module is not on
  // the board the author gets the honest next step, never a dead end.
  let focusNotice: string | null = null;
  if (focusModule !== undefined) {
    const onBoard =
      inReview.some((m) => m.module_code === focusModule) ||
      ready.some((m) => m.module_code === focusModule) ||
      published.some((m) => m.module_code === focusModule);
    if (!onBoard) {
      const record = modules.find((m) => m.module_code === focusModule);
      focusNotice =
        record === undefined
          ? `Module ${focusModule} was not found in the registry.`
          : record.status === "draft"
            ? `${focusModule} is still in draft. Fill its screens in its authoring workspace and move it to review there, then it appears on this board.`
            : `${focusModule} is retired, retired modules stay off the publish board.`;
    }
  }

  const onPublish = (module: ModuleListItem) => {
    publishAct.clear();
    pendingRef.current = module;
    void publishAct.run();
  };

  // Arriving from a module workspace with ?module=: bring the focused
  // row into view once the board renders, so the highlight is not lost
  // below the fold. Runs after data lands; no state is touched.
  useEffect(() => {
    if (focusModule === undefined) return;
    document
      .getElementById(`publish-row-${focusModule}`)
      ?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [focusModule, modules]);

  return (
    <>
      {!isAdmin ? (
        <p className="mb-4 text-xs text-muted">
          Publishing is an admin-only registry write, the buttons are
          absent for your role, and the server enforces the same boundary.
        </p>
      ) : null}

      {focusNotice ? (
        <div
          role="status"
          className="mb-4 rounded-lg border border-primary/25 bg-mint-soft px-3 py-2 text-xs leading-relaxed text-teal"
        >
          {focusNotice}
        </div>
      ) : null}

      {gateDetail ? (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-warning/40 bg-warning-soft px-3 py-2"
        >
          <p className="text-xs font-semibold text-warning">Governance gate</p>
          <p className="mt-1 text-xs font-medium text-warning">{gateDetail}</p>
          <p className="mt-1 text-xs text-muted">
            The registry refused this publish, the message above is the
            server&apos;s own wording.
          </p>
        </div>
      ) : null}

      {lastPublish ? (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 rounded-lg border border-primary/25 bg-mint-soft px-3 py-2 text-xs font-medium text-teal"
        >
          Published {lastPublish.module_code}, content package{" "}
          <span className="font-mono">{lastPublish.package_version}</span>{" "}
          minted ({lastPublish.asset_count}{" "}
          {lastPublish.asset_count === 1 ? "asset" : "assets"}).
        </div>
      ) : null}

      {publishAct.message || publishAct.error ? (
        <p
          role={publishAct.error ? "alert" : "status"}
          aria-live="polite"
          className={
            publishAct.error
              ? "mb-4 text-xs font-medium text-warning"
              : "mb-4 text-xs font-medium text-teal"
          }
        >
          {publishAct.error ?? publishAct.message}
        </p>
      ) : null}

      <div className="mb-6">
        <GroupCard
          title="In review"
          description="Modules moved to review from their detail page. Publishing unblocks once the module is cleared for publishing (programme sign-off) and carries at least one registered asset."
          modules={inReview}
          state="blocked"
          isAdmin={isAdmin}
          busy={publishAct.busy}
          onPublish={onPublish}
          focusModule={focusModule}
          emptyTitle="Nothing in review yet"
          emptyDescription="Move a module to review from its detail page."
        />
      </div>

      <div className="mb-6">
        <GroupCard
          title="Ready to publish"
          description="In review, cleared for publishing, with registered assets, every precondition the registry enforces is met."
          modules={ready}
          state="ready"
          isAdmin={isAdmin}
          busy={publishAct.busy}
          onPublish={onPublish}
          focusModule={focusModule}
          emptyTitle="Nothing is ready to publish yet"
          emptyDescription="A module becomes ready when it is in review, cleared for publishing (programme sign-off) and carries at least one registered asset."
        />
      </div>

      <div className="mb-6">
        <GroupCard
          title="Published"
          description="The registry's published modules, each publish mints a content package; the module's detail page carries the publishing controls."
          modules={published}
          state="published"
          isAdmin={isAdmin}
          busy={publishAct.busy}
          onPublish={onPublish}
          focusModule={focusModule}
          emptyTitle="Nothing published yet"
          emptyDescription="Publishing mints a content package, published modules appear here."
        />
      </div>

      <p className="text-xs text-muted">
        Draft and retired modules stay off the board, manage them from
        the course library. Timestamps shown in EAT.
      </p>
    </>
  );
}

/** One pipeline group, a card with the group's module rows. */
function GroupCard({
  title,
  description,
  modules,
  state,
  isAdmin,
  busy,
  onPublish,
  focusModule,
  emptyTitle,
  emptyDescription,
}: {
  title: string;
  description: string;
  modules: ModuleListItem[];
  state: "blocked" | "ready" | "published";
  isAdmin: boolean;
  busy: boolean;
  onPublish: (module: ModuleListItem) => void;
  focusModule?: string;
  emptyTitle: string;
  emptyDescription: string;
}) {
  return (
    <Card>
      <CardHeader
        title={`${title}, ${modules.length} module${modules.length === 1 ? "" : "s"}`}
        description={description}
      />
      {modules.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[56rem] text-left">
            <caption className="sr-only">
              {title}, registry modules in this publish-pipeline stage
            </caption>
            <thead className="table-head">
              <tr>
                <th scope="col" className="px-4 py-3">Module</th>
                <th scope="col" className="px-4 py-3">Title</th>
                <th scope="col" className="px-4 py-3">Audience</th>
                <th scope="col" className="px-4 py-3">Publishable</th>
                <th scope="col" className="px-4 py-3">Assets</th>
                <th scope="col" className="px-4 py-3">Updated</th>
                <th scope="col" className="px-4 py-3 text-right">
                  {state === "published" ? "Status" : "Publish action"}
                </th>
              </tr>
            </thead>
            <tbody>
              {modules.map((module) => {
                // Blocked rows are in review by construction, so their
                // blockers are exactly the still-missing preconditions.
                const blockers = publishBlockers({
                  status: module.status,
                  publishable: module.publishable,
                  assetCount: module.asset_count,
                });
                const focused =
                  focusModule !== undefined && module.module_code === focusModule;
                return (
                  <tr
                    key={module.module_code}
                    id={`publish-row-${module.module_code}`}
                    className={`table-row${focused ? " ring-1 ring-inset ring-primary/50" : ""}`}
                  >
                    <td className="table-cell">
                      <Link
                        href={`/content/${module.module_code}`}
                        className="font-mono text-sm font-semibold text-teal hover:underline"
                      >
                        {module.module_code}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-muted">
                        #{module.module_order}
                      </p>
                    </td>
                    <td className="table-cell max-w-[18rem]">
                      <Link
                        href={`/content/${module.module_code}`}
                        className="text-sm font-medium text-teal-dark hover:text-teal"
                      >
                        {module.title}
                      </Link>
                    </td>
                    <td className="table-cell text-sm">
                      {audienceLabel(module.audience_track)}
                    </td>
                    <td className="table-cell">
                      <PublishableBadge publishable={module.publishable} />
                    </td>
                    <td className="table-cell text-sm">{module.asset_count}</td>
                    <td className="table-cell text-xs tabular-nums text-muted">
                      {formatEatDateTime(module.updated_at_utc)}
                    </td>
                    <td className="table-cell text-right">
                      {state === "published" ? (
                        <ModuleStatusBadge status={module.status} />
                      ) : state === "ready" ? (
                        isAdmin ? (
                          <span
                            title={
                              busy
                                ? "Publishing…"
                                : "Publishes the module's content package to the registry"
                            }
                          >
                            <Button disabled={busy} onClick={() => onPublish(module)}>
                              {busy ? "Publishing…" : "Publish package"}
                            </Button>
                          </span>
                        ) : (
                          <span className="text-xs text-muted">-</span>
                        )
                      ) : (
                        <div className="text-xs leading-relaxed text-muted">
                          <span className="sr-only">Blocked: </span>
                          Waiting on: {blockers.join(" · ")}.
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
