"use client";

/**
 * Course library — LIVE body (GET /admin/modules[?audience_track=]).
 * Audience tabs are URL-driven (?audience=) exactly like the demo page's
 * pathway tabs: the server page reads the query, so this stays a plain
 * client body that refetches when the audience prop changes.
 *
 * No demo fallback, ever: the registry is the single source of module
 * truth and a failed fetch shows the honest load error with Retry —
 * fabricated modules in a live deployment are the exact bug the
 * LivePending gate was holding back.
 *
 * Field mapping demo ↔ live (demo Module → ModuleListItem):
 *   id            → module_code (registry identifiers are stable MIL01-style)
 *   sequence      → module_order
 *   version/       → not in the live API — dropped (packages mint at publish)
 *     draftVersion
 *   languages     → languages (distinct asset languages, not configured sets)
 *   availability/  → not in the live API — dropped
 *     prerequisites
 *   status        → status (draft|review|published|retired)
 *   flags/locked   → publishable (registry sign-off flag; the MIL06 gate
 *                    is server-enforced and surfaced from its 422s)
 */
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Badge, Card, CardHeader, EmptyState } from "@/components/ui";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { LoadErrorBanner } from "@/components/administration/LoadErrorBanner";
import { TableSkeleton } from "@/components/data/skeleton";
import { useLiveResource } from "@/components/data/use-live-resource";
import { formatEatDateTime } from "@/components/data/format";
import { getModules, type AudienceTrack, type ModuleListItem } from "@/lib/api";
import {
  AUDIENCE_TABS,
  ModuleStatusBadge,
  PublishableBadge,
  audienceLabel,
  languageLabel,
} from "@/components/content/module-meta";

const TAB_BASE =
  "rounded-lg px-3.5 py-2 text-sm font-medium transition-colors";
const TAB_ACTIVE = "bg-mint text-teal border border-teal/40";
const TAB_IDLE = "bg-white text-teal-dark border border-border hover:bg-mint-soft";

const linkButtonClass =
  "inline-flex items-center rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft";

export function CourseLibraryLive({
  audience,
}: {
  /** Active ?audience= track (null = All). */
  audience: AudienceTrack | null;
}) {
  const resource = useLiveResource<ModuleListItem[]>(() =>
    getModules(audience ?? undefined),
  );
  const { reload: reloadModules } = resource;

  // The tabs navigate (?audience=), the server page re-renders with a new
  // prop and the resource refetches — the hook's fetcher ref already holds
  // the new closure, so only the reload must fire. Skipped on first mount
  // so the initial fetch is not doubled.
  const fetchedAudience = useRef(audience);
  useEffect(() => {
    if (fetchedAudience.current !== audience) {
      fetchedAudience.current = audience;
      reloadModules();
    }
  }, [audience, reloadModules]);

  const modules = resource.phase === "live" ? resource.data : null;

  // Tab counts are honest about what is loaded: the All fetch carries
  // every track, an audience fetch only its own rows — unknown counts
  // simply do not render (never a guessed number).
  const knownCounts = new Map<string, number>();
  if (modules !== null) {
    if (audience === null) {
      knownCounts.set("all", modules.length);
      for (const tab of AUDIENCE_TABS) {
        if (tab.value !== null) {
          knownCounts.set(
            tab.value,
            modules.filter((m) => m.audience_track === tab.value).length,
          );
        }
      }
    } else {
      knownCounts.set(audience, modules.length);
    }
  }

  return (
    <>
      <div className="mb-3 flex justify-end">
        {resource.phase === "loading" ? (
          <DataSourceChip source="connecting" />
        ) : modules !== null ? (
          <DataSourceChip source="live" />
        ) : null}
      </div>

      <div
        className="mb-4 flex flex-wrap items-center gap-2"
        role="tablist"
        aria-label="Audience"
      >
        {AUDIENCE_TABS.map((tab) => {
          const active = tab.value === audience;
          const key = tab.value ?? "all";
          const count = knownCounts.get(key);
          return (
            <Link
              key={key}
              href={tab.value === null ? "/content" : `/content?audience=${tab.value}`}
              role="tab"
              aria-selected={active}
              className={`${TAB_BASE} ${active ? TAB_ACTIVE : TAB_IDLE}`}
            >
              {tab.label}
              {count !== undefined ? (
                <span className="ml-1.5 text-xs text-muted">{count}</span>
              ) : null}
            </Link>
          );
        })}
      </div>

      {resource.phase === "loading" ? (
        <TableSkeleton rows={8} cols={8} filterBar={false} />
      ) : resource.phase === "error" && resource.error !== null ? (
        <LoadErrorBanner
          label="The module list"
          error={resource.error}
          onRetry={resource.retry}
        />
      ) : modules !== null ? (
        <ModuleListCard modules={modules} audience={audience} />
      ) : null}
    </>
  );
}

