"use client";

/**
 * Facilitator profile tabs (walkthrough: "Facilitator profile and sessions").
 * Overview / Assigned groups / Sessions / Login history / Audit.
 *
 * Data rules: every metric shows numerator/denominator; pending shows "—" with
 * a hint; group-game turns/reveals are group records — no individual scores.
 */
import { useRef, useState } from "react";
import { Badge, Card, CardHeader, StatCard } from "@/components/ui";
import { syncBand } from "@/lib/api";
import {
  AS_OF_ISO,
  AUDIENCE_LABELS,
  PROVISIONING_LABELS,
  STATUS_LABELS,
  assignmentRange,
  checklistComplete,
  communityName,
  daysBefore,
  fmtDate,
  fmtDateFull,
  fmtDateTime,
  languageName,
  sessionTotals,
  type AuditEntry,
  type Facilitator,
  type FacilitatorSession,
} from "@/lib/demo/facilitators";

type TabKey = "overview" | "groups" | "sessions" | "logins" | "audit";

const TABS: { key: TabKey; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "groups", label: "Assigned groups" },
  { key: "sessions", label: "Sessions" },
  { key: "logins", label: "Login history" },
  { key: "audit", label: "Audit" },
];

const SYNC_BAND_LABELS: Record<string, { label: string; tone: "mint" | "amber" | "rose" }> = {
  active: { label: "Sync active", tone: "mint" },
  expected: { label: "Sync due", tone: "amber" },
  stale: { label: "Sync overdue", tone: "rose" },
};

