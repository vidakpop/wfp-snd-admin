/**
 * Alerts & exceptions — deterministic demo fixtures (admin brief §13).
 *
 * Privacy: owners are staff roles (never names), participants appear as codes,
 * phone numbers are masked (+254 7XX XXX XXX), IVR consent is tracked
 * separately from registration. Learning-quality flags exist for
 * content/language review — never participant penalties. Unknown values
 * (e.g. unsynced queues) show "—" with a hint, never zero.
 */
import { syncBand, type SyncBand } from "@/lib/api";

/** Demo "now" — matches the shell's top bar (28 Dec 2026, EAT). */
export const ALERTS_AS_OF = "2026-12-28T18:00:00+03:00";

export type AlertSeverity = "red" | "amber";
export type AlertStatus = "open" | "acknowledged" | "resolved";

/** Trigger categories — admin brief §13 "Trigger (configurable)". */
export const ALERT_TYPES = [
  "Device overdue for sync",
  "Repeated sync failure",
  "Content / roster out of date",
  "Attendance / delivery anomaly",
  "Learning quality flag",
  "IVR exception",
  "Data quality & security",
] as const;
export type AlertType = (typeof ALERT_TYPES)[number];

/** Staff roles that can own alerts (no personal names in demo data). */
export const ALERT_OWNERS = [
  "Field lead",
  "Content lead",
  "M&E lead",
  "IVR lead",
  "Admin lead",
] as const;
export type AlertOwner = (typeof ALERT_OWNERS)[number];

export type AlertAudience = "MIL" | "HUSBAND" | "PBW";

export type HistoryAction =
  | "raised"
  | "assigned"
  | "acknowledged"
  | "note"
  | "resolved";

export interface AlertHistoryEntry {
  /** ISO 8601 with +03:00 offset (EAT). */
  at: string;
  /** Staff role or "System" — never a personal name. */
  actor: string;
  action: HistoryAction;
  note?: string;
}

export type AffectedKind =
  | "device"
  | "group"
  | "community"
  | "facilitator"
  | "module"
  | "question"
  | "campaign"
  | "recipient"
  | "event";

export interface AffectedEntity {
  code: string;
  kind: AffectedKind;
  label: string;
}

export interface AlertDiagnosticRow {
  label: string;
  value: string;
  hint?: string;
}

export interface AlertMinSample {
  observed: string;
  approvedMinimum: string;
  note: string;
}

export interface SupportTicketLink {
  id: string;
  subject: string;
}

export interface Alert {
  id: string;
  type: AlertType;
  /** Short issue line shown in the list and detail header. */
  title: string;
  severity: AlertSeverity;
  status: AlertStatus;
  owner: AlertOwner;
  /** Primary affected code (device / group / module-question / campaign / event). */
  entity: string;
  /** One-line context under the code. */
  entityLabel: string;
  community: string;
  group?: string;
  audience?: AlertAudience;
  module?: string;
  /** Earliest / latest raw occurrence after grouping repeats into one incident. */
  earliestOccurrence: string;
  latestOccurrence: string;
  /** Count of identical raw events grouped into this incident. */
  occurrences: number;
  recommendedAction: string;
  suggestedFollowUp?: string;
  /** Underlying reason — what the monitor observed, and what it is not. */
  cause: string;
  /** Caveat shown under the cause (no-punishment / not-lost language). */
  reviewNote?: string;
  affectedEntities: AffectedEntity[];
  diagnostics?: AlertDiagnosticRow[];
  /** Learning-quality flags only — alert fires after the approved minimum sample. */
  minSample?: AlertMinSample;
  supportTicket?: SupportTicketLink;
  history: AlertHistoryEntry[];
}

/* ---------- Formatting (deterministic, EAT) ---------- */

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Nairobi",
});

const dateTimeFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Africa/Nairobi",
});

/** "24 Nov 2026" */
export function formatAlertDate(iso: string): string {
  return dateFmt.format(new Date(iso));
}

/** "24 Nov 2026, 18:40 EAT" */
export function formatAlertDateTime(iso: string): string {
  return `${dateTimeFmt.format(new Date(iso))} EAT`;
}