function ModuleListCard({
  modules,
  audience,
}: {
  modules: ModuleListItem[];
  audience: AudienceTrack | null;
}) {
  const drafts = modules.filter((m) => m.status === "draft").length;
  const inReview = modules.filter((m) => m.status === "review").length;
  const published = modules.filter((m) => m.status === "published").length;
  const retired = modules.filter((m) => m.status === "retired").length;

  const summaryParts = [
    `${modules.length} module${modules.length === 1 ? "" : "s"}`,
    `${drafts} draft`,
    `${inReview} in review`,
    `${published} published`,
  ];
  if (retired > 0) summaryParts.push(`${retired} retired`);
  const summary = summaryParts.join(" · ");

  return (
    <Card>
      <CardHeader
        title={`${audience === null ? "Course library" : audienceLabel(audience)} — ${summary}`}
        description="Registry modules with their review state, programme sign-off flag and registered assets. Open a module for its detail and publishing controls."
        actions={
          <Link href="/content/publish" className={linkButtonClass}>
            Review &amp; publish
          </Link>
        }
      />
      {modules.length === 0 ? (
        <EmptyState
          title={
            audience === null
              ? "No modules registered yet"
              : `No ${audienceLabel(audience).toLowerCase()} modules yet`
          }
          description="The registry is the single source of module truth — modules appear here as the content team registers them."
        />
      ) : (
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[64rem] text-left">
            <caption className="sr-only">
              Course library — registry modules for the selected audience,
              with status, sign-off, assets, languages and last update
            </caption>
            <thead className="table-head">
              <tr>
                <th scope="col" className="px-4 py-3">Module</th>
                <th scope="col" className="px-4 py-3">Title</th>
                <th scope="col" className="px-4 py-3">Audience</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Publishable</th>
                <th scope="col" className="px-4 py-3">Assets</th>
                <th scope="col" className="px-4 py-3">Languages</th>
                <th scope="col" className="px-4 py-3">Updated</th>
              </tr>
            </thead>
            <tbody>
              {modules.map((module) => (
                <tr key={module.module_code} className="table-row">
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
                    <ModuleStatusBadge status={module.status} />
                  </td>
                  <td className="table-cell">
                    <PublishableBadge publishable={module.publishable} />
                  </td>
                  <td className="table-cell">
                    <span
                      className={
                        module.asset_count === 0
                          ? "text-sm text-muted"
                          : "text-sm text-teal-dark"
                      }
                    >
                      {module.asset_count}
                    </span>
                  </td>
                  <td className="table-cell">
                    {module.languages.length === 0 ? (
                      <span className="text-sm text-muted">—</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {module.languages.map((code) => (
                          <span key={code} title={code}>
                            <Badge tone="gray">{languageLabel(code)}</Badge>
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="table-cell text-xs tabular-nums text-muted">
                    {formatEatDateTime(module.updated_at_utc)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="border-t border-border/70 px-5 py-3 text-xs text-muted-foreground">
        Modules and their assets are managed in the content registry ·
        timestamps shown in EAT
      </p>
    </Card>
  );
}