export function ProfileTabs({ facilitator }: { facilitator: Facilitator }) {
  const [tab, setTab] = useState<TabKey>("overview");
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const idx = TABS.findIndex((t) => t.key === tab);
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = TABS[(idx + 1) % TABS.length].key;
      setTab(next);
      tabRefs.current[(idx + 1) % TABS.length]?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = TABS[(idx - 1 + TABS.length) % TABS.length].key;
      setTab(prev);
      tabRefs.current[(idx - 1 + TABS.length) % TABS.length]?.focus();
    }
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label="Facilitator profile sections"
        onKeyDown={onKeyDown}
        className="mb-4 flex flex-wrap gap-1 rounded-xl border border-border bg-white p-1.5"
      >
        {TABS.map((t, i) => (
          <button
            key={t.key}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            role="tab"
            type="button"
            id={`facilitator-tab-${t.key}`}
            aria-selected={tab === t.key}
            aria-controls={`facilitator-panel-${t.key}`}
            onClick={() => setTab(t.key)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === t.key
                ? "bg-mint font-semibold text-teal"
                : "text-muted hover:bg-mint-soft hover:text-teal"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`facilitator-panel-${tab}`}
        aria-labelledby={`facilitator-tab-${tab}`}
      >
        {tab === "overview" ? <Overview facilitator={facilitator} /> : null}
        {tab === "groups" ? <AssignedGroups facilitator={facilitator} /> : null}
        {tab === "sessions" ? <Sessions facilitator={facilitator} /> : null}
        {tab === "logins" ? <LoginHistory facilitator={facilitator} /> : null}
        {tab === "audit" ? <Audit audit={facilitator.audit} /> : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Overview                                                                    */
/* -------------------------------------------------------------------------- */

function Overview({ facilitator }: { facilitator: Facilitator }) {
  const totals = sessionTotals(facilitator);
  const currentGroups = facilitator.assignments.filter((a) => a.state === "current");
  const sync = facilitator.device
    ? SYNC_BAND_LABELS[syncBand(daysBefore(facilitator.device.last_sync, AS_OF_ISO))]
    : null;

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Sessions delivered"
          value={String(totals.delivered)}
          denominator={String(totals.planned)}
          hint="Completed checklists vs planned meetings"
        />
        <StatCard
          label="Attendance (delivered sessions)"
          value={totals.attendancePresent === null ? "—" : String(totals.attendancePresent)}
          denominator={totals.attendanceExpected === null ? "—" : String(totals.attendanceExpected)}
          hint={
            totals.attendancePresent === null
              ? "No delivered sessions yet — roll call pending"
              : "Summed roll call across delivered sessions"
          }
        />
        <StatCard
          label="Game turns recorded"
          value={totals.gameTurns === null ? "—" : String(totals.gameTurns)}
          hint={
            totals.gameTurns === null
              ? "No group-game activity synced yet"
              : "Group records — no individual attribution"
          }
        />
        <StatCard
          label="Checklists complete"
          value={String(totals.checklistDone)}
          denominator={String(totals.delivered)}
          hint="Delivered sessions with a complete checklist"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Profile"
            description="Approved assignments, account status and languages."
          />
          <dl className="divide-y divide-border/70">
            <ProfileRow label="Facilitator ID" value={facilitator.facilitator_id} />
            <ProfileRow
              label="Display name / staff reference"
              value={`${facilitator.display_name} · ${facilitator.staff_reference}`}
            />
            <ProfileRow label="Base community" value={communityName(facilitator.community_id)} />
            <ProfileRow
              label="Languages"
              value={facilitator.languages.map((l) => languageName(l)).join(", ")}
            />
            <ProfileRow
              label="Assigned groups"
              value={
                currentGroups.length > 0
                  ? currentGroups.map((a) => a.group_id).join(", ")
                  : "— no current assignment"
              }
            />
            <ProfileRow
              label="Account status"
              value={
                <span className="flex flex-wrap items-center gap-2">
                  <Badge tone="mint">{STATUS_LABELS[facilitator.status]}</Badge>
                  <Badge tone="teal">{PROVISIONING_LABELS[facilitator.provisioning]}</Badge>
                </span>
              }
            />
            <ProfileRow
              label="Contact"
              value={
                facilitator.contact ? (
                  <span className="flex flex-wrap items-center gap-2">
                    {facilitator.contact}
                    <Badge tone="sky">Restricted</Badge>
                  </span>
                ) : (
                  "— not operationally necessary"
                )
              }
            />
            {facilitator.note ? (
              <ProfileRow label="Note" value={facilitator.note} />
            ) : null}
          </dl>
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader
              title="Device ownership"
              description="One facilitator tablet per planned allocation."
            />
            {facilitator.device ? (
              <dl className="divide-y divide-border/70">
                <ProfileRow label="Device" value={facilitator.device.device_id} />
                <ProfileRow label="Tablet type" value="Facilitator tablet" />
                <ProfileRow
                  label="Custodian since"
                  value={fmtDateFull(facilitator.device.assigned_since ?? "")}
                />
                <ProfileRow
                  label="Last successful sync"
                  value={
                    <span className="flex flex-wrap items-center gap-2">
                      {fmtDateTime(facilitator.device.last_sync)}
                      {sync ? <Badge tone={sync.tone}>{sync.label}</Badge> : null}
                    </span>
                  }
                />
                <ProfileRow label="App version" value={facilitator.device.app_version} />
                <ProfileRow label="Roster version" value={facilitator.device.roster_version} />
                <ProfileRow label="Content release" value={facilitator.device.content_version} />
                <ProfileRow label="Last reported queue" value={facilitator.device.queue_reported} />
              </dl>
            ) : (
              <div className="px-5 py-6 text-sm text-muted">
                No device currently assigned.
                {facilitator.device_history.length > 0 ? (
                  <p className="mt-1 text-xs">
                    Last device {facilitator.device_history[0].device_id} transferred to{" "}
                    {facilitator.device_history[0].to} on{" "}
                    {fmtDateFull(facilitator.device_history[0].date)} — see Assigned groups tab.
                  </p>
                ) : null}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Account activity"
              description="Facilitator logins are tracked separately from participant activity."
            />
            <dl className="divide-y divide-border/70">
              <ProfileRow
                label="Last successful login"
                value={
                  facilitator.last_login === null
                    ? "— never logged in"
                    : `${fmtDateFull(facilitator.last_login)} (device login)`
                }
              />
              <ProfileRow label="Logins, last 30 days" value={String(facilitator.logins_30d)} />
              <ProfileRow
                label="Failed logins, last 30 days"
                value={
                  facilitator.failed_logins_30d > 0
                    ? `${facilitator.failed_logins_30d} — diagnostic only`
                    : "0"
                }
              />
              <ProfileRow
                label="Login provisioning"
                value={PROVISIONING_LABELS[facilitator.provisioning]}
              />
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ProfileRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2 px-5 py-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted">{label}</dt>
      <dd className="text-right text-sm text-teal-dark">{value}</dd>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Assigned groups + replacement/transfer history                               */
/* -------------------------------------------------------------------------- */

function AssignedGroups({ facilitator }: { facilitator: Facilitator }) {
  const historyAudit = facilitator.audit.filter((a) =>
    ["Assignment transfer", "Device reassignment", "Replacement assigned", "Assignment received (transfer)"].includes(
      a.action
    )
  );

  return (
    <div className="grid gap-4">
      <Card className="overflow-hidden">
        <CardHeader
          title="Assignment records"
          description="Facilitator ID mapped to authorised community/groups with valid dates."
        />
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-left">
            <caption className="sr-only">
              Assigned cohorts with valid dates and state
            </caption>
            <thead className="table-head">
              <tr>
                <th scope="col" className="table-cell text-left">Assignment</th>
                <th scope="col" className="table-cell text-left">Group</th>
                <th scope="col" className="table-cell text-left">Community</th>
                <th scope="col" className="table-cell text-left">Pathway</th>
                <th scope="col" className="table-cell text-left">Valid dates</th>
                <th scope="col" className="table-cell text-left">State</th>
                <th scope="col" className="table-cell text-left">Change note</th>
              </tr>
            </thead>
            <tbody>
              {facilitator.assignments.map((a) => (
                <tr key={a.assignment_id} className="table-row">
                  <td className="table-cell font-medium text-teal">{a.assignment_id}</td>
                  <td className="table-cell">{a.group_id}</td>
                  <td className="table-cell">{communityName(a.community_id)}</td>
                  <td className="table-cell">{AUDIENCE_LABELS[a.audience]}</td>
                  <td className="table-cell">{assignmentRange(a.valid_from, a.valid_to)}</td>
                  <td className="table-cell">
                    <Badge tone={a.state === "current" ? "mint" : "gray"}>
                      {a.state === "current" ? "Current" : "Ended"}
                    </Badge>
                    {a.replaced_by ? (
                      <span className="ml-2 text-xs text-muted">→ {a.replaced_by}</span>
                    ) : null}
                    {a.replaced ? (
                      <span className="ml-2 text-xs text-muted">(replaced {a.replaced})</span>
                    ) : null}
                  </td>
                  <td className="table-cell max-w-xs text-xs text-muted">{a.change_note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Replacement & transfer history"
          description="Audited workflow: facilitator and device moves keep historical ownership."
        />
        <ul className="divide-y divide-border/70">
          {facilitator.device_history.map((t) => (
            <li key={t.reference} className="px-5 py-3">
              <p className="text-sm text-teal-dark">
                <span className="font-medium">{fmtDateFull(t.date)}</span> — device{" "}
                {t.device_id} transferred {t.from} → {t.to}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                {t.reason} · {t.reference}
              </p>
            </li>
          ))}
          {historyAudit.map((a) => (
            <li key={a.reference} className="px-5 py-3">
              <p className="text-sm text-teal-dark">
                <span className="font-medium">{fmtDateFull(a.timestamp)}</span> — {a.action} ({a.actor})
              </p>
              <p className="mt-0.5 text-xs text-muted">
                {a.detail} · {a.reference}
              </p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Sessions + selected session record                                           */
/* -------------------------------------------------------------------------- */

function Sessions({ facilitator }: { facilitator: Facilitator }) {
  const [selectedId, setSelectedId] = useState<string | null>(
    facilitator.sessions.find((s) => s.status === "done")?.session_id ??
      facilitator.sessions[0]?.session_id ??
      null
  );
  const selected =
    facilitator.sessions.find((s) => s.session_id === selectedId) ?? null;

  return (
    <div className="grid gap-4">
      <Card className="overflow-hidden">
        <CardHeader
          title="Session record"
          description="Register attendance, session completion checklist, content version and jingle play."
        />
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-left">
            <caption className="sr-only">
              Facilitator sessions: attendance, game participation, checklist and status
            </caption>
            <thead className="table-head">
              <tr>
                <th scope="col" className="table-cell text-left">Session</th>
                <th scope="col" className="table-cell text-left">Group</th>
                <th scope="col" className="table-cell text-left">Audience</th>
                <th scope="col" className="table-cell text-left">Module</th>
                <th scope="col" className="table-cell text-left">Attendance</th>
                <th scope="col" className="table-cell text-left">Game turns</th>
                <th scope="col" className="table-cell text-left">Checklist</th>
                <th scope="col" className="table-cell text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {facilitator.sessions.map((s) => (
                <tr
                  key={s.session_id}
                  className={`table-row ${s.session_id === selectedId ? "bg-mint-soft" : ""}`}
                >
                  <td className="table-cell">
                    <button
                      type="button"
                      onClick={() => setSelectedId(s.session_id)}
                      aria-pressed={s.session_id === selectedId}
                      className="font-semibold text-teal underline-offset-2 hover:underline"
                    >
                      {s.session_id}
                    </button>
                  </td>
                  <td className="table-cell">{s.group_id}</td>
                  <td className="table-cell">{AUDIENCE_LABELS[s.audience]}</td>
                  <td className="table-cell text-xs">
                    {s.module_id} · {s.content_version}
                    <span className="block text-muted">{s.module_label}</span>
                  </td>
                  <td className="table-cell">
                    {s.attendance_present === null ? (
                      <span className="text-amber">Pending</span>
                    ) : (
                      <span>
                        <span className="font-medium">{s.attendance_present}</span>
                        <span className="text-muted"> / {s.attendance_expected}</span>
                      </span>
                    )}
                  </td>
                  <td className="table-cell">{s.game_turns ?? "—"}</td>
                  <td className="table-cell">
                    {s.status === "planned" ? (
                      <Badge tone="amber">Pending</Badge>
                    ) : checklistComplete(s) ? (
                      <Badge tone="mint">Done</Badge>
                    ) : (
                      <Badge tone="amber">Incomplete</Badge>
                    )}
                  </td>
                  <td className="table-cell">
                    <Badge tone={s.status === "done" ? "teal" : "gray"}>
                      {s.status === "done" ? "Done" : "Planned"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {selected ? <SessionDetail session={selected} /> : null}
    </div>
  );
}

function SessionDetail({ session: s }: { session: FacilitatorSession }) {
  return (
    <Card>
      <CardHeader
        title={`Selected session: ${s.session_id}`}
        description={
          s.status === "done" && s.recorded_at && s.received_at
            ? `Recorded: ${fmtDateTime(s.recorded_at)} · Received: ${fmtDateTime(s.received_at)}`
            : `Planned for ${fmtDateFull(s.scheduled_date)} · not yet recorded`
        }
      />
      <div className="grid gap-4 px-5 py-4 md:grid-cols-2">
        <dl className="divide-y divide-border/70">
          <ProfileRow label="Group" value={s.group_id} />
          <ProfileRow label="Audience" value={AUDIENCE_LABELS[s.audience]} />
          <ProfileRow label="Module / content version" value={`${s.module_id} · ${s.content_version}`} />
          <ProfileRow label="Language" value={languageName(s.language_id)} />
          <ProfileRow
            label="Attendance"
            value={
              s.attendance_present === null
                ? "Pending — roll call recorded at the session"
                : `${s.attendance_present} / ${s.attendance_expected}`
            }
          />
          <ProfileRow
            label="Game participation"
            value={
              s.game_turns === null
                ? "— no turns synced yet"
                : `${s.game_turns} turns · ${s.game_reveals} reveals`
            }
          />
          {s.jingle ? <ProfileRow label="Jingle" value={s.jingle} /> : null}
        </dl>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            Completion checklist
          </p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {s.checklist.map((item) => (
              <li key={item.key}>
                <Badge tone={item.done ? "mint" : "amber"}>
                  {item.label}
                  {item.done ? "" : " — pending"}
                </Badge>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted">
            {s.status === "done" && s.sync_acknowledged
              ? "Sync acknowledged — the server received this session batch."
              : "Sync pending — the server has not received this session yet."}{" "}
            Turns and reveals are group records unless a participant is explicitly
            identified.
          </p>
          {s.note ? (
            <p className="mt-2 rounded-lg bg-amber-soft px-3 py-2 text-xs text-amber">
              {s.note}
            </p>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* Login history                                                               */
/* -------------------------------------------------------------------------- */

function LoginHistory({ facilitator }: { facilitator: Facilitator }) {
  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Login history"
        description="Distinct facilitator accounts only — never participant credentials. Failed attempts are diagnostic."
      />
      <div className="max-w-full overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left">
          <caption className="sr-only">Facilitator login events by device</caption>
          <thead className="table-head">
            <tr>
              <th scope="col" className="table-cell text-left">Timestamp (EAT)</th>
              <th scope="col" className="table-cell text-left">Device</th>
              <th scope="col" className="table-cell text-left">Result</th>
              <th scope="col" className="table-cell text-left">Note</th>
            </tr>
          </thead>
          <tbody>
            {facilitator.login_history.map((ev) => (
              <tr key={`${ev.timestamp}-${ev.result}`} className="table-row">
                <td className="table-cell">{fmtDateTime(ev.timestamp)}</td>
                <td className="table-cell">{ev.device_id}</td>
                <td className="table-cell">
                  {ev.result === "success" ? (
                    <Badge tone="mint">Success</Badge>
                  ) : (
                    <Badge tone="rose">Failed</Badge>
                  )}
                </td>
                <td className="table-cell text-xs text-muted">
                  {ev.result === "success"
                    ? "Device login on facilitator tablet"
                    : `Unsuccessful attempt — ${ev.reason ?? "unknown reason"} (rate-limited, no credentials in event payload)`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-border/70 px-4 py-3 text-xs text-muted">
        {facilitator.logins_30d} successful logins and {facilitator.failed_logins_30d}{" "}
        failed attempts in the last 30 days · last login{" "}
        {facilitator.last_login ? fmtDate(facilitator.last_login) : "—"}.
      </p>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* Audit                                                                       */
/* -------------------------------------------------------------------------- */

function Audit({ audit }: { audit: AuditEntry[] }) {
  return (
    <Card className="overflow-hidden">
      <CardHeader
        title="Audit trail"
        description="Assignment, device and provisioning changes are audited; edits never rewrite historical ownership."
      />
      <div className="max-w-full overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse text-left">
          <caption className="sr-only">Audit entries for this facilitator</caption>
          <thead className="table-head">
            <tr>
              <th scope="col" className="table-cell text-left">Date (EAT)</th>
              <th scope="col" className="table-cell text-left">Actor</th>
              <th scope="col" className="table-cell text-left">Action</th>
              <th scope="col" className="table-cell text-left">Reference</th>
              <th scope="col" className="table-cell text-left">Detail</th>
            </tr>
          </thead>
          <tbody>
            {audit.map((a) => (
              <tr key={a.reference} className="table-row">
                <td className="table-cell whitespace-nowrap">{fmtDateFull(a.timestamp)}</td>
                <td className="table-cell">{a.actor}</td>
                <td className="table-cell font-medium">{a.action}</td>
                <td className="table-cell text-xs text-muted">{a.reference}</td>
                <td className="table-cell max-w-md text-xs text-muted">{a.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
