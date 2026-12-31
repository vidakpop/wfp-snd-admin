import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import {
  Badge,
  Card,
  CardHeader,
  FreshnessNote,
  PageHeader,
  StatCard,
} from "@/components/ui";
import { DEMO_MODE, syncBand } from "@/lib/api";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { ParticipantDetailLive } from "@/components/participants/ParticipantDetailLive";
import { Breadcrumb } from "@/components/participants/Breadcrumb";
import { LinkButton } from "@/components/participants/LinkButton";
import { ProfileTabs, type ProfileTab } from "@/components/participants/ProfileTabs";
import {
  AS_OF,
  activityLabel,
  consentBadge,
  consentSummaryLine,
  getParticipantProfile,
  languageLabel,
  PATHWAY_LABEL,
  pinBadge,
  type AttendanceRecord,
  type AuditEntry,
  type ModuleProgress,
  type Participant,
} from "@/lib/demo/participants";

/**
 * Participant profile and history — learning, attendance and consent
 * records for one participant. Phone access is restricted and logged; PIN
 * values are never displayed. IVR consent is shown separately from
 * registration and PIN (admin brief §04, walkthrough screen 09).
 */
export default async function ParticipantProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // Live mode: fetch by the real participant code client-side (authed).
  if (!DEMO_MODE) {
    return <ParticipantDetailLive participantCode={decodeURIComponent(id)} />;
  }

  const profile = getParticipantProfile(decodeURIComponent(id));
  if (!profile) notFound();

  const { participant: p, modules, attendance, audit } = profile;
  const consentHref = `/participants/${p.code}/consent`;

  const doneCount = modules.filter((m) => m.status === "done").length;
  const activeMinutes = modules
    .filter((m) => m.status === "done")
    .reduce((sum, m) => sum + (m.minutes ?? 0), 0);
  const consent = consentBadge(p.consent.status);

  const tabs: ProfileTab[] = [
    { id: "overview", label: "Overview", content: <OverviewTab p={p} consentHref={consentHref} /> },
    { id: "history", label: "Learning history", content: <HistoryTab modules={modules} /> },
    { id: "attendance", label: "Attendance", content: <AttendanceTab attendance={attendance} /> },
    {
      id: "consent",
      label: "IVR consent",
      badge: { text: consent.text, tone: consent.tone },
      content: <ConsentTab p={p} consentHref={consentHref} />,
    },
    { id: "audit", label: "Audit", content: <AuditTab audit={audit} /> },
  ];

  return (
    <>
      <Breadcrumb
        items={[{ label: "Participants", href: "/participants" }, { label: p.code }]}
      />
      <PageHeader
        title={`Participant ${p.code}`}
        subtitle="Drill down into a participant's learning and attendance records, with separate IVR consent controls."
        actions={
          <>
            <LinkButton href="/participants/upload">Upload roster</LinkButton>
            <LinkButton href={consentHref} variant="primary">
              Manage consent &amp; PIN
            </LinkButton>
          </>
        }
      />

      <div className="mb-3 flex justify-end">
        <DataSourceChip source="demo" />
      </div>

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Last login"
          value={activityLabel(p.lastLoginDay)}
          hint={
            p.lastLoginDay === null
              ? "No recorded login yet"
              : `Recorded on ${p.pin.device ?? "facilitator tablet"} · received data only`
          }
        />
        <StatCard
          label="Modules complete"
          value={String(doneCount)}
          denominator={String(modules.length)}
          hint="Assigned in the approved pathway; first-attempt scores and retries below"
        />
        <StatCard
          label="Active learning"
          value={`${activeMinutes} min`}
          hint="Recorded session time across completed modules"
        />
      </div>

      <ProfileTabs tabs={tabs} />

      <div className="mt-4">
        <FreshnessNote asOf={AS_OF} />
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Overview                                                             */
/* ------------------------------------------------------------------ */

function Field({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-teal-dark">{value}</dd>
      {hint ? <p className="mt-0.5 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

function OverviewTab({
  p,
  consentHref,
}: {
  p: Participant;
  consentHref: string;
}) {
  const pin = pinBadge(p.pin.state);
  const syncDaysAgo = p.lastActivityDay === null ? 60 : 28 - p.lastActivityDay;
  const band = syncBand(syncDaysAgo);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader
          title="Profile"
          description="Names appear in this portal only — analysts never see names or phone numbers by default"
        />
        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 px-5 py-4 sm:grid-cols-2">
          <Field label="Participant code" value={p.code} hint="Stable ID — distinct from the numeric login PIN" />
          <Field label="Audience" value={p.audience} />
          <Field label="Group" value={p.groupId} />
          <Field label="Community" value={p.community} />
          <Field label="Delivery pathway" value={PATHWAY_LABEL[p.pathway]} />
          <Field label="Preferred language" value={languageLabel(p.languageId)} />
          <Field
            label="Status"
            value={p.status === "active" ? <Badge tone="mint">Active</Badge> : <Badge tone="gray">Inactive</Badge>}
          />
          <Field label="Registered" value={p.registeredAt} hint="Via approved roster import" />
          <Field
            label="Household device"
            value={p.pin.device ?? "—"}
            hint={
              p.pin.device
                ? `Household rotation tablet · sync band: ${band} (last sync ${activityLabel(p.lastActivityDay)})`
                : "No household tablet — facilitator device"
            }
          />
          <Field
            label="Phone"
            value={p.phoneMasked ?? "No phone linked"}
            hint={p.phoneMasked ? "Masked — restricted access; unmasking is logged" : "Learning continues without a phone"}
          />
          <Field
            label="Numeric PIN"
            value={<Badge tone={pin.tone}>{pin.text}</Badge>}
            hint="Verifier-hashed, rate-limited, separate from participant identity"
          />
        </dl>
        <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
          No name or phone is visible to analysts by default. Phone access is
          restricted and recorded. Registration and PIN linking are not consent
          to IVR.
        </p>
      </Card>
      <Card>
        <CardHeader
          title="Consent summary"
          description="Explicit, revocable and recorded independently of registration"
          actions={<LinkButton href={consentHref} variant="primary">Manage consent</LinkButton>}
        />
        <div className="space-y-3 px-5 py-4">
          <p className="text-sm text-teal-dark">
            Phone: {p.phoneMasked ? `masked (${p.phoneMasked})` : "no phone linked"} ·{" "}
            {consentSummaryLine(p.consent)} · Language: {languageLabel(p.languageId)}
          </p>
          {p.consent.scope ? (
            <p className="text-xs text-muted">
              Scope: {p.consent.scope}
              {p.consent.queuedAttempts > 0
                ? ` · Queued IVR attempts: ${p.consent.queuedAttempts} pending — reconciled against consent before dispatch`
                : " · No queued IVR attempts"}
            </p>
          ) : (
            <p className="text-xs text-muted">
              No IVR consent on file — no phone follow-up is attempted. Learning
              continues regardless of consent status.
            </p>
          )}
          <p className="text-xs text-muted">
            Withdraw consent without interrupting learning. Every consent change
            is audited and reconciled with queued IVR attempts.
          </p>
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Learning history                                                     */
/* ------------------------------------------------------------------ */

function HistoryTab({ modules }: { modules: ModuleProgress[] }) {
  return (
    <Card>
      <CardHeader
        title="Learning history"
        description="Client event time and last receipt time per module; content and language version identified"
      />
      <div className="max-w-full overflow-x-auto">
        <table className="w-full min-w-[780px]">
          <thead className="table-head">
            <tr>
              <th scope="col" className="px-4 py-2.5 text-left">Module / version</th>
              <th scope="col" className="px-4 py-2.5 text-left">Language</th>
              <th scope="col" className="px-4 py-2.5 text-left">Last activity → received</th>
              <th scope="col" className="px-4 py-2.5 text-left">Time</th>
              <th scope="col" className="px-4 py-2.5 text-left">First score</th>
              <th scope="col" className="px-4 py-2.5 text-left">Retries</th>
              <th scope="col" className="px-4 py-2.5 text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            {modules.map((m) => (
              <tr key={m.moduleId} className="table-row">
                <td className="table-cell whitespace-nowrap font-medium">
                  {m.moduleId} · {m.version}
                </td>
                <td className="table-cell">{languageLabel(m.languageId)}</td>
                <td className="table-cell whitespace-nowrap">
                  {m.lastActivity === null ? (
                    <span className="text-muted">—</span>
                  ) : (
                    <>
                      {m.lastActivity}
                      <span className="text-muted">
                        {" "}→ {m.receivedAt ?? "pending"}
                      </span>
                    </>
                  )}
                </td>
                <td className="table-cell">{m.minutes === null ? "—" : `${m.minutes}m`}</td>
                <td className="table-cell">
                  {m.firstScore ? `${m.firstScore.num} / ${m.firstScore.den}` : "—"}
                </td>
                <td className="table-cell">{m.retries === null ? "—" : m.retries}</td>
                <td className="table-cell">
                  {m.status === "done" ? (
                    <Badge tone="mint">Done</Badge>
                  ) : m.status === "active" ? (
                    <Badge tone="sky">Active</Badge>
                  ) : (
                    <Badge tone="gray">Future</Badge>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
        Received data only — offline tablets may hold unsynced records. Scores
        are first-attempt results; retries are shown separately. Future modules
        are assigned in the pathway and show no data yet.
      </p>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Attendance                                                           */
/* ------------------------------------------------------------------ */

function AttendanceTab({ attendance }: { attendance: AttendanceRecord[] }) {
  return (
    <Card>
      <CardHeader
        title="Group attendance"
        description="Attendance is not individual comprehension — group history and household analytics are reported separately"
      />
      <div className="max-w-full overflow-x-auto">
        <table className="w-full min-w-[760px]">
          <thead className="table-head">
            <tr>
              <th scope="col" className="px-4 py-2.5 text-left">Session</th>
              <th scope="col" className="px-4 py-2.5 text-left">Date recorded</th>
              <th scope="col" className="px-4 py-2.5 text-left">Received</th>
              <th scope="col" className="px-4 py-2.5 text-left">Mark</th>
              <th scope="col" className="px-4 py-2.5 text-left">Group attendance</th>
              <th scope="col" className="px-4 py-2.5 text-left">Facilitator</th>
            </tr>
          </thead>
          <tbody>
            {attendance.map((a) => (
              <tr key={a.sessionId} className="table-row">
                <td className="table-cell whitespace-nowrap font-medium">{a.sessionId}</td>
                <td className="table-cell whitespace-nowrap">{a.date}</td>
                <td className="table-cell whitespace-nowrap">
                  {a.receivedAt === null ? (
                    <span className="text-muted" title="Session sheet still on the facilitator tablet">—</span>
                  ) : (
                    a.receivedAt
                  )}
                </td>
                <td className="table-cell">
                  {a.mark === "present" ? (
                    <Badge tone="mint">Present</Badge>
                  ) : a.mark === "absent" ? (
                    <Badge tone="rose">Absent</Badge>
                  ) : (
                    <Badge tone="gray">Not recorded</Badge>
                  )}
                </td>
                <td className="table-cell">
                  {a.groupAttendance === null ? (
                    <span className="text-muted" title="Awaiting tablet sync">— pending sync</span>
                  ) : (
                    `${a.groupAttendance.num} / ${a.groupAttendance.den} present`
                  )}
                </td>
                <td className="table-cell whitespace-nowrap text-muted">{a.facilitator}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
        Recorded event time shown; the latest session sheet is still on the
        facilitator tablet — received data only. Group attendance never appears
        on game screens.
      </p>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* IVR consent (summary — management is on the consent page)            */
/* ------------------------------------------------------------------ */

function ConsentTab({ p, consentHref }: { p: Participant; consentHref: string }) {
  return (
    <Card>
      <CardHeader
        title="IVR consent"
        description="Explicit, revocable and separate from registration and PIN"
        actions={<LinkButton href={consentHref} variant="primary">Manage consent</LinkButton>}
      />
      <div className="space-y-3 px-5 py-4">
        <p className="text-sm text-teal-dark">
          Phone: {p.phoneMasked ? `masked (${p.phoneMasked})` : "no phone linked"} ·{" "}
          {consentSummaryLine(p.consent)} · Language: {languageLabel(p.languageId)}
        </p>
        <p className="text-xs text-muted">
          {p.consent.scope
            ? `Scope: ${p.consent.scope}. `
            : ""}
          {p.consent.queuedAttempts > 0
            ? `Queued IVR attempts: ${p.consent.queuedAttempts} pending — reconciled against consent before dispatch.`
            : "No queued IVR attempts."}
        </p>
        <p className="text-xs text-muted">
          Consent is voluntary: learning continues without a phone, and
          withdrawal never interrupts learning — it only stops approved IVR
          follow-up.
        </p>
        <p className="text-xs text-muted">
          Restricted access — only authorised staff may view or modify the
          phone link; every change is audited.
        </p>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Audit                                                                */
/* ------------------------------------------------------------------ */

function AuditTab({ audit }: { audit: AuditEntry[] }) {
  return (
    <Card>
      <CardHeader
        title="Audit trail"
        description="Consent changes and credential lifecycle are recorded; PIN values and phone numbers are never written here"
      />
      <div className="max-w-full overflow-x-auto">
        <table className="w-full min-w-[720px]">
          <thead className="table-head">
            <tr>
              <th scope="col" className="px-4 py-2.5 text-left">Timestamp</th>
              <th scope="col" className="px-4 py-2.5 text-left">Actor</th>
              <th scope="col" className="px-4 py-2.5 text-left">Action</th>
              <th scope="col" className="px-4 py-2.5 text-left">Details</th>
            </tr>
          </thead>
          <tbody>
            {audit.map((entry) => (
              <tr key={entry.timestamp + entry.action} className="table-row">
                <td className="table-cell whitespace-nowrap">{entry.timestamp}</td>
                <td className="table-cell whitespace-nowrap text-muted">{entry.actor}</td>
                <td className="table-cell font-medium">{entry.action}</td>
                <td className="table-cell text-muted">{entry.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
