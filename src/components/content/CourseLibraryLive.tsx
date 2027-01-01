"use client";

/**
 * Course library: every module in teaching order, and what it is waiting
 * for. Choosing an audience or a stage filters the same list, so this page
 * is also where anyone sees what is ready to publish.
 */
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Card, EmptyState, FilterBar } from "@/components/ui";
import { LoadErrorBanner } from "@/components/administration/LoadErrorBanner";
import { TableSkeleton } from "@/components/data/skeleton";
import { useLiveResource } from "@/components/data/use-live-resource";
import { formatUtcDate } from "@/components/data/format";
import { getModules, type AudienceTrack, type ModuleListItem } from "@/lib/api";
import {
  AUDIENCE_TABS,
  ModuleStatusBadge,
  audienceLabel,
  languageLabel,
  parseAudienceTrack,
} from "@/components/content/module-meta";
import { CreateModuleButtonLive } from "@/components/content/CreateModuleButtonLive";

type Stage = "draft" | "review" | "published" | "retired";
const STAGES: { value: Stage; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "review", label: "In review" },
  { value: "published", label: "Published" },
  { value: "retired", label: "Retired" },
];

/** The one thing that moves this module forward. */
function nextStep(m: ModuleListItem): { text: string; check: boolean } {
  switch (m.status) {
    case "draft":
      return m.asset_count === 0
        ? { text: "Add content", check: false }
        : { text: "Finish content, then send for review", check: false };
    case "review":
      if (m.asset_count === 0) return { text: "Add content", check: false };
      return m.publishable
        ? { text: "Ready to publish", check: true }
        : { text: "Waiting for programme sign-off", check: true };
    case "published":
      return { text: "Published", check: false };
    case "retired":
      return { text: "Not in use", check: false };
  }
}

const selectCls =
  "h-9 rounded-lg border border-input bg-card px-2.5 text-sm text-foreground hover:border-primary/40";

export function CourseLibraryLive() {
  const resource = useLiveResource<ModuleListItem[]>(() => getModules());
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const audience = parseAudienceTrack(params.get("audience") ?? undefined);
  const stage = STAGES.find((s) => s.value === params.get("stage"))?.value ?? null;

  const filter = (key: "audience" | "stage", value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(next.size > 0 ? `${pathname}?${next}` : pathname, { scroll: false });
  };

  if (resource.error !== null && resource.data === null) {
    return (
      <LoadErrorBanner label="The module list" error={resource.error} onRetry={resource.retry} />
    );
  }
  if (resource.data === null) return <TableSkeleton rows={8} cols={5} filterBar={false} />;

  const all = resource.data;
  const shown = all.filter(
    (m) =>
      (audience === null || m.audience_track === audience) &&
      (stage === null ? m.status !== "retired" : m.status === stage),
  );
  const tracks = AUDIENCE_TABS.map((t) => t.value).filter(
    (t): t is AudienceTrack => t !== null && shown.some((m) => m.audience_track === t),
  );

  return (
    <>
      <FilterBar>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Audience
          <select value={audience ?? ""} onChange={(e) => filter("audience", e.target.value)} className={selectCls}>
            {AUDIENCE_TABS.map((t) => (
              <option key={t.label} value={t.value ?? ""}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Stage
          <select value={stage ?? ""} onChange={(e) => filter("stage", e.target.value)} className={selectCls}>
            <option value="">All in use</option>
            {STAGES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label} ({all.filter((m) => m.status === s.value && (audience === null || m.audience_track === audience)).length})
              </option>
            ))}
          </select>
        </label>
        <Link href="/content/assets" className="ml-auto text-sm font-medium text-primary hover:underline">
          Media library
        </Link>
      </FilterBar>

      {shown.length === 0 ? (
        <Card>
          <EmptyState
            title={all.length === 0 ? "No modules yet" : "No modules match"}
            description={
              all.length === 0
                ? "A module is one session of the course."
                : "Choose another audience or stage."
            }
            action={all.length === 0 ? <CreateModuleButtonLive /> : undefined}
          />
        </Card>
      ) : (
        <div className="space-y-6">
          {tracks.map((track) => (
            <section key={track} aria-label={audienceLabel(track)}>
              <h2 className="mb-2 text-base font-semibold text-foreground">{audienceLabel(track)}</h2>
              <Card>
                <ul className="divide-y divide-border">
                  {shown
                    .filter((m) => m.audience_track === track)
                    .sort((a, b) => a.module_order - b.module_order)
                    .map((m) => (
                      <ModuleRow key={m.module_code} module={m} />
                    ))}
                </ul>
              </Card>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

function ModuleRow({ module: m }: { module: ModuleListItem }) {
  const step = nextStep(m);
  return (
    <li>
      <Link
        href={`/content/${m.module_code}${step.check ? "?check=1" : ""}`}
        className="group flex items-center gap-4 px-5 py-3.5 hover:bg-secondary/40"
      >
        <span className="w-5 shrink-0 text-right text-base font-semibold tabular-nums text-muted-foreground">
          {m.module_order}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-foreground group-hover:text-primary">
            {m.title}
          </span>
          <span className="block truncate text-sm text-muted-foreground">
            {m.module_code}
            {m.asset_count > 0
              ? ` · ${m.asset_count} file${m.asset_count === 1 ? "" : "s"} in ${m.languages.map(languageLabel).join(", ")}`
              : " · No files"}
          </span>
        </span>
        <span className="hidden w-40 shrink-0 text-sm text-foreground md:block xl:w-60">
          {m.status === "published" ? `Updated ${formatUtcDate(m.updated_at_utc)}` : step.text}
        </span>
        <span className="w-20 shrink-0 text-right">
          <ModuleStatusBadge status={m.status} />
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
    </li>
  );
}
