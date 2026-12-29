"use client";

import { useState } from "react";
import { Badge, Card, CardHeader, EmptyState, FilterBar, FilterSelect, FreshnessNote } from "@/components/ui";
import { ExportButton } from "./ExportButton";
import { EffectivenessNote, MetricStat, NoteCard } from "./MetricStat";
import {
  ANALYTICS_AS_OF,
  ANALYTICS_PERIOD,
  COMMUNITIES,
  GROUP_MODULES,
  SHOW_DEMO_NOTE,
  filterGroupSessions,
  fmt,
  groupSessionSummary,
  languageLabel,
  num,
  pct,
} from "@/lib/demo/analytics";

const COMMUNITY_ALL = "All communities";
const AUDIENCE_ALL = "All facilitator audiences";
const MODULE_ALL = "All group modules";
const STATUS_ALL = "All statuses";

export function GroupSessionsScreen() {
  const [community, setCommunity] = useState(COMMUNITY_ALL);
  const [audience, setAudience] = useState(AUDIENCE_ALL);
  const [moduleId, setModuleId] = useState(MODULE_ALL);
  const [status, setStatus] = useState(STATUS_ALL);

  const rows = filterGroupSessions({
    community: community === COMMUNITY_ALL ? null : community,
    audience: audience === AUDIENCE_ALL ? null : audience,
    moduleId: moduleId === MODULE_ALL ? null : moduleId,
    status: status === STATUS_ALL ? null : status,
  });
  const totals = groupSessionSummary(rows);

  const scopeChips = [
    `Scope: facilitator-guided group sessions`,
    `Community: ${community}`,
    `Audience: ${audience}`,
    `Module: ${moduleId}`,
    `Status: ${status}`,
    `Period: ${ANALYTICS_PERIOD.start} – ${ANALYTICS_PERIOD.end} (plan window)`,
  ];

  return (
    <div>
      <FilterBar>
        <FilterSelect label="Community" options={[COMMUNITY_ALL, ...COMMUNITIES]} value={community} onChange={setCommunity} />
        <FilterSelect label="Audience" options={[AUDIENCE_ALL, "MIL", "HUSBAND"]} value={audience} onChange={setAudience} />
        <FilterSelect label="Module" options={[MODULE_ALL, ...GROUP_MODULES]} value={moduleId} onChange={setModuleId} />
        <FilterSelect label="Status" options={[STATUS_ALL, "delivered", "sync-pending", "planned"]} value={status} onChange={setStatus} />
        <span className="flex-1" />
        <ExportButton label="Export sessions" scope={scopeChips} />
      </FilterBar>
      <p className="mb-4 text-xs text-muted">
        Session rows show session ID, group, module version, attendance and aggregated game results — never
        individual quiz accuracy. Exports inherit all active filters.
      </p>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <FreshnessNote asOf={ANALYTICS_AS_OF} />
        {SHOW_DEMO_NOTE ? <p className="text-xs text-muted">Synthetic demo fixtures — no real participant data.</p> : null}
      </div>

      <Card className="mb-6">
        <CardHeader
          title="Facilitator delivery metrics"
          description="Planned vs delivered sessions, attendance, game turns and reveals, checklist and discussion completion."
        />
        <div className="grid gap-3 px-5 py-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricStat
            label="Sessions delivered"
            value={`${fmt(totals.delivered)} / ${fmt(totals.planned)}`}
            lines={[
              "Completed / planned in the plan window, confirmed by received data",
              `${totals.syncPending} field-reported awaiting sync — not counted undelivered · ${totals.upcoming} upcoming`,
            ]}
          />
          <MetricStat
            label="Attendance"
            value={fmt(totals.present)}
            denominator={`${fmt(totals.registered)} registered`}
            lines={[
              "Attendances recorded, not distinct people",
              `Absent ${fmt(totals.absent)} · not recorded ${fmt(totals.notRecorded)} — present/registered shown separately from played turns`,
            ]}
          />
          <MetricStat
            label="Game turns"
            value={fmt(totals.gameTurns)}
            lines={[
              "Group-level pass-and-play turn count",
              `Attributed to an identified participant code in ${fmt(totals.attributedTurns)} of ${fmt(totals.gameTurns)} turns — unknown player stays unknown`,
            ]}
          />
          <MetricStat
            label="Game reveals"
            value={fmt(totals.gameReveals)}
            lines={["Unscored reveals — valid participation indicators, not scores"]}
          />
          <MetricStat
            label="Scored game rounds"
            value={pct(totals.scoredCorrect, totals.scoredTotal)}
            denominator={num(totals.scoredCorrect, totals.scoredTotal)}
            lines={["Aggregate outcome of objective scored rounds only", "Reveals and discussion screens excluded"]}
          />
          <MetricStat
            label="Checklist completion"
            value={`${fmt(totals.checklistCompleteSessions)} complete · ${fmt(totals.checklistPartialSessions)} partial`}
            lines={[`${num(totals.checklistItemsCompleted, totals.checklistItemsTotal)} checklist items saved in delivered sessions`]}
          />
          <MetricStat
            label="Discussion confirms"
            value={fmt(totals.discussionConfirms)}
            lines={["discussion_confirmed events in delivered sessions"]}
          />
          <MetricStat
            label="Individual accuracy"
            value="Not attributed"
            tone="rose"
            lines={["Group outcomes do not equal individual learning achievement (§10)"]}
          />
        </div>
      </Card>

      <Card className="mb-6">
        <CardHeader
          title="Sessions"
          description="Pending-sync sessions are not marked undelivered until data is received or field-verified."
        />
        {rows.length === 0 ? (
          <EmptyState
            title="No sessions in this scope"
            description="No planned or received group sessions match the active filters (—)."
          />
        ) : (
          <div className="max-w-full overflow-x-auto">
            <table className="w-full min-w-[1180px]">
              <thead>
                <tr className="table-head">
                  <th scope="col" className="px-4 py-2.5 text-left">Session</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Group</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Community</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Facilitator</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Audience</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Module</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Language</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Planned</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Present</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Turns</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Reveals</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Discussions</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Checklist</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => {
                  const isDelivered = s.status === "delivered";
                  return (
                    <tr key={s.sessionId} className="table-row">
                      <td className="table-cell">
                        <span className="font-medium">{s.sessionId}</span>
                        <span className="block text-xs text-muted">
                          {s.occurredDate ? `occurred ${s.occurredDate} · received ${s.syncedAt}` : `planned ${s.plannedDate}`}
                        </span>
                        {s.note ? <span className="block max-w-xs text-[11px] leading-snug text-amber">{s.note}</span> : null}
                      </td>
                      <td className="table-cell">{s.groupId}</td>
                      <td className="table-cell">{s.community}</td>
                      <td className="table-cell">{s.facilitatorId}</td>
                      <td className="table-cell">{s.audience}</td>
                      <td className="table-cell">
                        {s.moduleId}
                        <span className="block text-xs text-muted">{s.contentVersion}</span>
                      </td>
                      <td className="table-cell">{languageLabel(s.languageId)}</td>
                      <td className="table-cell text-muted">{s.plannedDate}</td>
                      <td className="table-cell text-right tabular-nums">
                        {isDelivered ? (
                          <>
                            {fmt(s.present)} / {fmt(s.registered)}
                            <span className="block text-[11px] text-muted">
                              absent {fmt(s.absent)} · not recorded {fmt(s.notRecorded)}
                            </span>
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="table-cell text-right tabular-nums">{isDelivered ? fmt(s.gameTurns) : "—"}</td>
                      <td className="table-cell text-right tabular-nums">{isDelivered ? fmt(s.gameReveals) : "—"}</td>
                      <td className="table-cell text-right tabular-nums">{isDelivered ? fmt(s.discussionConfirms) : "—"}</td>
                      <td className="table-cell">
                        <Badge tone={s.checklistStatus === "complete" ? "mint" : s.checklistStatus === "partial" ? "amber" : "gray"}>
                          {s.checklistCompleted > 0 ? `${s.checklistCompleted}/${s.checklistTotal}` : "—"} {s.checklistStatus}
                        </Badge>
                      </td>
                      <td className="table-cell">
                        <Badge tone={s.status === "delivered" ? "teal" : s.status === "sync-pending" ? "amber" : "gray"}>
                          {s.status === "delivered" ? "Delivered" : s.status === "sync-pending" ? "Sync pending" : "Planned"}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <EffectivenessNote />

      <div className="mt-6 grid gap-3 md:grid-cols-3">
        <NoteCard label="Group outcomes">
          Session completion and group engagement do not equal individual learning achievement. Attendance
          establishes presence, not individual quiz results.
        </NoteCard>
        <NoteCard label="Game data">
          Reveal and repeat counts are valid participation indicators, not scores unless objective. Present /
          registered is shown separately from played turns; no individual accuracy unless explicitly attributed
          answers exist.
        </NoteCard>
        <NoteCard label="Pending sync">
          Sessions reported complete in the field but not yet received stay pending — they are not marked
          undelivered until data arrives or delivery is field-verified.
        </NoteCard>
      </div>
    </div>
  );
}
