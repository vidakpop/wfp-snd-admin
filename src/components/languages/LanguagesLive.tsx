"use client";

/**
 * Language catalogue — LIVE body (GET /admin/languages). The registry
 * reports the languages that actually have narration assets registered,
 * with counts — the page renders exactly that: no configured-language
 * list, no coverage fixtures. An empty registry is the honest empty
 * state, not a blank hole and never demo languages.
 */
import { Badge, Card, EmptyState } from "@/components/ui";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { StatRowSkeleton } from "@/components/data/skeleton";
import { LoadErrorBanner } from "@/components/administration/LoadErrorBanner";
import { useLiveResource } from "@/components/data/use-live-resource";
import { getLanguages, type LanguageAssetCount } from "@/lib/api";
import { languageLabel } from "@/components/content/module-meta";

export function LanguagesLive() {
  const resource = useLiveResource<LanguageAssetCount[]>(getLanguages);
  const languages = resource.data;

  return (
    <>
      <div className="mb-3 flex justify-end">
        {resource.phase === "loading" && languages === null ? (
          <DataSourceChip source="connecting" />
        ) : languages !== null ? (
          <DataSourceChip source="live" />
        ) : null}
      </div>

      {resource.phase === "error" && resource.error !== null ? (
        <LoadErrorBanner
          label="The language list"
          error={resource.error}
          onRetry={resource.retry}
        />
      ) : languages === null ? (
        <StatRowSkeleton count={3} />
      ) : languages.length === 0 ? (
        <Card>
          <EmptyState
            title="No narration assets registered yet"
            description="Assets appear when the media library uploads begin — languages surface here as soon as the registry holds narration assets for them."
          />
          <p className="px-5 pb-5 text-xs text-muted-foreground">
            Samburu and Swahili are the programme&apos;s approved narration
            languages; the registry stays the single source of what is
            actually registered.
          </p>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {languages.map((language) => (
              <LanguageCard
                key={language.language}
                language={language.language}
                assetCount={language.asset_count}
              />
            ))}
          </div>
          <p className="mt-4 text-xs text-muted">
            Languages and counts come from the content registry — a language
            appears once a narration asset is registered against a module.
          </p>
        </>
      )}
    </>
  );
}

function LanguageCard({
  language,
  assetCount,
}: {
  language: string;
  assetCount: number;
}) {
  return (
    <Card className="px-5 py-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-lg font-semibold tracking-tight text-teal-dark">
            {languageLabel(language)}
          </p>
          <p className="mt-0.5 font-mono text-xs text-muted">{language}</p>
        </div>
        <Badge tone="sky">
          {assetCount} {assetCount === 1 ? "asset" : "assets"}
        </Badge>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted">
        Narration assets registered in this language — modules list their
        languages on the course library and module pages.
      </p>
    </Card>
  );
}
