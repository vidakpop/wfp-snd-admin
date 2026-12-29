import Link from "next/link";
import { Badge, Card, CardHeader, EmptyState, FreshnessNote } from "@/components/ui";
import { MetricStat, NoteCard } from "./MetricStat";
import {
  ANALYTICS_AS_OF,
  PARTICIPANTS,
  SHOW_DEMO_NOTE,
  fmt,
  languageLabel,
  participantTotals,
  reachSummary,
} from "@/lib/demo/analytics";

/**
 * Participant activity index — pseudonymous codes only, never names, PINs or
 * phone numbers (§04/§12). Restricted to authorised internal staff.
 */
export function ParticipantsIndex() {
  const rows = PARTICIPANTS.map((p) => participantTotals(p));
  const reach = reachSummary(null);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <FreshnessNote asOf={ANALYTICS_AS_OF} />
        {SHOW_DEMO_NOTE ? <p className="text-xs text-muted">Synthetic demo fixtures — no real participant data.</p> : null}
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricStat
          label="Participants in sample"
          value={`${fmt(rows.length)} of ${fmt(reach.reachedLogins)} reached`}
          lines={["Demo sample of received household sessions", `Assigned cohort: ${fmt(reach.assigned)} participants`]}
        />
        <MetricStat
          label="Restricted access"
          value="Coded IDs only"
          tone="sky"
          lines={["Pseudonymous codes for the analyst; no name, PIN or phone", "Access restricted to authorised staff — WFP receives aggregates only"]}
        />
        <MetricStat
          label="Attempt counts"
          value="Valid scored submissions"
          tone="gray"
          lines={["Login dates, active duration, replays and skips per participant below"]}
        />
        <MetricStat
          label="Timeouts kept distinct"
          value="Never merged with skips"
          tone="amber"
          lines={["Exited or timed out without response is reported separately from explicit skips"]}
        />
      </div>

      <Card className="mb-6">
        <CardHeader
          title="Participant activity"
          description="Trace logins, active duration, question attempts, media replays and explicit skips per pseudonymous code."
        />
        {rows.length === 0 ? (
          <EmptyState title="No participant data received" description="No received household sessions in this period (—)." />
        ) : (
          <div className="max-w-full overflow-x-auto">
            <table className="w-full min-w-[980px]">
              <thead>
                <tr className="table-head">
                  <th scope="col" className="px-4 py-2.5 text-left">Participant code</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Group</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Community</th>
                  <th scope="col" className="px-4 py-2.5 text-left">Language</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Sessions</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Login days</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Active time</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Attempts</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Replays</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Skips</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Timeouts</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.code} className="table-row">
                    <td className="table-cell">
                      <Link
                        href={`/analytics/participants/${encodeURIComponent(r.code)}`}
                        className="font-medium text-teal hover:underline"
                      >
                        {r.code}
                      </Link>
                    </td>
                    <td className="table-cell">{r.groupId}</td>
                    <td className="table-cell">{r.community}</td>
                    <td className="table-cell">{languageLabel(r.languageId)}</td>
                    <td className="table-cell text-right tabular-nums">{fmt(r.sessions)}</td>
                    <td className="table-cell text-right tabular-nums">
                      {fmt(r.loginDates.length)}
                      <span className="block text-[11px] text-muted">last {r.lastActive}</span>
                    </td>
                    <td className="table-cell text-right tabular-nums">{fmt(r.activeMinutes)} min</td>
                    <td className="table-cell text-right tabular-nums">{fmt(r.attempts)}</td>
                    <td className="table-cell text-right tabular-nums">{fmt(r.replays)}</td>
                    <td className="table-cell text-right tabular-nums">{fmt(r.skips)}</td>
                    <td className="table-cell text-right tabular-nums">{fmt(r.timeouts)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid gap-3 md:grid-cols-3">
        <NoteCard label="Identifiers">
          Only pseudonymous participant codes and session IDs are shown — no name, PIN or phone. Device login
          codes are kept separate from participant identifiers.
        </NoteCard>
        <NoteCard label="Timing">
          Event time and receive time are both shown; time spent is active intervals, not elapsed since login.
        </NoteCard>
        <NoteCard label="Quality">
          Missing events and late arrivals appear as such; avoid inferring completeness — offline tablets may
          hold records the server has not received.
        </NoteCard>
      </div>

      <p className="mt-4 text-xs text-muted">
        Attendance for facilitator group sessions is recorded separately on the{" "}
        <Link href="/analytics/group-sessions" className="text-teal hover:underline">
          Group sessions
        </Link>{" "}
        tab — attendance establishes presence, not individual quiz achievement.
      </p>
      <p className="mt-2">
        <Badge tone="gray">Restricted: authorised staff only — exports suppress small identifiable cells</Badge>
      </p>
    </div>
  );
}
