/**
 * Translation and audio coverage (walkthrough frame 18, admin brief §05,
 * ticket WFP-41): per-language coverage summaries, the screens × languages
 * matrix, the translation workflow, the block-release gate and the
 * read-aloud audio mapping. Language, module scope and view are deep-link
 * search params, so the page renders fully server-side.
 */
import Link from "next/link";
import { Card, CardHeader, FilterBar, FreshnessNote, PageHeader } from "@/components/ui";
import { CoverageMatrixCard } from "@/components/languages/CoverageMatrixCard";
import {
  coverageHref,
  moduleScopeShort,
  normalizeCoverageParams,
  type CoverageParams,
} from "@/components/languages/coverageParams";
import { CoverageSummaryStrip } from "@/components/languages/CoverageSummaryStrip";
import { HintedButton } from "@/components/languages/HintedButton";
import { LanguageSectionTabs } from "@/components/languages/LanguageSectionTabs";
import { ReadAloudMappingTable } from "@/components/languages/ReadAloudMappingTable";
import { ReleaseGateCard } from "@/components/languages/ReleaseGateCard";
import { WorkflowStepper } from "@/components/languages/WorkflowStepper";
import {
  DATA_AS_OF_EAT,
  MIL_MODULES,
  getAllLanguagesRows,
  getCoverageRows,
  getLanguageSummaries,
  getMissingRows,
  getSummary,
  SHARED_MODULE_ID,
} from "@/lib/demo/languages";
import { LivePending } from "@/components/shell/LivePending";
import { DEMO_MODE } from "@/lib/api";

const MODULE_SCOPES: ReadonlyArray<{ id: string; label: string }> = [
  { id: "all", label: "All modules" },
  { id: SHARED_MODULE_ID, label: "Shared UI" },
  ...MIL_MODULES.map((m) => ({ id: m.id, label: m.id })),
];

function ScopeChips({ params }: { params: CoverageParams }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {MODULE_SCOPES.map((scope) => {
        const active = params.module === scope.id;
        return (
          <Link
            key={scope.id}
            href={coverageHref({ ...params, module: scope.id })}
            title={scope.id === "all" || scope.id === SHARED_MODULE_ID ? scope.label : `${scope.id} module scope`}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              active
                ? "bg-teal text-white"
                : "border border-border bg-white text-teal hover:bg-mint-soft"
            }`}
          >
            {scope.label}
          </Link>
        );
      })}
    </div>
  );
}

export default async function CoveragePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // The figures below are demo fixtures. Live mode must never show them as
  // programme data.
  if (!DEMO_MODE) {
    return (
      <>
        <PageHeader
          title="Translation and audio coverage"
          subtitle="Missing translations and audio, by language."
        />
        <LanguageSectionTabs active="coverage" />
        <LivePending
          title="Coverage by screen"
          service="Language coverage service"
          detail="Coverage across all modules is not available yet. Open a module in Course content to see which files it still needs in each language."
          ticket="WFP-41"
        />
      </>
    );
  }

  const params = normalizeCoverageParams(await searchParams);
  const summaries = getLanguageSummaries();
  const summary = getSummary(params.lang);
  const reviewRows = getCoverageRows(params.lang, params.module);
  const missingRows = getMissingRows(params.lang, params.module);
  const allRows = getAllLanguagesRows(params.module);

  return (
    <>
      <PageHeader
        title="Translation and audio coverage"
        subtitle="Find missing translations and audio before release and review the exact screen-level language asset."
        actions={
          <HintedButton
            variant="primary"
            title="Demo build, uploads approved pre-recorded narration per screen key (no online TTS)"
          >
            Upload narration
          </HintedButton>
        }
      />
      <LanguageSectionTabs active="coverage" />
      <div className="mb-5">
        <FreshnessNote asOf={DATA_AS_OF_EAT} />
      </div>

      <CoverageSummaryStrip summaries={summaries} params={params} />

      <div className="mb-6 grid items-start gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title={`Translation workflow, ${summary.language.nameEnglish}`}
            description="Draft → Translate → Linguistic review → Cultural/content approval → Publish. Reviewer checks clarity, cultural fit and completeness."
          />
          <div className="px-5 py-4">
            <WorkflowStepper stage={summary.language.stage} />
          </div>
        </Card>
        <ReleaseGateCard summary={summary} />
      </div>

      <FilterBar>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Module scope</p>
        <ScopeChips params={params} />
        <p className="ml-auto text-xs text-muted">
          Showing {moduleScopeShort(params.module)} ·{" "}
          {summary.language.configured ? "coverage tracked" : "language not configured"}
        </p>
      </FilterBar>

      <CoverageMatrixCard
        params={params}
        summary={summary}
        reviewRows={reviewRows}
        missingRows={missingRows}
        allRows={allRows}
      />

      <ReadAloudMappingTable
        rows={reviewRows}
        languageName={summary.language.nameEnglish}
        configured={summary.language.configured}
      />
    </>
  );
}
