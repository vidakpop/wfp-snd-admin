/**
 * Coverage matrix card — walkthrough frame 18 ("Samburu coverage matrix")
 * extended per ticket WFP-41 with a third tab: the screens × languages
 * matrix. View tabs are deep-linkable search params (server-rendered).
 */
import Link from "next/link";
import { Card, CardHeader } from "@/components/ui";
import type {
  AllLanguagesRow,
  LanguageCoverageSummary,
  MatrixRow,
} from "@/lib/demo/languages";
import { AllLanguagesMatrix } from "./AllLanguagesMatrix";
import { coverageHref, moduleScopeLabel, type CoverageParams, type CoverageView } from "./coverageParams";
import { LanguageReviewTable } from "./LanguageReviewTable";

const VIEW_TABS: ReadonlyArray<{ id: CoverageView; label: (missing: number) => string }> = [
  { id: "review", label: () => "Review" },
  { id: "missing", label: (missing) => `Missing & in-review (${missing})` },
  { id: "all", label: () => "All languages" },
];

export function CoverageMatrixCard({
  params,
  summary,
  reviewRows,
  missingRows,
  allRows,
}: {
  params: CoverageParams;
  summary: LanguageCoverageSummary;
  reviewRows: MatrixRow[];
  missingRows: MatrixRow[];
  allRows: AllLanguagesRow[];
}) {
  const { language } = summary;
  return (
    <Card className="mb-6">
      <CardHeader
        title={`Coverage matrix — ${language.nameEnglish}`}
        description={`Languages / ${language.nameEnglish} · ${moduleScopeLabel(params.module)} · every text and audio key is linked to a stable screen ID and content version (mil_pkg_v1.0.0).`}
        actions={
          <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Coverage views">
            {VIEW_TABS.map((tab) => {
              const active = params.view === tab.id;
              return (
                <Link
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  href={coverageHref({ ...params, view: tab.id })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-mint font-semibold text-teal"
                      : "text-muted hover:bg-mint-soft hover:text-teal"
                  }`}
                >
                  {tab.label(missingRows.length)}
                </Link>
              );
            })}
          </div>
        }
      />
      {params.view === "all" ? (
        <AllLanguagesMatrix rows={allRows} />
      ) : params.view === "missing" ? (
        <LanguageReviewTable
          rows={missingRows}
          configured={language.configured}
          emptyTitle={language.configured ? "No missing or in-review assets" : "Nothing tracked yet"}
          emptyDescription={
            language.configured
              ? `All required text and read-aloud assets are approved for ${language.nameEnglish} in ${moduleScopeLabel(params.module).toLowerCase()}.`
              : `${language.nameEnglish} is not configured — coverage shows "—" until the screen-key list is drafted.`
          }
        />
      ) : (
        <LanguageReviewTable
          rows={reviewRows}
          configured={language.configured}
          emptyTitle="No screen keys in scope"
          emptyDescription="Choose a wider module scope to review coverage."
        />
      )}
    </Card>
  );
}
