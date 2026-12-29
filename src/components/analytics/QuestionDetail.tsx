import Link from "next/link";
import { Badge, Card, CardHeader, EmptyState, FreshnessNote } from "@/components/ui";
import { BandBar, type Band } from "./BandBar";
import { ExportButton } from "./ExportButton";
import { MetricStat, NoteCard } from "./MetricStat";
import {
  ANALYTICS_AS_OF,
  ANALYTICS_PERIOD,
  QUESTION_REVISION_NOTES,
  aggregateQuestions,
  filterQuestions,
  fmt,
  groupedMedianSeconds,
  languageLabel,
  num,
  pct,
  type QuestionStatRow,
  type ScopeFilter,
} from "@/lib/demo/analytics";

const EMPTY_SCOPE: ScopeFilter = { community: null, module: null, language: null, version: null };

interface Combo {
  languageId: string;
  contentVersion: string;
  rows: QuestionStatRow[];
}

/**
 * Question drill-down (server-rendered): response breakdown for the selected
 * language + exact content version, per-community detail and cross-version
 * comparison. Answer keys are never merged across versions (admin brief §07/§10).
 */
export function QuestionDetail({
  questionId,
  languageId,
  contentVersion,
}: {
  questionId: string;
  languageId: string | null;
  contentVersion: string | null;
}) {
  const allRows = questionRows(questionId);
  if (allRows.length === 0) {
    return (
      <Card>
        <EmptyState
          title="Question not found in received data"
          description={`No received events reference ${questionId}. The ID may not exist in this period, or its data may still be on an offline tablet.`}
          action={
            <Link href="/analytics/questions" className="text-sm font-medium text-teal hover:underline">
              ← Back to questions
            </Link>
          }
        />
      </Card>
    );
  }

  const combos = comboList(allRows);
  const selected =
    combos.find((c) => c.languageId === languageId && c.contentVersion === contentVersion) ??
    combos.find((c) => c.languageId === languageId) ??
    combos[0];
  const agg = aggregateQuestions(selected.rows);
  const isUnscored = allRows[0].unscored;
  const medianLatency = groupedMedianSeconds(agg.latencyBands);
  const activeMedian = selected.rows[0].medianActiveSec;
  const revisionNote = QUESTION_REVISION_NOTES[questionId];

  const attemptsBands: Band[] = [
    { label: "1 attempt (first correct)", count: agg.attempts.one, tone: "teal" },
    { label: "2 attempts", count: agg.attempts.two, tone: "mint" },
    { label: "3 attempts", count: agg.attempts.three, tone: "amber" },
    { label: "4+ attempts", count: agg.attempts.fourPlus, tone: "rose" },
    { label: "Retried, final incorrect", count: agg.attempts.unresolved, tone: "gray" },
    { label: "Incorrect, not retried", count: agg.attempts.abandoned, tone: "sky" },
  ];
  const latencyBands: Band[] = [
    { label: "< 10 s", count: agg.latencyBands.under10, tone: "teal" },
    { label: "10–30 s", count: agg.latencyBands.sec10to30, tone: "mint" },
    { label: "30–60 s", count: agg.latencyBands.sec30to60, tone: "amber" },
    { label: "> 60 s", count: agg.latencyBands.over60, tone: "rose" },
  ];

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge tone="teal">{questionId}</Badge>
        <Badge tone="mint">{selected.rows[0].moduleId}</Badge>
        <Badge tone="sky">{languageLabel(selected.languageId)}</Badge>
        <Badge tone="gray">{selected.contentVersion}</Badge>
        {isUnscored ? <Badge tone="amber">Unscored — excluded from accuracy</Badge> : <Badge tone="gray">Household self-guided</Badge>}
      </div>
      <p className="mb-1 text-sm text-muted">{allRows[0].label}</p>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <FreshnessNote asOf={ANALYTICS_AS_OF} />
        <ExportButton
          label="Export question data"
          scope={[
            `Question: ${questionId}`,
            `Language: ${languageLabel(selected.languageId)}`,
            `Version: ${selected.contentVersion}`,
            `Communities: all`,
            `Period: ${ANALYTICS_PERIOD.start} – ${ANALYTICS_PERIOD.end}`,
          ]}
        />
      </div>

      {combos.length > 1 ? (
        <Card className="mb-6">
          <CardHeader
            title="Language × version scope"
            description="Select an exact language and content version — incompatible answer keys are never merged."
          />
          <div className="flex flex-wrap gap-2 px-5 py-4">
            {combos.map((c) => {
              const isActive = c.languageId === selected.languageId && c.contentVersion === selected.contentVersion;
              return (
                <Link
                  key={`${c.languageId}|${c.contentVersion}`}
                  href={`/analytics/questions/${encodeURIComponent(questionId)}?lang=${c.languageId}&v=${c.contentVersion}`}
                  aria-current={isActive ? "page" : undefined}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? "border-teal bg-teal text-white"
                      : "border-border bg-white text-teal-dark hover:border-teal hover:bg-mint-soft"
                  }`}
                >
                  {languageLabel(c.languageId)} · {c.contentVersion}
                </Link>
              );
            })}
          </div>
        </Card>
      ) : null}

      <Card className="mb-6">
        <CardHeader
          title={`Response breakdown — ${languageLabel(selected.languageId)} · ${selected.contentVersion}`}
          description="Aggregated across all communities; every metric states its denominator and exclusions."
        />
        <div className="grid gap-3 px-5 py-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricStat
            label="Shown instances"
            value={fmt(agg.shown)}
            lines={[`${fmt(agg.eligibleToSkip)} eligible to skip`, `Unscored instances: ${fmt(agg.unscoredShown)} (excluded from accuracy)`]}
          />
          <MetricStat
            label="First correct"
            value={isUnscored ? "—" : pct(agg.firstCorrect, agg.scoredAnswered)}
            denominator={isUnscored ? undefined : num(agg.firstCorrect, agg.scoredAnswered)}
            lines={isUnscored ? ["Unscored question — excluded from accuracy"] : ["Correct first valid / first valid scored submissions", "Excludes skipped, timed-out, invalid"]}
          />
          <MetricStat
            label="Final correct"
            value={isUnscored ? "—" : pct(agg.finalCorrect, agg.scoredAnswered)}
            denominator={isUnscored ? undefined : num(agg.finalCorrect, agg.scoredAnswered)}
            lines={isUnscored ? ["Unscored question — excluded from accuracy"] : ["Last scored response correct / scored answered"]}
          />
          <MetricStat
            label="Requiring retry"
            value={isUnscored ? "—" : pct(agg.requiringRetry, agg.scoredAnswered)}
            denominator={isUnscored ? undefined : num(agg.requiringRetry, agg.scoredAnswered)}
            lines={["Scored instances with ≥ 2 attempts"]}
          />
          <MetricStat
            label="Explicit skips"
            value={pct(agg.explicitSkips, agg.eligibleToSkip)}
            denominator={num(agg.explicitSkips, agg.eligibleToSkip)}
            lines={["Explicit question_skipped / shown and eligible to skip"]}
          />
          <MetricStat
            label="Timed out without response"
            value={pct(agg.timeoutsNoResponse, agg.eligibleToSkip)}
            denominator={num(agg.timeoutsNoResponse, agg.eligibleToSkip)}
            lines={["Exited or timed out — distinct from skips"]}
          />
          <MetricStat
            label="Median first-response latency"
            value={medianLatency === null ? "—" : `${medianLatency} s`}
            lines={["Shown → first submitted, excl. background/idle", "Grouped estimate from the distribution below"]}
          />
          <MetricStat
            label="Median active question time"
            value={activeMedian === null ? "—" : `${activeMedian} s`}
            lines={["Includes retries, excludes pause", "Declared median for this language and version"]}
          />
        </div>
        <div className="grid gap-6 border-t border-border/70 px-5 py-4 lg:grid-cols-2">
          <BandBar
            bands={attemptsBands}
            caption={`Attempts-to-correct distribution — n = ${fmt(agg.scoredAnswered)} scored instances answered`}
          />
          <BandBar
            bands={latencyBands}
            caption={`First-response latency distribution — n = ${fmt(agg.scoredAnswered)} first valid scored submissions`}
          />
        </div>
      </Card>

      <Card className="mb-6">
        <CardHeader
          title="Per-community detail"
          description={`Exact version ${selected.contentVersion} · ${languageLabel(selected.languageId)} — received rows per community.`}
        />
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <thead>
              <tr className="table-head">
                <th scope="col" className="px-4 py-2.5 text-left">Community</th>
                <th scope="col" className="px-4 py-2.5 text-right">Shown</th>
                <th scope="col" className="px-4 py-2.5 text-right">First correct</th>
                <th scope="col" className="px-4 py-2.5 text-right">Final correct</th>
                <th scope="col" className="px-4 py-2.5 text-right">Retries</th>
                <th scope="col" className="px-4 py-2.5 text-right">Skipped</th>
                <th scope="col" className="px-4 py-2.5 text-right">Timed out</th>
                <th scope="col" className="px-4 py-2.5 text-right">Median 1st response</th>
              </tr>
            </thead>
            <tbody>
              {[...selected.rows]
                .sort((a, b) => a.community.localeCompare(b.community))
                .map((row) => {
                  const rowAgg = aggregateQuestions([row]);
                  return (
                    <tr key={row.community} className="table-row">
                      <td className="table-cell font-medium">{row.community}</td>
                      <td className="table-cell text-right tabular-nums">{fmt(rowAgg.shown)}</td>
                      <td className="table-cell text-right tabular-nums">
                        {row.unscored ? "—" : `${num(rowAgg.firstCorrect, rowAgg.scoredAnswered)} (${pct(rowAgg.firstCorrect, rowAgg.scoredAnswered)})`}
                      </td>
                      <td className="table-cell text-right tabular-nums">
                        {row.unscored ? "—" : `${num(rowAgg.finalCorrect, rowAgg.scoredAnswered)} (${pct(rowAgg.finalCorrect, rowAgg.scoredAnswered)})`}
                      </td>
                      <td className="table-cell text-right tabular-nums">{row.unscored ? "—" : fmt(rowAgg.requiringRetry)}</td>
                      <td className="table-cell text-right tabular-nums">{fmt(rowAgg.explicitSkips)}</td>
                      <td className="table-cell text-right tabular-nums">{fmt(rowAgg.timeoutsNoResponse)}</td>
                      <td className="table-cell text-right tabular-nums">
                        {row.medianLatencySec === null ? "—" : `${row.medianLatencySec} s`}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="mb-6">
        <CardHeader
          title="Language × version comparison"
          description="Same question across received languages and versions — compare, never merge."
        />
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead>
              <tr className="table-head">
                <th scope="col" className="px-4 py-2.5 text-left">Language</th>
                <th scope="col" className="px-4 py-2.5 text-left">Version</th>
                <th scope="col" className="px-4 py-2.5 text-right">Shown</th>
                <th scope="col" className="px-4 py-2.5 text-right">First correct</th>
                <th scope="col" className="px-4 py-2.5 text-right">Final correct</th>
                <th scope="col" className="px-4 py-2.5 text-right">Retry %</th>
                <th scope="col" className="px-4 py-2.5 text-right">Skips</th>
                <th scope="col" className="px-4 py-2.5 text-right">Median 1st response</th>
              </tr>
            </thead>
            <tbody>
              {combos.map((c) => {
                const cAgg = aggregateQuestions(c.rows);
                const cMedian = groupedMedianSeconds(cAgg.latencyBands);
                const isActive = c.languageId === selected.languageId && c.contentVersion === selected.contentVersion;
                return (
                  <tr key={`${c.languageId}|${c.contentVersion}`} className={`table-row ${isActive ? "bg-mint-soft/60" : ""}`}>
                    <td className="table-cell font-medium">{languageLabel(c.languageId)}</td>
                    <td className="table-cell text-muted">{c.contentVersion}</td>
                    <td className="table-cell text-right tabular-nums">{fmt(cAgg.shown)}</td>
                    <td className="table-cell text-right tabular-nums">
                      {cAgg.scoredAnswered === 0
                        ? "—"
                        : `${num(cAgg.firstCorrect, cAgg.scoredAnswered)} (${pct(cAgg.firstCorrect, cAgg.scoredAnswered)})`}
                    </td>
                    <td className="table-cell text-right tabular-nums">
                      {cAgg.scoredAnswered === 0
                        ? "—"
                        : `${num(cAgg.finalCorrect, cAgg.scoredAnswered)} (${pct(cAgg.finalCorrect, cAgg.scoredAnswered)})`}
                    </td>
                    <td className="table-cell text-right tabular-nums">{pct(cAgg.requiringRetry, cAgg.scoredAnswered)}</td>
                    <td className="table-cell text-right tabular-nums">
                      {fmt(cAgg.explicitSkips)} ({pct(cAgg.explicitSkips, cAgg.eligibleToSkip)})
                    </td>
                    <td className="table-cell text-right tabular-nums">{cMedian === null ? "—" : `${cMedian} s`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {revisionNote ? (
          <p className="border-t border-border/70 px-5 py-3 text-xs leading-relaxed text-amber">{revisionNote}</p>
        ) : null}
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        <NoteCard label="Interpretation">
          A high retry rate may reflect unclear instructions or genuine learning. Review the script and audio in
          the received language before concluding — flag for content/language review, not for punishment.
        </NoteCard>
        <NoteCard label="Received data only">
          Small-community denominators are shown as received; a device offline since the last sync may hold
          additional responses. Pending data is never shown as zero.
        </NoteCard>
      </div>
    </div>
  );
}

/* Local helpers (pure, deterministic). */

function questionRows(questionId: string): QuestionStatRow[] {
  return filterQuestions(EMPTY_SCOPE).filter((r) => r.questionId === questionId);
}

function comboList(rows: QuestionStatRow[]): Combo[] {
  const combos = new Map<string, Combo>();
  for (const row of rows) {
    const key = `${row.languageId}|${row.contentVersion}`;
    const existing = combos.get(key);
    if (existing) existing.rows.push(row);
    else
      combos.set(key, {
        languageId: row.languageId,
        contentVersion: row.contentVersion,
        rows: [row],
      });
  }
  return [...combos.values()].sort(
    (a, b) =>
      a.languageId.localeCompare(b.languageId) || a.contentVersion.localeCompare(b.contentVersion),
  );
}
