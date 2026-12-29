/**
 * Release gate card — the "Block release" flag for the selected language
 * (ticket WFP-41 / admin brief §05): publishing is blocked while approved
 * text or audio coverage is missing; fallback preview is explicit only.
 */
import { Badge, Card, CardHeader } from "@/components/ui";
import type { LanguageCoverageSummary } from "@/lib/demo/languages";
import { HintedButton } from "./HintedButton";
import { ReleaseBadge } from "./statusChips";

export function ReleaseGateCard({ summary }: { summary: LanguageCoverageSummary }) {
  const { language, ...counts } = summary;
  const segments: string[] = [];
  if (counts.missingRequired > 0) segments.push(`${counts.missingRequired} missing`);
  if (counts.draftRequired > 0) segments.push(`${counts.draftRequired} in draft`);
  if (counts.inReviewRequired > 0) segments.push(`${counts.inReviewRequired} in review`);

  const gateLine = !language.configured
    ? "Not configured — draft the screen-key list and assign translators before release."
    : counts.gate === "cleared"
      ? "All required text and read-aloud assets are approved — this language package can be included in releases."
      : counts.gate === "blocked"
        ? `${counts.missingRequired + counts.draftRequired} required assets not approved (${segments.join(" · ")}) — this language package cannot be released.`
        : `All required assets are present, but ${counts.inReviewRequired} are still in approval review — this language package cannot be released.`;

  const tone = !language.configured
    ? "sky"
    : counts.gate === "cleared"
      ? "mint"
      : counts.gate === "review"
        ? "amber"
        : "rose";

  return (
    <Card className={tone === "rose" ? "border-rose/40" : undefined}>
      <CardHeader
        title={`Release gate — ${language.nameEnglish}`}
        description="Publish is blocked while approved coverage is missing (admin brief §05)."
        actions={<ReleaseBadge summary={summary} />}
      />
      <div className="space-y-3 px-5 py-4">
        <p
          className={`text-sm font-medium ${
            tone === "rose" ? "text-rose" : tone === "amber" ? "text-amber" : tone === "mint" ? "text-teal" : "text-sky"
          }`}
        >
          {gateLine}
        </p>
        <ul className="space-y-1 text-xs text-muted">
          <li>
            Text coverage:{" "}
            <span className="font-medium text-teal-dark">
              {language.configured
                ? `${counts.textTranslated} / ${counts.textTotal} screens translated (${counts.textApproved} approved)`
                : "— not configured"}
            </span>
          </li>
          <li>
            Read-aloud coverage:{" "}
            <span className="font-medium text-teal-dark">
              {language.configured
                ? `${counts.audioApproved} / ${counts.audioTotal} clips approved`
                : "— not configured"}
            </span>
          </li>
          <li>
            Fallback preview:{" "}
            {language.fallbackCode ? (
              <span className="font-medium text-teal-dark">
                {language.fallbackCode} (explicitly approved) — flagged, never silent
              </span>
            ) : (
              <span className="font-medium text-teal-dark">master text source</span>
            )}
          </li>
        </ul>
        {language.configured && counts.gate !== "cleared" ? (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <HintedButton
              variant="secondary"
              className="px-3 py-1.5 text-xs"
              title="Demo build — exports the missing-asset list as CSV"
            >
              Export missing list
            </HintedButton>
            <HintedButton
              variant="secondary"
              className="px-3 py-1.5 text-xs"
              title="Demo build — sends the selected keys to the linguistic reviewer"
            >
              Review selected
            </HintedButton>
          </div>
        ) : null}
        {!language.configured ? (
          <p className="text-xs text-muted">
            <Badge tone="gray">Planned</Badge>{" "}
            <span className="ml-1">Dec 29 meeting addition — no coverage tracked yet.</span>
          </p>
        ) : null}
      </div>
    </Card>
  );
}
