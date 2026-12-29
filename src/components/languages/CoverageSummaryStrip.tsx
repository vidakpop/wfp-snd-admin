/**
 * Per-language coverage summary strip (ticket WFP-41): n/n screens
 * translated, n/n read-aloud audio approved, workflow stage and the
 * package release flag. Each card is a deep-link to that language.
 */
import Link from "next/link";
import type { LanguageCoverageSummary } from "@/lib/demo/languages";
import { coverageHref, type CoverageParams } from "./coverageParams";
import { ReleaseBadge, StageChip } from "./statusChips";

export function CoverageSummaryStrip({
  summaries,
  params,
}: {
  summaries: LanguageCoverageSummary[];
  params: CoverageParams;
}) {
  return (
    <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {summaries.map((summary) => {
        const { language, ...counts } = summary;
        const active = language.code === params.lang;
        return (
          <Link
            key={language.language_id}
            href={coverageHref({ ...params, lang: language.code })}
            className={`block rounded-xl border bg-white px-4 py-3 shadow-[0_1px_2px_rgba(36,59,53,0.05)] transition-colors ${
              active ? "border-teal" : "border-border hover:border-teal/50"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-teal-dark">
                {language.nameNative}
                <span className="font-normal text-muted"> · {language.nameEnglish}</span>
              </p>
              {active ? (
                <span className="text-[10px] font-semibold uppercase tracking-wide text-teal">
                  Selected
                </span>
              ) : null}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
              <span>
                Text{" "}
                <span className="font-medium text-teal-dark">
                  {language.configured ? `${counts.textTranslated} / ${counts.textTotal}` : `— / ${counts.textTotal}`}
                </span>
              </span>
              <span>
                Audio{" "}
                <span className="font-medium text-teal-dark">
                  {language.configured ? `${counts.audioApproved} / ${counts.audioTotal}` : `— / ${counts.audioTotal}`}
                </span>
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <StageChip stage={language.stage} />
              <ReleaseBadge summary={summary} />
            </div>
          </Link>
        );
      })}
    </div>
  );
}
