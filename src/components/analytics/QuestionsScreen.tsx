"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge, Card, CardHeader, EmptyState, FilterBar, FilterSelect, FreshnessNote } from "@/components/ui";
import { ExportButton } from "./ExportButton";
import { MetricStat, NoteCard } from "./MetricStat";
import {
  ANALYTICS_AS_OF,
  ANALYTICS_PERIOD,
  COMMUNITIES,
  HOUSEHOLD_MODULES,
  NULLABLE_FILTER,
  SHOW_DEMO_NOTE,
  aggregateQuestions,
  filterQuestions,
  fmt,
  groupedMedianSeconds,
  languageIdFromLabel,
  languageLabel,
  num,
  pct,
  questionSummaries,
  type ScopeFilter,
} from "@/lib/demo/analytics";

const COMMUNITY_ALL = "All communities";
const MODULE_ALL = "All household modules";
const LANGUAGE_ALL = "All languages";
const VERSION_ALL = "All versions";
const VERSIONS = ["v1.0.0", "v1.1.0"];

export function QuestionsScreen() {
  const [community, setCommunity] = useState(COMMUNITY_ALL);
  const [moduleId, setModuleId] = useState(MODULE_ALL);
  const [language, setLanguage] = useState(LANGUAGE_ALL);
  const [version, setVersion] = useState(VERSION_ALL);

  const f: ScopeFilter = {
    community: NULLABLE_FILTER(community),
    module: NULLABLE_FILTER(moduleId),
    language: languageIdFromLabel(language),
    version: NULLABLE_FILTER(version),
  };
  const rows = questionSummaries(f);
  const totals = aggregateQuestions(filterQuestions(f));
  const medianLatency = groupedMedianSeconds(totals.latencyBands);

  const scopeChips = [
    `Scope: household self-guided scored questions`,
    `Community: ${community}`,
    `Module: ${moduleId}`,
    `Language: ${language}`,
    `Version: ${version}`,
    `Period: ${ANALYTICS_PERIOD.start} – ${ANALYTICS_PERIOD.end}`,
  ];

  return (
    <div>
      <p className="mb-2 text-lg font-semibold tracking-tight text-foreground">
        Questions • PBW household{" "}
        {moduleId === MODULE_ALL ? "— all modules" : moduleId}
      </p>
      <FilterBar>
        <FilterSelect label="Module" options={[MODULE_ALL, ...HOUSEHOLD_MODULES.map((m) => m.id)]} value={moduleId} onChange={setModuleId} />
        <FilterSelect label="Language" options={[LANGUAGE_ALL, "Samburu", "Swahili"]} value={language} onChange={setLanguage} />
        <FilterSelect label="Version" options={[VERSION_ALL, ...VERSIONS]} value={version} onChange={setVersion} />
        <FilterSelect label="Community" options={[COMMUNITY_ALL, ...COMMUNITIES]} value={community} onChange={setCommunity} />
        <span className="flex-1" />
        <ExportButton label="Export question data" scope={scopeChips} />
      </FilterBar>
      <p className="mb-4 text-xs text-muted">
        Facilitator-guided group screens are unscored discussion and game activities — group engagement is
        reported on the Group sessions tab. Attempt-level exports use coded IDs only.
      </p>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <FreshnessNote asOf={ANALYTICS_AS_OF} />
        {SHOW_DEMO_NOTE ? <p className="text-xs text-muted">Synthetic demo fixtures — no real participant data.</p> : null}
      </div>

      <Card className="mb-6">
        <CardHeader
          title="Scope totals — received scored responses"
          description="Aggregates for the active filters; excludes unscored, skipped, timed-out and invalid submissions."
        />
        <div className="grid gap-3 px-5 py-4 sm:grid-cols-2 xl:grid-cols-6">
          <MetricStat
            label="First correct"
            value={pct(totals.firstCorrect, totals.scoredAnswered)}
            denominator={num(totals.firstCorrect, totals.scoredAnswered)}
            lines={["Correct first valid / first scored submissions"]}
          />
          <MetricStat
            label="Final correct"
            value={pct(totals.finalCorrect, totals.scoredAnswered)}
            denominator={num(totals.finalCorrect, totals.scoredAnswered)}
            lines={["Last scored response correct / scored answered"]}
          />
          <MetricStat
            label="Median 1st response"
            value={medianLatency === null ? "—" : `${medianLatency} s`}
            lines={["Shown → first submitted, excl. background/idle"]}
          />
          <MetricStat
            label="Requiring retry"
            value={pct(totals.requiringRetry, totals.scoredAnswered)}
            lines={["Scored instances with ≥ 2 attempts"]}
          />
          <MetricStat
            label="Explicit skips"
            value={pct(totals.explicitSkips, totals.eligibleToSkip)}
            lines={["Explicit skips / shown and eligible to skip"]}
          />
          <MetricStat
            label="Timed out"
            value={pct(totals.timeoutsNoResponse, totals.eligibleToSkip)}
            lines={["Exited without response — distinct from skips"]}
          />
        </div>
      </Card>

      <Card className="mb-6">
        <CardHeader
          title="Questions"
          description="Question ID + version + language — never merge incompatible answer keys. Drill into a question for its response breakdown."
        />
        {rows.length === 0 ? (
          <EmptyState
            title="No questions in this scope"
            description="No received question data matches the active filters (—). Pending device data is never shown as zero."
          />
        ) : (
          <div className="max-w-full overflow-x-auto">
            <table className="w-full min-w-[1080px]">
              <thead>
                <tr className="table-head">
                  <th scope="col" className="px-4 py-2.5 text-left">Question</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Module</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Language</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Version</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Shown</th>
                  <th scope="col" className="px-4 py-2.5 text-right">1st correct</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Final correct</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Median time</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Retries</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Skipped</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Timed out</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const agg = row.aggregate;
                  return (
                    <tr key={`${row.questionId}|${row.languageId}|${row.contentVersion}`} className="table-row">
                      <td className="table-cell">
                        <span className="font-medium">{row.questionId}</span>
                        {row.unscored ? (
                          <span className="ml-2">
                            <Badge tone="gray">Unscored</Badge>
                          </span>
                        ) : null}
                        <span className="block text-xs text-muted">{row.label}</span>
                      </td>
                      <td className="table-cell">{row.moduleId}</td>
                      <td className="table-cell">{languageLabel(row.languageId)}</td>
                      <td className="table-cell text-muted">{row.contentVersion}</td>
                      <td className="table-cell text-right tabular-nums">{fmt(agg.shown)}</td>
                      <td className="table-cell text-right tabular-nums">
                        {row.unscored ? (
                          <span title="Unscored question — excluded from accuracy">—</span>
                        ) : (
                          <>
                            {num(agg.firstCorrect, agg.scoredAnswered)}{" "}
                            <span className="text-muted">({pct(agg.firstCorrect, agg.scoredAnswered)})</span>
                          </>
                        )}
                      </td>
                      <td className="table-cell text-right tabular-nums">
                        {row.unscored ? "—" : <>{num(agg.finalCorrect, agg.scoredAnswered)} <span className="text-muted">({pct(agg.finalCorrect, agg.scoredAnswered)})</span></>}
                      </td>
                      <td className="table-cell text-right tabular-nums">
                        {row.unscored || row.medianLatencySec === null ? "—" : `${row.medianLatencySec} s`}
                        {row.medianEstimate ? <span className="block text-[11px] text-muted">grouped est.</span> : null}
                      </td>
                      <td className="table-cell text-right tabular-nums">
                        {row.unscored ? "—" : <>{fmt(agg.requiringRetry)} <span className="text-muted">({pct(agg.requiringRetry, agg.scoredAnswered)})</span></>}
                      </td>
                      <td className="table-cell text-right tabular-nums">
                        {fmt(agg.explicitSkips)} <span className="text-muted">({pct(agg.explicitSkips, agg.eligibleToSkip)})</span>
                      </td>
                      <td className="table-cell text-right tabular-nums">{fmt(agg.timeoutsNoResponse)}</td>
                      <td className="table-cell text-right">
                        <Link
                          href={`/analytics/questions/${encodeURIComponent(row.questionId)}?lang=${row.languageId}&v=${row.contentVersion}`}
                          className="text-sm font-medium text-teal hover:underline"
                        >
                          Details →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid gap-3 md:grid-cols-3">
        <NoteCard label="Granularity">
          Question ID + version + language; never merge incompatible answer keys. Historical analytics reference
          the exact content version actually viewed.
        </NoteCard>
        <NoteCard label="Interpretation">
          First correct = correct first valid answers / first scored answers; final accuracy reported
          separately. A high retry rate may reflect unclear instructions or genuine learning — review
          script/audio before concluding.
        </NoteCard>
        <NoteCard label="Time">
          Median first-response latency excludes background and idle time; skipped questions are reported
          separately from abandonment (timeouts without response).
        </NoteCard>
      </div>
    </div>
  );
}
