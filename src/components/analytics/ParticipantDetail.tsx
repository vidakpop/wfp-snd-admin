import Link from "next/link";
import { Badge, Card, CardHeader, EmptyState, FreshnessNote, type BadgeTone } from "@/components/ui";
import { ExportButton } from "./ExportButton";
import { MetricStat, NoteCard } from "./MetricStat";
import {
  ANALYTICS_AS_OF,
  IDLE_CUTOFF_SECONDS,
  findParticipant,
  fmt,
  fmtActiveSeconds,
  languageLabel,
  participantTotals,
  type EventKind,
  type EventResult,
  type ParticipantSession,
} from "@/lib/demo/analytics";

const EVENT_LABEL: Record<EventKind, string> = {
  login: "Login success",
  video_end: "Video end",
  video_replay: "Video replay",
  readaloud_replay: "Read-aloud replay",
  answer: "Answer",
  skip: "Skip",
  timeout_exit: "Timeout exit",
  module_end: "Module end",
};

const RESULT_TONE: Record<EventResult, BadgeTone> = {
  correct: "mint",
  incorrect: "rose",
  skipped: "amber",
  "timed-out": "rose",
  played: "sky",
  completed: "teal",
};

function SessionTimeline({ session }: { session: ParticipantSession }) {
  return (
    <Card className="mb-4">
      <CardHeader
        title={`Session ${session.sessionId} · ${session.moduleId} ${session.contentVersion} · ${languageLabel(session.languageId)}`}
        description={`Occurred ${session.occurred} · received ${session.synced} (EAT) · device ${session.deviceId} · active ${fmt(session.activeMinutes)} min (foreground intervals, ${IDLE_CUTOFF_SECONDS} s idle cutoff) · wall ${fmt(session.wallMinutes)} min`}
        actions={
          <span className="flex flex-wrap items-center gap-2">
            {session.lateArrival ? <Badge tone="amber">Late arrival</Badge> : null}
            {session.completed ? <Badge tone="teal">Completed</Badge> : <Badge tone="rose">Incomplete</Badge>}
          </span>
        }
      />
      <div className="max-w-full overflow-x-auto">
        <table className="w-full min-w-[720px]">
          <thead>
            <tr className="table-head">
              <th scope="col" className="px-4 py-2.5 text-left">Event time</th>
              <th scope="col" className="px-4 py-2.5 text-left">Event</th>
              <th scope="col" className="px-4 py-2.5 text-left">Item</th>
              <th scope="col" className="px-4 py-2.5 text-right">Play / attempt</th>
              <th scope="col" className="px-4 py-2.5 text-right">Active time</th>
              <th scope="col" className="px-4 py-2.5 text-left">Result</th>
            </tr>
          </thead>
          <tbody>
            {session.events.map((e, i) => (
              <tr key={`${e.time}-${e.kind}-${i}`} className="table-row">
                <td className="table-cell tabular-nums">{e.time}</td>
                <td className="table-cell font-medium">{EVENT_LABEL[e.kind]}</td>
                <td className="table-cell text-muted">{e.item ?? "—"}</td>
                <td className="table-cell text-right tabular-nums">{e.playOrAttempt === null ? "—" : fmt(e.playOrAttempt)}</td>
                <td className="table-cell text-right tabular-nums">{fmtActiveSeconds(e.activeSeconds)}</td>
                <td className="table-cell">
                  {e.result ? <Badge tone={RESULT_TONE[e.result]}>{e.result}</Badge> : <span className="text-muted">—</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/**
 * User-level activity and attempt history — trace login, active duration,
 * question attempts, media replays and explicit skips within received
 * participant sessions. Pseudonymous only: no names, PINs or phones (§12).
 */
export function ParticipantDetail({ code }: { code: string }) {
  const participant = findParticipant(code);
  if (!participant) {
    return (
      <Card>
        <EmptyState
          title="Participant not found in received data"
          description={`No received sessions reference ${code}. The code may not exist in this period, or its device may not have synced yet.`}
          action={
            <Link href="/analytics/participants" className="text-sm font-medium text-teal hover:underline">
              ← Back to participant activity
            </Link>
          }
        />
      </Card>
    );
  }

  const totals = participantTotals(participant);
  const sessionsNewestFirst = [...participant.sessions].reverse();

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Badge tone="teal">{totals.code}</Badge>
        <Badge tone="mint">{totals.groupId}</Badge>
        <Badge tone="gray">{totals.community}</Badge>
        <Badge tone="gray">PBW · household self-guided</Badge>
        <Badge tone="sky">{languageLabel(totals.languageId)}</Badge>
        <Badge tone="sky">Pseudonymous — no name, PIN or phone</Badge>
      </div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <FreshnessNote asOf={ANALYTICS_AS_OF} />
        <ExportButton
          label="Export events"
          scope={[
            `Participant: ${totals.code} (coded ID only)`,
            `Sessions: ${sessionsNewestFirst.map((s) => s.sessionId).join(", ")}`,
            `Period: received through ${ANALYTICS_AS_OF} (EAT)`,
          ]}
        />
      </div>

      <Card className="mb-6">
        <CardHeader
          title="Activity summary"
          description="All received sessions for this code in the reporting period."
        />
        <div className="grid gap-3 px-5 py-4 sm:grid-cols-2 xl:grid-cols-3">
          <MetricStat
            label="Login dates"
            value={fmt(totals.loginDates.length)}
            lines={totals.loginDates.map((d) => `Logged in ${d}`)}
          />
          <MetricStat
            label="Active learning time"
            value={`${fmt(totals.activeMinutes)} min`}
            lines={[
              `Foreground engagement intervals, ${IDLE_CUTOFF_SECONDS} s idle cutoff`,
              `Wall-clock ${fmt(totals.wallMinutes)} min shown separately — not counted as learning time`,
            ]}
          />
          <MetricStat
            label="Question attempts"
            value={fmt(totals.attempts)}
            lines={["Valid scored submissions across all sessions", `Modules completed: ${fmt(totals.completedModules)} of ${fmt(totals.sessions)} sessions`]}
          />
          <MetricStat
            label="Media replays"
            value={fmt(totals.replays)}
            lines={["Video and read-aloud replay events", "Plays and replays are logged separately"]}
          />
          <MetricStat
            label="Explicit skips"
            value={fmt(totals.skips)}
            lines={["Deliberate question_skipped events"]}
          />
          <MetricStat
            label="Timeouts without response"
            value={fmt(totals.timeouts)}
            tone="amber"
            lines={["Exited or timed out — reported separately from explicit skips"]}
          />
        </div>
      </Card>

      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
        Activity timelines — {totals.loginDates.length} received session{totals.loginDates.length === 1 ? "" : "s"}
      </h2>
      {sessionsNewestFirst.map((s) => (
        <SessionTimeline key={s.sessionId} session={s} />
      ))}

      <div className="grid gap-3 md:grid-cols-3">
        <NoteCard label="Identifiers">
          Only the pseudonymous participant code and session ID are available to the analyst — no name, PIN or
          phone. Registration and PIN linking are separate from learning analytics.
        </NoteCard>
        <NoteCard label="Timing">
          Event time and receive time are both shown; time spent is active intervals, not elapsed since login.
          Correct/incorrect, attempt index, latency, skip and replay events are separate.
        </NoteCard>
        <NoteCard label="Quality">
          Missing events and late arrivals appear as such; avoid inferring completeness. Devices offline since
          the last sync may hold additional sessions.
        </NoteCard>
      </div>
    </div>
  );
}
