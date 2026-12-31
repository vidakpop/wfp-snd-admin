"use client";

/**
 * Course library, LIVE body (GET /admin/modules[?audience_track=]).
 *
 * The library is the front door of the authoring journey, so it reads as
 * a shelf of module cards, not a registry table: each card answers
 * "what is this module and how far along is it" at a glance (status,
 * sign-off flag, asset and language coverage) and opens the authoring
 * workspace. Audience tabs stay URL-driven (?audience=) exactly like the
 * rest of the portal: the server page reads the query and this client
 * body refetches when the audience prop changes.
 *
 * No demo fallback, ever: the registry is the single source of module
 * truth and a failed fetch shows the honest load error with Retry.
 */
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Badge, Card, EmptyState } from "@/components/ui";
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
import { CreateModuleButtonLive } from "@/components/content/CreateModuleButtonLive";

const TAB_BASE =
  "rounded-lg px-3.5 py-2 text-sm font-medium transition-colors";
const TAB_ACTIVE = "bg-mint text-teal border border-teal/40";
const TAB_IDLE = "bg-white text-teal-dark border border-border hover:bg-mint-soft";

const linkButtonClass =
  "inline-flex items-center rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft";

/** The three-step authoring journey every module travels. Plain words
 * only: this is a map for a new author, not a status report. */
const JOURNEY: { title: string; detail: string }[] = [
  { title: "Create a module", detail: "Give it an audience, a code and a title." },
  { title: "Fill every screen", detail: "Upload the images, text and audio each screen needs." },
  { title: "Review & publish", detail: "Send it for sign-off, then release it to tablets." },
];

function JourneyStrip() {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      {JOURNEY.map((step, index) => (
        <div key={step.title} className="flex items-center gap-2">
          <div className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-2.5">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-mint text-xs font-semibold text-teal">
              {index + 1}
            </span>
            <div>
              <p className="text-xs font-semibold text-teal-dark">{step.title}</p>
              <p className="text-[11px] leading-snug text-muted">{step.detail}</p>
            </div>
          </div>
          {index < JOURNEY.length - 1 ? (
            <span aria-hidden className="text-muted">→</span>
          ) : null}
        </div>
      ))}
    </div>
  );
}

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
  // prop and the resource refetches, the hook's fetcher ref already holds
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
  // every track, an audience fetch only its own rows, unknown counts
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
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Audience">
          <Link
            href="/content"
            role="tab"
            aria-selected={audience === null}
            className={`${TAB_BASE} ${audience === null ? TAB_ACTIVE : TAB_IDLE}`}
          >
            All
            {knownCounts.get("all") !== undefined ? (
              <span className="ml-1.5 text-xs text-muted">{knownCounts.get("all")}</span>
            ) : null}
          </Link>
          {AUDIENCE_TABS.map((tab) => {
            const count = knownCounts.get(tab.value ?? "");
            const active = audience === tab.value;
            return (
              <Link
                key={tab.value}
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
        <div className="flex items-center gap-2">
          {resource.phase === "loading" ? (
            <DataSourceChip source="connecting" />
          ) : (
            <DataSourceChip source="live" />
          )}
          <Link href="/content/publish" className={linkButtonClass}>
            Review &amp; publish
          </Link>
        </div>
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
        <ModuleShelf modules={modules} audience={audience} />
      ) : null}
    </>
  );
}

function ModuleShelf({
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
    <>
      <JourneyStrip />
      <Card>
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 pt-5">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              {audience === null ? "All modules" : audienceLabel(audience)}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">{summary}</p>
          </div>
          <p className="text-xs text-muted-foreground">
            Open a module to fill its screens, upload media and publish
          </p>
        </div>
        {modules.length === 0 ? (
          <EmptyState
            title={
              audience === null
                ? "No modules registered yet"
                : `No ${audienceLabel(audience).toLowerCase()} modules yet`
            }
            description="Create the first module, then fill its screens with images, text and audio before sending it for review."
            action={<CreateModuleButtonLive />}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
            {modules.map((module) => (
              <ModuleCard key={module.module_code} module={module} />
            ))}
          </div>
        )}
        <p className="border-t border-border/70 px-5 py-3 text-xs text-muted-foreground">
          Modules and their assets are managed in the content registry ·
          timestamps shown in EAT
        </p>
      </Card>
    </>
  );
}

function ModuleCard({ module }: { module: ModuleListItem }) {
  return (
    <Link
      href={`/content/${module.module_code}`}
      className="group flex flex-col rounded-xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-teal/50 hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-mint text-sm font-bold text-teal">
          {module.module_order}
        </span>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <ModuleStatusBadge status={module.status} />
          <PublishableBadge publishable={module.publishable} />
        </div>
      </div>
      <p className="mt-3 font-mono text-xs text-muted">{module.module_code}</p>
      <p className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-teal-dark group-hover:text-teal">
        {module.title}
      </p>
      <p className="mt-1 text-xs text-muted">{audienceLabel(module.audience_track)}</p>
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
        <span>{module.asset_count} asset{module.asset_count === 1 ? "" : "s"}</span>
        <span aria-hidden>·</span>
        {module.languages.length === 0 ? (
          <span>No media uploaded yet</span>
        ) : (
          module.languages.map((code) => (
            <Badge key={code} tone="gray">
              {languageLabel(code)}
            </Badge>
          ))
        )}
      </div>
      <div className="mt-3 border-t border-border/70 pt-3 text-[11px] text-muted">
        Updated {formatEatDateTime(module.updated_at_utc)}
      </div>
      <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-teal">
        Open authoring
        <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
      </p>
    </Link>
  );
}
