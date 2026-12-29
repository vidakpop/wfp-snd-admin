/**
 * Language catalogue table — one row per approved language with stable IDs,
 * coverage counts, workflow/approval status, active flag, per-group
 * preference and per-row actions (admin brief §05, ticket WFP-41).
 */
import Link from "next/link";
import { Card, CardHeader } from "@/components/ui";
import type { LanguageCoverageSummary } from "@/lib/demo/languages";
import { HintedButton } from "./HintedButton";
import { ActiveChip, CoverageCount, StageChip } from "./statusChips";

export function LanguageCatalogueTable({
  summaries,
}: {
  summaries: LanguageCoverageSummary[];
}) {
  return (
    <Card>
      <CardHeader
        title="Language catalogue"
        description="Dec 29 meeting decision — five languages approved for the Samburu programme. Stable language IDs are independent of display labels."
      />
      <div className="max-w-full overflow-x-auto">
        <table className="w-full min-w-[900px] text-left">
          <thead className="table-head">
            <tr>
              <th scope="col" className="px-4 py-2.5">Language</th>
              <th scope="col" className="px-4 py-2.5">Language ID · locale</th>
              <th scope="col" className="px-4 py-2.5">Text coverage</th>
              <th scope="col" className="px-4 py-2.5">Audio coverage</th>
              <th scope="col" className="px-4 py-2.5">Approval status</th>
              <th scope="col" className="px-4 py-2.5">Active</th>
              <th scope="col" className="px-4 py-2.5">Preferred by</th>
              <th scope="col" className="px-4 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {summaries.map(({ language, ...counts }) => (
              <tr key={language.language_id} className="table-row">
                <td className="table-cell">
                  <p className="font-medium text-teal-dark">{language.nameNative}</p>
                  <p className="text-xs text-muted">{language.nameEnglish}</p>
                </td>
                <td className="table-cell">
                  <p className="font-mono text-xs text-teal-dark">{language.language_id}</p>
                  <p className="text-xs text-muted">
                    {language.code} · {language.locale}
                  </p>
                </td>
                <td className="table-cell">
                  <CoverageCount
                    done={counts.textTranslated}
                    total={counts.textTotal}
                    configured={language.configured}
                  />
                </td>
                <td className="table-cell">
                  <CoverageCount
                    done={counts.audioApproved}
                    total={counts.audioTotal}
                    configured={language.configured}
                  />
                </td>
                <td className="table-cell">
                  <StageChip stage={language.stage} />
                  <p className="mt-1 text-xs text-muted">
                    {language.isMaster
                      ? "Master text source"
                      : `Fallback: ${language.fallbackCode ?? "—"} (approved)`}
                  </p>
                </td>
                <td className="table-cell">
                  <ActiveChip isActive={language.isActive} />
                </td>
                <td className="table-cell">
                  {language.preferredByGroups.length > 0 ? (
                    <span className="flex flex-wrap gap-1">
                      {language.preferredByGroups.map((g) => (
                        <span
                          key={g}
                          className="rounded border border-border bg-white px-1.5 py-0.5 font-mono text-[10px] text-teal"
                        >
                          {g}
                        </span>
                      ))}
                    </span>
                  ) : (
                    <span className="text-sm text-muted">—</span>
                  )}
                </td>
                <td className="table-cell text-right">
                  <span className="inline-flex items-center gap-2">
                    <Link
                      href={`/languages/coverage?lang=${language.code}&module=all&view=review`}
                      className="text-sm font-medium text-teal underline-offset-2 hover:underline"
                    >
                      Coverage
                    </Link>
                    <HintedButton
                      variant="secondary"
                      className="px-3 py-1.5 text-xs"
                      title="Demo build — language configuration opens here (active status, fallback, preferences)"
                    >
                      Configure
                    </HintedButton>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
        Language choice may be facilitator-controlled for group sessions; participant-level
        preference is stored on the participant record. Only approved language versions can be
        included in releases.
      </p>
    </Card>
  );
}