/** As-of label for FreshnessNote (EAT suffix added by the component). */
export const ALERTS_AS_OF_LABEL = dateTimeFmt.format(new Date(ALERTS_AS_OF));

const SYNC_BAND_LABEL: Record<SyncBand, string> = {
  active: "Active",
  expected: "Expected",
  stale: "Stale",
};

export function entityKindLabel(kind: AffectedKind): string {
  return kind.charAt(0).toUpperCase() + kind.slice(1);
}

/* ---------- Fixtures (synthetic — zero real personal data) ---------- */

export const ALERTS: Alert[] = [
  {
    id: "ALT-001",
    type: "Device overdue for sync",
    title: "Device overdue for sync",
    severity: "amber",
    status: "open",
    owner: "Field lead",
    entity: "TAB-SMB-C-004",
    entityLabel: "Facilitator tablet · Suguta Marmar · GRP-SGTM-PBW-01",
    community: "Suguta Marmar",
    group: "GRP-SGTM-PBW-01",
    audience: "PBW",
    earliestOccurrence: "2026-12-21T08:15:00+03:00",
    latestOccurrence: "2026-12-28T08:15:00+03:00",
    occurrences: 2,
    recommendedAction:
      "Contact the assigned field lead; on next connectivity the device syncs its queued records. Do not treat offline as lost or reassign the tablet yet.",
    suggestedFollowUp: "Contact FAC-009 (covering FAC-004's approved leave) before the next rotation visit",
    cause:
      "Last successful sync was 18 Dec 2026 — 10 days ago, beyond the agreed weekly cadence plus grace (2 missed expected syncs grouped into this incident). The device reports sent batches, but the server has not received a commit acknowledgement (lost ACK); the v1.1.0 content package download was also interrupted. Staleness band: expected.",
    reviewNote:
      "Not proof of a lost or broken tablet — records remain queued on the device until a successful sync.",
    affectedEntities: [
      {
        code: "TAB-SMB-C-004",
        kind: "device",
        label: "Facilitator tablet — custodian FAC-004 (Suguta Marmar)",
      },
      {
        code: "GRP-SGTM-PBW-01",
        kind: "group",
        label: "PBW audience group — 50 participants by code",
      },
      {
        code: "Suguta Marmar",
        kind: "community",
        label: "Expected sync cadence: weekly or at agreed visits",
      },
    ],
    diagnostics: [
      { label: "Last successful sync", value: "18 Dec 2026, 09:47 EAT" },
      {
        label: "Unsent queue",
        value: "—",
        hint: "Unknown until the device syncs — never zero-filled",
      },
      {
        label: "Sync band",
        value: `${SYNC_BAND_LABEL[syncBand(10)]} — 10 days since last sync`,
        hint: "Active ≤ 7 days · Expected ≤ 28 days · Stale > 28 days",
      },
    ],
    history: [
      {
        at: "2026-12-21T08:15:00+03:00",
        actor: "System",
        action: "raised",
        note:
          "Missed expected weekly sync (7-day cadence + 3-day grace) — amber raised per proposed threshold.",
      },
      {
        at: "2026-12-22T10:40:00+03:00",
        actor: "Admin lead",
        action: "assigned",
        note: "Owner set to Field lead; custodian FAC-004 noted.",
      },
      {
        at: "2026-12-23T15:05:00+03:00",
        actor: "Field lead",
        action: "note",
        note:
          "Custodian on approved leave; FAC-009 covering rotations — connectivity expected at the next exchange visit.",
      },
      {
        at: "2026-12-28T08:15:00+03:00",
        actor: "System",
        action: "note",
        note:
          "Second missed expected sync; batch acknowledgements still missing (lost ACK) — no field verification yet.",
      },
    ],
  },
  {
    id: "ALT-002",
    type: "Repeated sync failure",
    title: "Repeated sync failure",
    severity: "red",
    status: "open",
    owner: "Admin lead",
    entity: "TAB-SMB-C-010",
    entityLabel: "Facilitator tablet · Maralal office (hub spare)",
    community: "Maralal Central",
    earliestOccurrence: "2026-11-20T18:02:00+03:00",
    latestOccurrence: "2026-12-28T08:00:00+03:00",
    occurrences: 2,
    recommendedAction:
      "Retry safely from the device sync screen and inspect the stored error reason; keep technical ticket INC-2026-023 open until a clean batch completes.",
    cause:
      "The last received batch (B-0902, 44 events) failed the server-side commit after a partial acknowledgement (E-SRV-UNAVAILABLE). The device was told to retry with exponential backoff and has not been re-received since 20 Nov — 38 days. 128 records remain safely on the tablet until a successful sync completes.",
    affectedEntities: [
      {
        code: "TAB-SMB-C-010",
        kind: "device",
        label: "Facilitator tablet — hub spare (Maralal office, unassigned)",
      },
      {
        code: "Maralal Central",
        kind: "community",
        label: "Hub visit scheduled for storage cleanup and manual retry",
      },
    ],
    diagnostics: [
      { label: "Failed batches", value: "1 (B-0902 — commit failed)" },
      { label: "Last error reason", value: "E-SRV-UNAVAILABLE (server-side commit)" },
      {
        label: "Records retained on device",
        value: "Yes — 128 queued locally",
        hint: "Failed batches are retried safely; no records discarded",
      },
    ],
    supportTicket: {
      id: "INC-2026-023",
      subject: "TAB-SMB-C-010 — batch commit failure, retry pending",
    },
    history: [
      {
        at: "2026-11-20T18:02:00+03:00",
        actor: "System",
        action: "raised",
        note: "Batch B-0902 received but commit failed (E-SRV-UNAVAILABLE); retry queued.",
      },
      {
        at: "2026-11-21T11:20:00+03:00",
        actor: "Admin lead",
        action: "assigned",
        note:
          "Raised technical ticket INC-2026-023; safe retry with exponential backoff scheduled.",
      },
      {
        at: "2026-12-08T09:00:00+03:00",
        actor: "System",
        action: "note",
        note: "Severity escalated to red — no re-receive 18+ days after the failed commit.",
      },
      {
        at: "2026-12-28T08:00:00+03:00",
        actor: "Admin lead",
        action: "note",
        note:
          "Still no re-receive; hub visit scheduled for storage cleanup and manual retry.",
      },
    ],
  },
  {
    id: "ALT-003",
    type: "Content / roster out of date",
    title: "Content / roster out of date",
    severity: "amber",
    status: "open",
    owner: "Content lead",
    entity: "TAB-SMB-H-004",
    entityLabel: "Household rotation tablet · Maralal Central · GRP-SMBC-PBW-03",
    community: "Maralal Central",
    group: "GRP-SMBC-PBW-03",
    audience: "PBW",
    module: "PBW05",
    earliestOccurrence: "2026-12-10T09:30:00+03:00",
    latestOccurrence: "2026-12-24T09:30:00+03:00",
    occurrences: 3,
    recommendedAction:
      "Check the installed version, storage and app version on the tablet; confirm the PBW05 v1.2.0 manifest/checksum and re-queue the assignment for the next sync.",
    cause:
      "Assigned release v1.2.0 (PBW05 package) was not installed after two expected syncs — the device still reports content v1.1.0 with a manifest checksum mismatch (registry: H-004 installed v1.1.0, assigned v1.2.0).",
    affectedEntities: [
      {
        code: "TAB-SMB-H-004",
        kind: "device",
        label: "Household rotation tablet — Maralal Central",
      },
      {
        code: "PBW05",
        kind: "module",
        label: "Assigned v1.2.0 — installed v1.1.0 (samburu audio)",
      },
      {
        code: "GRP-SMBC-PBW-03",
        kind: "group",
        label: "PBW audience group — 80 participants by code",
      },
    ],
    diagnostics: [
      { label: "Assigned release", value: "PBW05 · v1.2.0" },
      { label: "Installed on device", value: "PBW05 · v1.1.0" },
      { label: "Manifest check", value: "Checksum mismatch" },
    ],
    history: [
      {
        at: "2026-12-10T09:30:00+03:00",
        actor: "System",
        action: "raised",
        note: "Release PBW05 v1.2.0 not confirmed after the expected sync.",
      },
      {
        at: "2026-12-11T14:10:00+03:00",
        actor: "Admin lead",
        action: "assigned",
        note: "Owner set to Content lead.",
      },
      {
        at: "2026-12-24T09:30:00+03:00",
        actor: "Content lead",
        action: "note",
        note:
          "Household rotation tablets sync at exchange visits; verify version and checksum at the next rotation.",
      },
    ],
  },
  {
    id: "ALT-004",
    type: "Attendance / delivery anomaly",
    title: "Attendance / delivery anomaly",
    severity: "amber",
    status: "acknowledged",
    owner: "Field lead",
    entity: "GRP-SMBC-MIL-01",
    entityLabel: "MIL group · Maralal Central · facilitator FAC-001",
    community: "Maralal Central",
    group: "GRP-SMBC-MIL-01",
    audience: "MIL",
    earliestOccurrence: "2026-12-08T14:00:00+03:00",
    latestOccurrence: "2026-12-08T14:00:00+03:00",
    occurrences: 1,
    recommendedAction:
      "Ask the facilitator to record absence reasons at the next session and confirm the two absent members are well. All sessions are received via TAB-SMB-C-001 (synced 27 Dec) — this is a recorded-data gap, not a sync gap.",
    cause:
      "Attendance at the 8 Dec MIL03 session was 16/18 with no absence reasons recorded — the two prior sessions (24 Nov, 1 Dec) ran at 18/18 and 17/18. All four delivered sessions arrived via TAB-SMB-C-001, which synced successfully on 27 Dec.",
    reviewNote:
      "Distinguish not yet synced from confirmed missing — attendance counts only include synced sessions.",
    affectedEntities: [
      {
        code: "GRP-SMBC-MIL-01",
        kind: "group",
        label: "MIL audience group — 18 participants by code",
      },
      {
        code: "FAC-001",
        kind: "facilitator",
        label: "Facilitator · Maralal Central",
      },
      {
        code: "TAB-SMB-C-001",
        kind: "device",
        label: "Custodian device — synced 27 Dec; queue clear",
      },
    ],
    diagnostics: [
      {
        label: "Attendance 8 Dec",
        value: "16 / 18",
        hint: "Prior sessions 18 / 18 · 17 / 18 — synced sessions only",
      },
      { label: "Absence reasons recorded", value: "0 of 2" },
      { label: "Missed planned sessions", value: "0 of 4 delivered in window" },
    ],
    history: [
      {
        at: "2026-12-08T14:00:00+03:00",
        actor: "System",
        action: "raised",
        note: "Attendance received at 16/18 with no absence reasons recorded.",
      },
      {
        at: "2026-12-09T09:45:00+03:00",
        actor: "Field lead",
        action: "acknowledged",
        note:
          "Acknowledged — asking FAC-001 to record absence reasons; not treating the absences as unexplained drop-off.",
      },
      {
        at: "2026-12-15T14:00:00+03:00",
        actor: "System",
        action: "note",
        note: "15 Dec MIL04 session ran at full attendance (18/18); absence reasons now being recorded.",
      },
    ],
  },
  {
    id: "ALT-005",
    type: "Learning quality flag",
    title: "Learning quality flag",
    severity: "amber",
    status: "open",
    owner: "M&E lead",
    entity: "MIL04 · Q02",
    entityLabel: "Module MIL04 question Q02 · MIL audience · Maralal Central",
    community: "Maralal Central",
    group: "GRP-SMBC-MIL-01",
    audience: "MIL",
    module: "MIL04",
    earliestOccurrence: "2026-12-05T16:20:00+03:00",
    latestOccurrence: "2026-12-26T16:20:00+03:00",
    occurrences: 14,
    recommendedAction:
      "Flag MIL04 · Q02 for content/language review — check the Samburu audio wording and media playback, then re-check the skip rate after the next cohort. No participant-level action.",
    suggestedFollowUp: "Language team review of Q02 audio wording (samburu)",
    cause:
      "First-attempt skip rate on MIL04 · Q02 is 19 / 46 (41%) against a 15% observed baseline, with unusually high replay. Raised only after the programme-approved minimum sample was reached.",
    reviewNote:
      "Learning flags prompt content and language review — not participant penalties. No targets are invented before baseline data exists.",
    minSample: {
      observed: "46 first attempts",
      approvedMinimum: "30 first attempts (programme-approved)",
      note: "The alert stays suppressed below the approved minimum sample.",
    },
    affectedEntities: [
      {
        code: "MIL04",
        kind: "module",
        label: "Module MIL04 · v1.0.0 · en / samburu audio",
      },
      {
        code: "Q02",
        kind: "question",
        label: "Question Q02 — high skip and replay rate",
      },
      {
        code: "GRP-SMBC-MIL-01",
        kind: "group",
        label: "MIL audience group — 18 participants by code",
      },
    ],
    diagnostics: [
      {
        label: "First-attempt skips",
        value: "19 / 46",
        hint: "41% vs 15% observed baseline",
      },
      {
        label: "Sample vs approved minimum",
        value: "46 / 30",
        hint: "Alert only fires at or above the approved minimum sample",
      },
      {
        label: "Media playback",
        value: "No media-fail events — wording review first",
      },
    ],
    history: [
      {
        at: "2026-12-05T16:20:00+03:00",
        actor: "System",
        action: "raised",
        note:
          "Skip rate crossed the observed baseline after the approved minimum sample (30 attempts).",
      },
      {
        at: "2026-12-06T10:05:00+03:00",
        actor: "Admin lead",
        action: "assigned",
        note: "Owner set to M&E lead.",
      },
      {
        at: "2026-12-26T16:20:00+03:00",
        actor: "M&E lead",
        action: "note",
        note:
          "Flagged for content/language review with the language team (Samburu wording) — no participant penalty.",
      },
    ],
  },
  {
    id: "ALT-006",
    type: "IVR exception",
    title: "IVR exception — missing consent",
    severity: "red",
    status: "acknowledged",
    owner: "IVR lead",
    entity: "IVR-MIL01-SAM-01",
    entityLabel: "IVR campaign · MIL audience · Suguta Marmar",
    community: "Suguta Marmar",
    group: "GRP-SGTM-MIL-01",
    audience: "MIL",
    earliestOccurrence: "2026-12-23T07:30:00+03:00",
    latestOccurrence: "2026-12-28T07:30:00+03:00",
    occurrences: 1,
    recommendedAction:
      "Hold the dispatch for GRP-SGTM-MIL-01-P16 and reconcile the IVR consent record; send only once the consent event is received or the recipient is removed from the list.",
    cause:
      "The facilitator reports IVR consent was captured offline for GRP-SGTM-MIL-01-P16 on 23 Dec, but no consent record has synced — IVR consent is captured separately from registration. The recipient is held out of every dispatch batch until the record arrives.",
    reviewNote:
      "IVR consent is separate from registration; recipients are identified by masked MSISDN only.",
    affectedEntities: [
      {
        code: "IVR-MIL01-SAM-01",
        kind: "campaign",
        label: "MIL01 reminder campaign — dispatch hold for 1 recipient",
      },
      {
        code: "GRP-SGTM-MIL-01-P16",
        kind: "recipient",
        label: "1 recipient by code — consent record not yet received",
      },
      {
        code: "GRP-SGTM-MIL-01",
        kind: "group",
        label: "MIL audience group (registration ≠ IVR consent)",
      },
    ],
    diagnostics: [
      { label: "Batch status", value: "Held — not dispatched" },
      { label: "Recipients without consent", value: "1" },
      {
        label: "Phones",
        value: "Masked MSISDN only (+254 7XX XXX XXX)",
        hint: "No phone numbers stored in the portal demo data",
      },
    ],
    history: [
      {
        at: "2026-12-23T07:30:00+03:00",
        actor: "System",
        action: "raised",
        note:
          "Consent record missing for 1 recipient at dispatch evaluation; recipient held automatically.",
      },
      {
        at: "2026-12-24T09:10:00+03:00",
        actor: "IVR lead",
        action: "acknowledged",
        note:
          "Acknowledged — field team re-confirmed consent was captured offline; awaiting tablet sync.",
      },
      {
        at: "2026-12-28T07:30:00+03:00",
        actor: "IVR lead",
        action: "note",
        note:
          "Consent record still not received; hold maintained. Verify at the next Suguta Marmar tablet sync.",
      },
    ],
  },
  {
    id: "ALT-007",
    type: "Data quality & security",
    title: "Duplicate conflicting event ID",
    severity: "red",
    status: "open",
    owner: "Admin lead",
    entity: "EVT-20261219-0042",
    entityLabel: "Conflicting event pair · GRP-SMBC-PBW-03 · Maralal Central",
    community: "Maralal Central",
    group: "GRP-SMBC-PBW-03",
    audience: "PBW",
    earliestOccurrence: "2026-12-19T11:20:00+03:00",
    latestOccurrence: "2026-12-23T11:22:00+03:00",
    occurrences: 2,
    recommendedAction:
      "Quarantine both conflicting copies of EVT-20261219-0042 and investigate the source device; keep them out of aggregates until reconciled.",
    cause:
      "The same event_id was received twice with conflicting payloads (completion true vs false) — likely a retry or replay after the device's stored queue was re-sent. Both copies are quarantined and excluded from aggregates pending investigation.",
    affectedEntities: [
      {
        code: "EVT-20261219-0042",
        kind: "event",
        label: "Conflicting pair — completion true (19 Dec) vs false (23 Dec)",
      },
      {
        code: "TAB-SMB-H-002",
        kind: "device",
        label: "Household rotation tablet · Maralal Central — source of both copies",
      },
      {
        code: "GRP-SMBC-PBW-03",
        kind: "group",
        label: "PBW audience group — 80 participants by code",
      },
    ],
    diagnostics: [
      { label: "Conflicting copies", value: "2" },
      {
        label: "Quarantine",
        value: "Applied — excluded from aggregates",
        hint: "Both copies held out of analytics until reconciled",
      },
      { label: "Aggregates impact", value: "None — quarantined before analytics" },
    ],
    history: [
      {
        at: "2026-12-19T11:20:00+03:00",
        actor: "System",
        action: "raised",
        note:
          "Duplicate event_id with conflicting payload detected — quarantined automatically.",
      },
      {
        at: "2026-12-20T08:55:00+03:00",
        actor: "Admin lead",
        action: "assigned",
        note: "Owner set to Admin lead (data quality & security).",
      },
      {
        at: "2026-12-23T11:22:00+03:00",
        actor: "System",
        action: "note",
        note:
          "Second conflicting copy received after a device retry; both remain quarantined.",
      },
    ],
  },
  {
    id: "ALT-008",
    type: "IVR exception",
    title: "IVR exception — excessive retries",
    severity: "amber",
    status: "acknowledged",
    owner: "IVR lead",
    entity: "IVR-MIL04-SAM-01",
    entityLabel: "IVR campaign · MIL audience · Maralal Central",
    community: "Maralal Central",
    group: "GRP-SMBC-MIL-01",
    audience: "MIL",
    earliestOccurrence: "2026-12-19T18:00:00+03:00",
    latestOccurrence: "2026-12-27T18:00:00+03:00",
    occurrences: 1,
    recommendedAction:
      "Decide whether to resume or close the paused IVR-MIL04-SAM-01 campaign; re-schedule the held retry inside the agreed callback window; consent remains valid.",
    cause:
      "The provider retry queue holds 1 recipient (GRP-SMBC-MIL-01-P03) from the paused IVR-MIL04-SAM-01 campaign — the retry was accepted at the provider but held when the campaign was paused on 19 Dec, and the callback window has since elapsed. Recipients are identified by masked MSISDN only.",
    affectedEntities: [
      {
        code: "IVR-MIL04-SAM-01",
        kind: "campaign",
        label: "MIL04 reminder campaign — paused 19 Dec; retry held at provider",
      },
      {
        code: "GRP-SMBC-MIL-01-P03",
        kind: "recipient",
        label: "1 recipient by code — held retry queue",
      },
    ],
    diagnostics: [
      { label: "Recipients in retry queue", value: "1" },
      { label: "Retries to date", value: "1 (held at provider)" },
      {
        label: "Campaign status",
        value: "Paused 19 Dec — consent still valid",
        hint: "Retry released on resume; window re-scheduled",
      },
    ],
    history: [
      {
        at: "2026-12-19T18:00:00+03:00",
        actor: "System",
        action: "raised",
        note:
          "Retry queued for 1 recipient when the campaign was paused; window watch started.",
      },
      {
        at: "2026-12-20T10:15:00+03:00",
        actor: "IVR lead",
        action: "acknowledged",
        note:
          "Acknowledged — retry held at the provider; campaign resume decision pending content review.",
      },
      {
        at: "2026-12-27T18:00:00+03:00",
        actor: "System",
        action: "note",
        note: "Callback window elapsed — retry must be re-scheduled on resume.",
      },
    ],
  },
  {
    id: "ALT-009",
    type: "Attendance / delivery anomaly",
    title: "Attendance reasons missing",
    severity: "amber",
    status: "resolved",
    owner: "Field lead",
    entity: "FAC-007",
    entityLabel: "Facilitator · Baragoi · GRP-BARG-MIL-01",
    community: "Baragoi",
    group: "GRP-BARG-MIL-01",
    audience: "MIL",
    earliestOccurrence: "2026-12-20T15:30:00+03:00",
    latestOccurrence: "2026-12-20T15:30:00+03:00",
    occurrences: 1,
    recommendedAction:
      "Review absence-reason recording with the facilitator and confirm the practice on the next sessions.",
    cause:
      "Attendance for the 20 Dec MIL01 session (SES-167) arrived as 17/19 with no absence reasons recorded. The facilitator later confirmed both absent members were travelling for market day. The session checklist arrived complete (5/5).",
    affectedEntities: [
      {
        code: "FAC-007",
        kind: "facilitator",
        label: "Facilitator · Baragoi",
      },
      {
        code: "GRP-BARG-MIL-01",
        kind: "group",
        label: "MIL audience group — 19 participants by code",
      },
    ],
    diagnostics: [
      { label: "Attendance 20 Dec", value: "17 / 19" },
      {
        label: "Absence reasons recorded",
        value: "0 of 2 at session time",
        hint: "Confirmed market-day travel in facilitator follow-up",
      },
      { label: "Session checklist", value: "Complete (5 / 5)" },
    ],
    history: [
      {
        at: "2026-12-20T15:30:00+03:00",
        actor: "System",
        action: "raised",
        note: "Attendance received at 17/19 with no absence reasons recorded.",
      },
      {
        at: "2026-12-21T09:00:00+03:00",
        actor: "Field lead",
        action: "acknowledged",
        note:
          "Acknowledged — will review absence-reason recording with the facilitator at the next visit.",
      },
      {
        at: "2026-12-22T12:30:00+03:00",
        actor: "Field lead",
        action: "resolved",
        note:
          "Facilitator confirmed market-day travel for both absent members; absence-reason field now in use. Closing with recorded outcome and evidence.",
      },
    ],
  },
  {
    id: "ALT-010",
    type: "Data quality & security",
    title: "Clock drift detected",
    severity: "amber",
    status: "resolved",
    owner: "Admin lead",
    entity: "TAB-SMB-C-002",
    entityLabel: "Facilitator tablet · Maralal Central · GRP-SMBC-HUSB-01",
    community: "Maralal Central",
    group: "GRP-SMBC-HUSB-01",
    audience: "HUSBAND",
    earliestOccurrence: "2026-12-03T09:00:00+03:00",
    latestOccurrence: "2026-12-03T09:00:00+03:00",
    occurrences: 1,
    recommendedAction:
      "Quarantine the affected timestamps until the device clock is corrected; verify sequence numbers after the next sync.",
    cause:
      "Client timestamps arrived about 3 hours ahead of server receipt with consistent sequence numbers — flagged as clock drift and quarantined until corrected.",
    affectedEntities: [
      {
        code: "TAB-SMB-C-002",
        kind: "device",
        label: "Facilitator tablet — Maralal Central",
      },
      {
        code: "GRP-SMBC-HUSB-01",
        kind: "group",
        label: "HUSBAND audience group — 17 participants by code",
      },
    ],
    diagnostics: [
      { label: "Drift observed", value: "≈ 3 hours ahead" },
      {
        label: "Quarantine",
        value: "Released 11 Dec — timestamps verified",
        hint: "Clock corrected after an app update",
      },
    ],
    history: [
      {
        at: "2026-12-03T09:00:00+03:00",
        actor: "System",
        action: "raised",
        note:
          "Clock drift detected: client timestamps ahead of received_at by ≈ 3 hours.",
      },
      {
        at: "2026-12-04T10:20:00+03:00",
        actor: "Admin lead",
        action: "acknowledged",
        note: "Acknowledged — clock correction queued for the next app update.",
      },
      {
        at: "2026-12-11T16:45:00+03:00",
        actor: "Admin lead",
        action: "resolved",
        note:
          "Device clock corrected after the app update; timestamps verified on the next sync. Releasing quarantine.",
      },
    ],
  },
];

