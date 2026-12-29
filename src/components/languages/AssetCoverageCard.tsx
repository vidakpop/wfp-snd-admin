/**
 * Per-language asset coverage side card (walkthrough frame 17): text,
 * read-aloud, video narration, game and jingle availability for the
 * language currently in review, with a link into the coverage matrix.
 */
import { Card, CardHeader } from "@/components/ui";
import type { LanguageAssetBreakdown } from "@/lib/demo/languages";
import { CoverageCount } from "./statusChips";
import { LinkButton } from "./LinkButton";

export function AssetCoverageCard({ breakdown }: { breakdown: LanguageAssetBreakdown }) {
  const { language } = breakdown;
  return (
    <Card>
      <CardHeader
        title={`Language asset coverage — ${language.nameEnglish}`}
        description={`Illustrative counts for the MIL pathway (MIL01–06). ${language.note}`}
      />
      <ul className="divide-y divide-border/70">
        {breakdown.rows.map((row) => (
          <li key={row.label} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
            <div>
              <p className="text-sm font-medium text-teal-dark">{row.label}</p>
              <p className="text-xs text-muted">{row.hint}</p>
            </div>
            <CoverageCount
              done={row.done}
              total={row.total}
              configured={language.configured}
            />
          </li>
        ))}
      </ul>
      <div className="border-t border-border/70 px-5 py-4">
        <LinkButton href={`/languages/coverage?lang=${language.code}&module=all&view=review`}>
          Open translation matrix
        </LinkButton>
      </div>
    </Card>
  );
}
