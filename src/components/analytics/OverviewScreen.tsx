"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  FilterBar,
  FilterSelect,
  FreshnessNote,
  StatCard,
} from "@/components/ui";
import { BandBar, type Band } from "./BandBar";
import { EffectivenessNote, MetricStat, NoteCard } from "./MetricStat";
import { ExportButton } from "./ExportButton";
import {
  ANALYTICS_AS_OF,
  ANALYTICS_PERIOD,
  COMMUNITIES,
  HOUSEHOLD_MODULES,
  IDLE_CUTOFF_SECONDS,
  NULLABLE_FILTER,
  SHOW_DEMO_NOTE,
  SYNC_COVERAGE_NOTE,
  WATCH_THRESHOLD_PCT,
  accuracyByModuleLanguageVersion,
  activeSummary,
  aggregateQuestions,
  completionByModule,
  completionTotals,
  facilitatorLoginSummary,
  filterGroupSessions,
  filterQuestions,
  fmt,
  fmtHours,
  groupedMedianSeconds,
  groupSessionSummary,
  languageIdFromLabel,
  languageLabel,
  mediaByModuleLanguage,
  mediaSummary,
  num,
  pct,
  readAloudTop,
  reachSummary,
  type ModuleCompletion,
  type ScopeFilter,
} from "@/lib/demo/analytics";

const COMMUNITY_ALL = "All communities";
const AUDIENCE_ALL = "All learning modes";
const AUDIENCE_HOUSEHOLD = "PBW household (self-guided)";
const AUDIENCE_GROUP = "Facilitator groups (MIL · HUSBAND)";
const MODULE_ALL = "All household modules";
const LANGUAGE_ALL = "All languages";
const VERSION_ALL = "All versions";
const VERSIONS = ["v1.0.0", "v1.1.0"];