/* ---------- Accessors & derived views ---------- */

export function getAlerts(): Alert[] {
  return ALERTS;
}

export function getAlertById(id: string): Alert | undefined {
  return ALERTS.find((a) => a.id === id);
}

export interface AlertSummary {
  total: number;
  red: number;
  amber: number;
  open: number;
  acknowledged: number;
  resolved: number;
  /** Raw occurrences grouped behind the open incidents. */
  openOccurrences: number;
}

export function summarizeAlerts(alerts: readonly Alert[]): AlertSummary {
  const summary: AlertSummary = {
    total: alerts.length,
    red: 0,
    amber: 0,
    open: 0,
    acknowledged: 0,
    resolved: 0,
    openOccurrences: 0,
  };
  for (const a of alerts) {
    if (a.severity === "red") summary.red += 1;
    else summary.amber += 1;
    if (a.status === "open") {
      summary.open += 1;
      summary.openOccurrences += a.occurrences;
    } else if (a.status === "acknowledged") {
      summary.acknowledged += 1;
    } else {
      summary.resolved += 1;
    }
  }
  return summary;
}

/** Queue order: red before amber, latest occurrence first, then id. */
export function sortAlertsForQueue(alerts: readonly Alert[]): Alert[] {
  return [...alerts].sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === "red" ? -1 : 1;
    const byLatest = b.latestOccurrence.localeCompare(a.latestOccurrence);
    if (byLatest !== 0) return byLatest;
    return a.id.localeCompare(b.id);
  });
}

/* ---------- Proposed thresholds (§13 — to be agreed with field ops) ---------- */

export interface AlertThresholdNote {
  area: AlertType;
  rule: string;
}

export const ALERT_THRESHOLD_NOTES: AlertThresholdNote[] = [
  {
    area: "Device overdue for sync",
    rule:
      "Amber after the expected cadence (weekly or agreed visits) plus grace; red after extended delay. Use last successful sync, group and custodian; contact the facilitator — offline is not lost.",
  },
  {
    area: "Repeated sync failure",
    rule:
      "Repeated failed batches, schema conflict, partial ack or storage issues raise a technical ticket; retry safely and inspect the error reason.",
  },
  {
    area: "Content / roster out of date",
    rule:
      "Assigned release not installed after the next expected sync — check version, storage, app version and the manifest/checksum.",
  },
  {
    area: "Attendance / delivery anomaly",
    rule:
      "Missed planned meeting, incomplete checklist or unusually low attendance — facilitator review; distinguish not yet synced from confirmed missing.",
  },
  {
    area: "Learning quality flag",
    rule:
      "Repeated low first-attempt accuracy, high skip/replay, long question active time or media fail — only after the programme-approved minimum sample. Flag for content/language review, not punishment; no targets before baseline data exists.",
  },
  {
    area: "IVR exception",
    rule:
      "Missing consent or language/audio, invalid phone, provider failure, excessive retries, callback delay, duplicate candidate or opt-out conflict — hold dispatch and reconcile.",
  },
  {
    area: "Data quality & security",
    rule:
      "Duplicate conflicting event IDs, clock drift, unusual login failures, unknown device or inconsistent user assignment — quarantine and investigate.",
  },
];