function CompletionTable({ mods }: { mods: ModuleCompletion[] }) {
  if (mods.length === 0) {
    return <EmptyState title="No completion data in this scope" description="No assigned module-instances match the active filters (—)." />;
  }
  return (
    <div className="max-w-full overflow-x-auto">
      <table className="w-full min-w-[760px]">
        <thead>
          <tr className="table-head">
            <th scope="col" className="px-4 py-2.5 text-left">Module</th>
            <th scope="col" className="px-4 py-2.5 text-left">Title</th>
            <th scope="col" className="px-4 py-2.5 text-right">Assigned</th>
            <th scope="col" className="px-4 py-2.5 text-right">Started</th>
            <th scope="col" className="px-4 py-2.5 text-right">Completed</th>
            <th scope="col" className="px-4 py-2.5 text-right">Completed / assigned</th>
            <th scope="col" className="px-4 py-2.5 text-right">Started → completed</th>
          </tr>
        </thead>
        <tbody>
          {mods.map((m) => {
            const meta = HOUSEHOLD_MODULES.find((x) => x.id === m.moduleId);
            return (
              <tr key={m.moduleId} className="table-row">
                <td className="table-cell font-medium">{m.moduleId}</td>
                <td className="table-cell text-muted">{meta?.title ?? "—"}</td>
                <td className="table-cell text-right tabular-nums">{fmt(m.assigned)}</td>
                <td className="table-cell text-right tabular-nums">{fmt(m.started)}</td>
                <td className="table-cell text-right tabular-nums">{fmt(m.completed)}</td>
                <td className="table-cell text-right tabular-nums">
                  <span className="mr-2 inline-block h-1.5 w-16 align-middle rounded-full bg-offwhite">
                    <span
                      className="block h-1.5 rounded-full bg-teal"
                      style={{ width: `${m.assigned > 0 ? Math.round((m.completed / m.assigned) * 100) : 0}%` }}
                    />
                  </span>
                  {num(m.completed, m.assigned)} ({pct(m.completed, m.assigned)})
                </td>
                <td className="table-cell text-right tabular-nums">{num(m.completed, m.started)} ({pct(m.completed, m.started)})</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function OverviewScreen() {
  const [community, setCommunity] = useState(COMMUNITY_ALL);
  const [audience, setAudience] = useState(AUDIENCE_ALL);
  const [moduleId, setModuleId] = useState(MODULE_ALL);
  const [language, setLanguage] = useState(LANGUAGE_ALL);
  const [version, setVersion] = useState(VERSION_ALL);

  const f: ScopeFilter = {
    community: NULLABLE_FILTER(community),
    module: NULLABLE_FILTER(moduleId),
    language: languageIdFromLabel(language),
    version: NULLABLE_FILTER(version),
  };
  const householdScope = audience !== AUDIENCE_GROUP;
  const groupScope = audience !== AUDIENCE_HOUSEHOLD;
  const filtersActive =
    community !== COMMUNITY_ALL ||
    audience !== AUDIENCE_ALL ||
    moduleId !== MODULE_ALL ||
    language !== LANGUAGE_ALL ||
    version !== VERSION_ALL;
  const resetFilters = (): void => {
    setCommunity(COMMUNITY_ALL);
    setAudience(AUDIENCE_ALL);
    setModuleId(MODULE_ALL);
    setLanguage(LANGUAGE_ALL);
    setVersion(VERSION_ALL);
  };

  const reach = reachSummary(f.community);
  const facilitators = facilitatorLoginSummary(f.community);
  const completionMods = completionByModule({ community: f.community, module: f.module });
  const completionTotal = completionTotals(completionMods);
  const questions = aggregateQuestions(filterQuestions(f));
  const medianLatency = groupedMedianSeconds(questions.latencyBands);
  const mlv = accuracyByModuleLanguageVersion(f);
  const media = mediaSummary(f);
  const mediaMl = mediaByModuleLanguage(f);
  const readAloud = readAloudTop({ module: f.module, language: f.language });
  const active = activeSummary({ community: f.community, module: f.module, language: f.language });
  const groupRows = filterGroupSessions({ community: f.community, audience: null, moduleId: null, status: null });
  const group = groupSessionSummary(groupRows);

  const scopeChips = [
    `Audience: ${audience}`,
    `Community: ${community}`,
    `Module: ${moduleId}`,
    `Language: ${language}`,
    `Version: ${version}`,
    `Period: ${ANALYTICS_PERIOD.start} – ${ANALYTICS_PERIOD.end} (event occurrence)`,
  ];

  const latencyBands: Band[] = [
    { label: "< 10 s", count: questions.latencyBands.under10, tone: "teal" },
    { label: "10–30 s", count: questions.latencyBands.sec10to30, tone: "mint" },
    { label: "30–60 s", count: questions.latencyBands.sec30to60, tone: "amber" },
    { label: "> 60 s", count: questions.latencyBands.over60, tone: "rose" },
  ];
  const attemptsBands: Band[] = [
    { label: "1 attempt (first correct)", count: questions.attempts.one, tone: "teal" },
    { label: "2 attempts", count: questions.attempts.two, tone: "mint" },
    { label: "3 attempts", count: questions.attempts.three, tone: "amber" },
    { label: "4+ attempts", count: questions.attempts.fourPlus, tone: "rose" },
    { label: "Retried, final incorrect", count: questions.attempts.unresolved, tone: "gray" },
    { label: "Incorrect, not retried", count: questions.attempts.abandoned, tone: "sky" },
  ];
  const activeBands: Band[] = [
    { label: "< 10 min", count: active.buckets.under10, tone: "teal" },
    { label: "10–20 min", count: active.buckets.min10to20, tone: "mint" },
    { label: "20–30 min", count: active.buckets.min20to30, tone: "amber" },
    { label: "> 30 min", count: active.buckets.over30, tone: "rose" },
  ];

  return (
    <div>
      <FilterBar>
        <FilterSelect label="Audience / mode" options={[AUDIENCE_ALL, AUDIENCE_HOUSEHOLD, AUDIENCE_GROUP]} value={audience} onChange={setAudience} />
        <FilterSelect label="Community" options={[COMMUNITY_ALL, ...COMMUNITIES]} value={community} onChange={setCommunity} />
        <FilterSelect label="Module (household)" options={[MODULE_ALL, ...HOUSEHOLD_MODULES.map((m) => m.id)]} value={moduleId} onChange={setModuleId} />
        <FilterSelect label="Language" options={[LANGUAGE_ALL, "Samburu", "Swahili"]} value={language} onChange={setLanguage} />
        <FilterSelect label="Version" options={[VERSION_ALL, ...VERSIONS]} value={version} onChange={setVersion} />
        <span className="text-xs text-muted">
          Period {ANALYTICS_PERIOD.start} – {ANALYTICS_PERIOD.end} (event occurrence)
        </span>
        <span className="flex-1" />
        {filtersActive ? (
          <Button variant="ghost" onClick={resetFilters}>
            Reset filters
          </Button>
        ) : null}
        <ExportButton label="Export metrics" scope={scopeChips} />
      </FilterBar>
      <p className="mb-4 text-xs text-muted">
        Module, language and version filters scope question, media and active-time metrics; community scopes
        every section. Exports inherit all active filters.
      </p>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <FreshnessNote asOf={ANALYTICS_AS_OF} />
        <p className="text-xs text-muted">{SYNC_COVERAGE_NOTE}</p>
      </div>
      {SHOW_DEMO_NOTE ? (
        <p className="mb-6 text-xs text-muted">Synthetic demo fixtures — no real participant data.</p>
      ) : null}

      {/* Login & reach — §10: participant logins, eligible activity and facilitator logins reported separately */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Participants reached"
          value={fmt(reach.reachedLogins)}
          denominator={`${fmt(reach.assigned)} assigned`}
          hint={`Distinct participant codes with successful login (${pct(reach.reachedLogins, reach.assigned)} of assigned) · distinct codes with eligible activity ${fmt(reach.eligibleActivity)} reported separately`}
        />
        <StatCard
          label="Facilitator logins"
          value={fmt(facilitators.logins)}
          hint={`${facilitators.facilitators} facilitators · reported separately from participant reach · ${facilitators.failed} failed facilitator logins diagnostic only`}
        />
        <StatCard
          label="Failed logins (diagnostic)"
          tone="amber"
          value={fmt(reach.failedAttempts)}
          hint={`${fmt(reach.failedCodes)} distinct codes · unsuccessful logins are diagnostic only — never counted as reach or activity`}
        />
        <StatCard
          label="Group sessions delivered"
          value={fmt(group.delivered)}
          denominator={`${fmt(group.planned)} planned`}
          hint={`Completed / planned, confirmed by received data · ${group.syncPending} field-reported awaiting sync, not counted undelivered`}
        />
      </div>

      {householdScope ? (
        <>
          {/* Completion — §10: assigned denominator; started-to-completed separate */}
          <Card className="mb-6">
            <CardHeader
              title="Completion — household self-guided (PBW)"
              description="Distinct eligible assigned participants who completed / assigned; started-to-completed reported separately."
            />
            <div className="grid gap-3 px-5 py-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricStat
                label="Module completions"
                value={fmt(completionTotal.completed)}
                denominator={`${fmt(completionTotal.started)} started`}
                lines={[
                  `${pct(completionTotal.completed, completionTotal.started)} of started · ${num(completionTotal.completed, completionTotal.assigned)} of assigned module-instances (${pct(completionTotal.completed, completionTotal.assigned)})`,
                  "Counted from received module_complete events only",
                ]}
              />
              {f.module ? (
                <MetricStat
                  label={`Participants completing ${f.module}`}
                  value={fmt(completionMods[0]?.completed ?? 0)}
                  denominator={`${fmt(completionMods[0]?.started ?? 0)} started`}
                  lines={[
                    `${pct(completionMods[0]?.completed ?? 0, completionMods[0]?.started ?? 0)} started-to-completed`,
                    "One completion per participant per module",
                  ]}
                />
              ) : (
                <MetricStat
                  label="Participants completing ≥ 1 module"
                  value={fmt(reach.completersAny)}
                  denominator={`${fmt(reach.assigned)} assigned`}
                  lines={[
                    `${pct(reach.completersAny, reach.assigned)} of assigned`,
                    `Started → completed: ${num(reach.completersAny, reach.startersAny)} (${pct(reach.completersAny, reach.startersAny)}) — reported separately`,
                  ]}
                />
              )}
              <MetricStat
                label="Participants starting ≥ 1 module"
                value={fmt(reach.startersAny)}
                denominator={`${fmt(reach.assigned)} assigned`}
                lines={[
                  `${pct(reach.startersAny, reach.assigned)} of assigned · distinct starters, not module-instances`,
                  `Distinct codes with eligible activity: ${fmt(reach.eligibleActivity)} (logins ${fmt(reach.reachedLogins)}) — all three reported separately`,
                ]}
              />
              <MetricStat
                label="Assigned module-instances"
                value={fmt(completionTotal.assigned)}
                lines={[
                  `Started ${fmt(completionTotal.started)} · completed ${fmt(completionTotal.completed)}`,
                  "Denominator: modules assigned and due in period",
                ]}
              />
            </div>
            <div className="border-t border-border/70">
              <CompletionTable mods={completionMods} />
            </div>
          </Card>

          {/* Question response quality — §10: first-attempt accuracy, final accuracy, retries, skip vs timeout */}
          <Card className="mb-6">
            <CardHeader
              title="Question response quality"
              description="First-attempt accuracy per module / language / version; skips and timeouts kept distinct."
            />
            <div className="grid gap-3 px-5 py-4 sm:grid-cols-2 xl:grid-cols-3">
              <MetricStat
                label="First-attempt accuracy"
                value={pct(questions.firstCorrect, questions.scoredAnswered)}
                denominator={num(questions.firstCorrect, questions.scoredAnswered)}
                lines={[
                  "Correct first valid submissions / all first valid scored submissions",
                  `Excludes ${fmt(questions.unscoredShown)} unscored instances, skipped, timed-out and invalid submissions`,
                ]}
              />
              <MetricStat
                label="Final accuracy"
                value={pct(questions.finalCorrect, questions.scoredAnswered)}
                denominator={num(questions.finalCorrect, questions.scoredAnswered)}
                lines={[
                  "Last scored response correct / scored questions answered",
                  "Unanswered, skipped and timed-out instances excluded",
                ]}
              />
              <MetricStat
                label="Requiring retry"
                value={pct(questions.requiringRetry, questions.scoredAnswered)}
                denominator={num(questions.requiringRetry, questions.scoredAnswered)}
                lines={["Scored instances that submitted ≥ 2 attempts", "Attempts-to-correct distribution below"]}
              />
              <MetricStat
                label="Median first-response latency"
                value={medianLatency === null ? "—" : `${medianLatency} s`}
                lines={[
                  "Question shown → first submitted, excluding background/idle periods",
                  "Grouped estimate from the distribution below; skipped questions reported separately",
                ]}
              />
              <MetricStat
                label="Explicit skips"
                value={pct(questions.explicitSkips, questions.eligibleToSkip)}
                denominator={num(questions.explicitSkips, questions.eligibleToSkip)}
                lines={["Explicit question_skipped events / questions shown and eligible to skip", "Deliberate skips only — never merged with timeouts"]}
              />
              <MetricStat
                label="Timed out without response"
                value={pct(questions.timeoutsNoResponse, questions.eligibleToSkip)}
                denominator={num(questions.timeoutsNoResponse, questions.eligibleToSkip)}
                lines={["Exited or timed out without a submission / questions shown", "Reported separately from skips — a timeout is not classified as a skip"]}
              />
            </div>
            <div className="grid gap-6 border-t border-border/70 px-5 py-4 lg:grid-cols-2">
              <BandBar
                bands={latencyBands}
                caption={`First-response latency distribution — n = ${fmt(questions.scoredAnswered)} first valid scored submissions (skips and timeouts excluded)`}
              />
              <BandBar
                bands={attemptsBands}
                caption={`Attempts-to-correct distribution — n = ${fmt(questions.scoredAnswered)} scored instances answered`}
              />
            </div>
            <div className="border-t border-border/70">
              <div className="max-w-full overflow-x-auto">
                <table className="w-full min-w-[820px]">
                  <thead>
                    <tr className="table-head">
                      <th scope="col" className="px-4 py-2.5 text-left">Module</th>
                      <th scope="col" className="px-4 py-2.5 text-left">Language</th>
                      <th scope="col" className="px-4 py-2.5 text-left">Version</th>
                      <th scope="col" className="px-4 py-2.5 text-right">Shown</th>
                      <th scope="col" className="px-4 py-2.5 text-right">First correct</th>
                      <th scope="col" className="px-4 py-2.5 text-right">Final correct</th>
                      <th scope="col" className="px-4 py-2.5 text-right">Retry %</th>
                      <th scope="col" className="px-4 py-2.5 text-right">Median 1st response</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mlv.length === 0 ? (
                      <tr className="table-row">
                        <td colSpan={8} className="table-cell text-muted">
                          No scored question data in this scope (—).
                        </td>
                      </tr>
                    ) : (
                      mlv.map((r) => (
                        <tr key={`${r.moduleId}|${r.languageId}|${r.contentVersion}`} className="table-row">
                          <td className="table-cell font-medium">{r.moduleId}</td>
                          <td className="table-cell">{languageLabel(r.languageId)}</td>
                          <td className="table-cell text-muted">{r.contentVersion}</td>
                          <td className="table-cell text-right tabular-nums">{fmt(r.shown)}</td>
                          <td className="table-cell text-right tabular-nums">
                            {num(r.firstCorrect, r.scoredAnswered)} ({pct(r.firstCorrect, r.scoredAnswered)})
                          </td>
                          <td className="table-cell text-right tabular-nums">
                            {num(r.finalCorrect, r.scoredAnswered)} ({pct(r.finalCorrect, r.scoredAnswered)})
                          </td>
                          <td className="table-cell text-right tabular-nums">{pct(r.requiringRetry, r.scoredAnswered)}</td>
                          <td className="table-cell text-right tabular-nums">{r.medianLatencySec === null ? "—" : `${r.medianLatencySec} s`}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <p className="px-5 py-3 text-[11px] text-muted">
                First-attempt accuracy reported per module, language and content version — historical results
                reference the exact version actually viewed and are never recalculated against a new answer key.
              </p>
            </div>
          </Card>

          {/* Video & narration — §10: plays, replays, coverage, completed threshold, read-aloud replays */}
          <Card className="mb-6">
            <CardHeader
              title="Video & narration engagement"
              description={`Unique plays, replay events and watch coverage excluding seek gaps; completed plays at ≥ ${WATCH_THRESHOLD_PCT}% coverage.`}
            />
            <div className="grid gap-3 px-5 py-4 sm:grid-cols-2 xl:grid-cols-5">
              <MetricStat
                label="Video plays"
                value={fmt(media.videoPlays)}
                lines={["Unique play instances of module story videos", "Household self-guided sessions in scope"]}
              />
              <MetricStat
                label="Video replays"
                value={fmt(media.videoReplays)}
                lines={[
                  "Replay events",
                  `${pct(media.videoReplayViewers, media.videoViewers)} of ${fmt(media.videoViewers)} distinct viewers replayed ≥ once`,
                ]}
              />
              <MetricStat
                label={`Completed plays (≥ ${WATCH_THRESHOLD_PCT}%)`}
                value={pct(media.videoCompleted90, media.videoPlays)}
                denominator={num(media.videoCompleted90, media.videoPlays)}
                lines={[`Watched proportion based on unique coverage, excluding seek gaps`, `Weighted median watch ${media.medianWatchPct === null ? "—" : `${media.medianWatchPct}%`}`]}
              />
              <MetricStat
                label="Narration & read-aloud plays"
                value={fmt(media.narrationPlays)}
                lines={["Read-aloud narration play instances by screen", "No online text-to-speech — pre-recorded approved audio only"]}
              />
              <MetricStat
                label="Read-aloud replays"
                value={fmt(media.narrationReplays)}
                lines={["Replay events by screen and language — top screens below"]}
              />
            </div>
            <div className="border-t border-border/70">
              <div className="max-w-full overflow-x-auto">
                <table className="w-full min-w-[860px]">
                  <thead>
                    <tr className="table-head">
                      <th scope="col" className="px-4 py-2.5 text-left">Module</th>
                      <th scope="col" className="px-4 py-2.5 text-left">Language</th>
                      <th scope="col" className="px-4 py-2.5 text-right">Plays</th>
                      <th scope="col" className="px-4 py-2.5 text-right">Viewers</th>
                      <th scope="col" className="px-4 py-2.5 text-right">Replays</th>
                      <th scope="col" className="px-4 py-2.5 text-right">Viewers ≥ 1 replay</th>
                      <th scope="col" className="px-4 py-2.5 text-right">Completed ≥ 90%</th>
                      <th scope="col" className="px-4 py-2.5 text-right">Median watch</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mediaMl.length === 0 ? (
                      <tr className="table-row">
                        <td colSpan={8} className="table-cell text-muted">
                          No media data in this scope (—).
                        </td>
                      </tr>
                    ) : (
                      mediaMl.map((r) => (
                        <tr key={`${r.moduleId}|${r.languageId}`} className="table-row">
                          <td className="table-cell font-medium">{r.moduleId}</td>
                          <td className="table-cell">{languageLabel(r.languageId)}</td>
                          <td className="table-cell text-right tabular-nums">{fmt(r.videoPlays)}</td>
                          <td className="table-cell text-right tabular-nums">{fmt(r.videoViewers)}</td>
                          <td className="table-cell text-right tabular-nums">{fmt(r.videoReplays)}</td>
                          <td className="table-cell text-right tabular-nums">
                            {num(r.videoReplayViewers, r.videoViewers)} ({pct(r.videoReplayViewers, r.videoViewers)})
                          </td>
                          <td className="table-cell text-right tabular-nums">
                            {num(r.videoCompleted90, r.videoPlays)} ({pct(r.videoCompleted90, r.videoPlays)})
                          </td>
                          <td className="table-cell text-right tabular-nums">{r.medianWatchPct === null ? "—" : `${r.medianWatchPct}%`}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="border-t border-border/70 px-5 py-4">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
                Top read-aloud replay counts by screen and language
              </p>
              {readAloud.length === 0 ? (
                <p className="text-xs text-muted">No read-aloud replays in this scope (—).</p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {readAloud.map((r) => (
                    <li key={`${r.moduleId}|${r.screenId}`}>
                      <Badge tone="mint">
                        {r.screenId} · {languageLabel(r.languageId)} — {fmt(r.replays)} replays
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>

          {/* Active learning time — §10: foreground intervals with idle cutoff */}
          <Card className="mb-6">
            <CardHeader
              title="Active learning time"
              description={`Sum of foreground engagement intervals with the approved ${IDLE_CUTOFF_SECONDS}-second idle cutoff; wall time, video watch and response time kept distinct.`}
            />
            <div className="grid gap-3 px-5 py-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricStat
                label="Total active learning time"
                value={fmtHours(active.activeMinutes)}
                lines={[
                  `${fmt(active.sessions)} received household sessions in scope`,
                  `Wall-clock total ${fmtHours(active.wallMinutes)} shown separately — background/inactive time is not counted`,
                ]}
              />
              <MetricStat
                label="Median active time per session"
                value={active.medianActiveMinutes === null ? "—" : `${active.medianActiveMinutes} min`}
                lines={["Grouped estimate from the session distribution below", `Idle cutoff ${IDLE_CUTOFF_SECONDS} s; overlapping intervals not double-counted`]}
              />
              <MetricStat
                label="Video watch time (component)"
                value={fmtHours(active.videoWatchMinutes)}
                lines={["Foreground playback, seek gaps excluded — a component of active time"]}
              />
              <MetricStat
                label="Active response time (component)"
                value={fmtHours(active.responseMinutes)}
                lines={["Question and interaction response time — a component of active time"]}
              />
            </div>
            <div className="border-t border-border/70 px-5 py-4">
              <BandBar
                bands={activeBands}
                caption={`Session active-time distribution — n = ${fmt(active.sessions)} sessions`}
              />
            </div>
          </Card>
        </>
      ) : (
        <Card className="mb-6">
          <EmptyState
            title="No self-guided household data in this scope"
            description="The audience filter is set to facilitator groups. Switch to PBW household or all learning modes to view household completion, accuracy, media and active-time metrics."
          />
        </Card>
      )}

      {/* Facilitator group sessions — §10: planned vs delivered, attendance, turns/reveals, checklist, discussions */}
      {groupScope ? (
        <Card className="mb-6">
          <CardHeader
            title="Facilitator group sessions — MIL · HUSBAND"
            description="Planned vs delivered sessions, attendance, game turns and reveals at group level; checklist and discussion completion."
            actions={
              <Link href="/analytics/group-sessions" className="text-sm font-medium text-teal hover:underline">
                View group-session analytics →
              </Link>
            }
          />
          <div className="grid gap-3 px-5 py-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricStat
              label="Sessions delivered"
              value={`${fmt(group.delivered)} / ${fmt(group.planned)}`}
              lines={[
                "Completed / planned in period, confirmed by received data",
                `${group.syncPending} field-reported awaiting sync — not counted undelivered · ${group.upcoming} upcoming`,
              ]}
            />
            <MetricStat
              label="Attendance"
              value={fmt(group.present)}
              denominator={`${fmt(group.registered)} registered`}
              lines={[
                "Attendances recorded, not distinct people",
                `Absent ${fmt(group.absent)} · not recorded ${fmt(group.notRecorded)} reported separately from played turns`,
              ]}
            />
            <MetricStat
              label="Game turns"
              value={fmt(group.gameTurns)}
              lines={[
                "Group-level pass-and-play turn count",
                `Attributed to an identified participant code in ${fmt(group.attributedTurns)} of ${fmt(group.gameTurns)} turns — no individual accuracy inferred`,
              ]}
            />
            <MetricStat
              label="Game reveals"
              value={fmt(group.gameReveals)}
              lines={["Unscored reveals — valid participation indicators, not scores"]}
            />
            <MetricStat
              label="Scored game rounds (objective only)"
              value={pct(group.scoredCorrect, group.scoredTotal)}
              denominator={num(group.scoredCorrect, group.scoredTotal)}
              lines={["Aggregate outcome of objective scored rounds only", "Reveals and discussion screens excluded"]}
            />
            <MetricStat
              label="Checklist completion"
              value={`${group.checklistCompleteSessions} complete · ${group.checklistPartialSessions} partial`}
              lines={[`${num(group.checklistItemsCompleted, group.checklistItemsTotal)} checklist items saved in delivered sessions`]}
            />
            <MetricStat
              label="Discussion confirms"
              value={fmt(group.discussionConfirms)}
              lines={["discussion_confirmed events in delivered sessions"]}
            />
            <MetricStat
              label="Group distinction"
              value="No individual accuracy"
              tone="gray"
              lines={["Session completion and group engagement do not equal individual learning achievement"]}
            />
          </div>
        </Card>
      ) : (
        <Card className="mb-6">
          <EmptyState
            title="No facilitator group data in this scope"
            description="The audience filter is set to PBW household. Switch to facilitator groups or all learning modes to view planned vs delivered sessions, attendance and game engagement."
          />
        </Card>
      )}

      <EffectivenessNote />

      <div className="mt-6 grid gap-3 md:grid-cols-3">
        <NoteCard label="Definition">
          Accuracy requires scored responses. Time excludes inactive/background time; skipped questions are
          reported separately from timeouts.
        </NoteCard>
        <NoteCard label="Group distinction">
          Group attendance, session completion and game turns are not individual quiz scores. No individual
          accuracy is attributed in group data (admin brief §10).
        </NoteCard>
        <NoteCard label="Received data only">
          Metrics report received data, not real-time activity. {SYNC_COVERAGE_NOTE}
        </NoteCard>
      </div>
    </div>
  );
}
