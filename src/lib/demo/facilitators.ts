/**
 * Facilitator feature — deterministic demo fixtures (admin brief §03
 * facilitator assignments, §04 facilitator uploads).
 *
 * Every record is synthetic: staff names are invented, contact numbers are
 * masked per programme policy (+254 7XX XXX XXX), and all identifiers are
 * programme codes. No real personal data, ever.
 */
import {
  COMMUNITIES as REGISTRY_COMMUNITIES,
  DEVICES as REGISTRY_DEVICES,
  FACILITATORS as REGISTRY_FACILITATORS,
  GROUPS as REGISTRY_GROUPS,
  type Community as RegistryCommunity,
  type Group as RegistryGroup,
} from "@/lib/demo/registry";

/* -------------------------------------------------------------------------- */
/* Programme reference data                                                    */
/* -------------------------------------------------------------------------- */

/** Data as-of cut-off (EAT). The portal only shows data actually received. */
export const AS_OF_ISO = "2026-12-28T16:00:00+03:00";
export const AS_OF_LABEL = "28 Dec 2026, 16:00";

export type Audience = "MIL" | "HUSBAND" | "PBW";
export type LanguageId = "en" | "sw" | "samburu" | "turkana" | "maasai";

export const AUDIENCE_LABELS: Record<Audience, string> = {
  MIL: "Mothers-in-law",
  HUSBAND: "Husbands",
  PBW: "PBW (group)",
};

export interface Language {
  language_id: LanguageId;
  name: string;
  status: "active" | "review";
}

export const LANGUAGES: Language[] = [
  { language_id: "samburu", name: "Samburu", status: "active" },
  { language_id: "sw", name: "Kiswahili", status: "active" },
  { language_id: "en", name: "English", status: "active" },
  { language_id: "turkana", name: "Turkana", status: "active" },
  { language_id: "maasai", name: "Maasai", status: "active" },
];

export function languageName(id: LanguageId): string {
  return LANGUAGES.find((l) => l.language_id === id)?.name ?? id;
}

export interface Community {
  community_id: string;
  name: string;
  sub_county: string;
  default_language: LanguageId;
}

/** Canonical communities from the registry. */
export const COMMUNITIES: Community[] = REGISTRY_COMMUNITIES.map(
  (c: RegistryCommunity): Community => ({
    community_id: c.community_id,
    name: c.display_name,
    sub_county: c.subcounty,
    default_language: c.default_language as LanguageId,
  }),
);

export function communityName(id: string): string {
  return COMMUNITIES.find((c) => c.community_id === id)?.name ?? id;
}

export interface Group {
  group_id: string;
  community_id: string;
  audience: Audience;
  cohort_name: string;
  /** Current facilitator; null = group awaiting assignment (shows on roster). */
  facilitator_id: string | null;
}

/**
 * Canonical cohorts from the registry (13 groups). `facilitator_id` is the
 * current facilitator/rotation custodian per the registry (null = awaiting
 * assignment, e.g. the planned GRP-ARCP-HUSB-01 cohort).
 */
export const GROUPS: Group[] = REGISTRY_GROUPS.map(
  (g: RegistryGroup): Group => ({
    group_id: g.group_id,
    community_id: g.community_id,
    audience: g.audience,
    cohort_name: g.cohort_name,
    facilitator_id: g.facilitator_id,
  }),
);

/* -------------------------------------------------------------------------- */
/* Device inventory (facilitator tablets)                                     */
/* -------------------------------------------------------------------------- */

export interface FacilitatorDevice {
  device_id: string;
  /** Deployed to the field per programme assumption (10 facilitator tablets). */
  deployed: boolean;
  owner_facilitator_id: string | null;
  assigned_since: string | null;
  last_sync: string;
  app_version: string;
  roster_version: string;
  content_version: string;
  /** Last reported local queue — the server cannot know the unsent queue of an offline tablet. */
  queue_reported: string;
}

/**
 * Facilitator tablets derived from the canonical fleet (registry): the nine
 * deployed facilitator tablets TAB-SMB-C-001…009 plus the hub spare C-010.
 * Assignment dates are facilitator-feature presentation; versions, sync times
 * and queue reports come from the registry (devices feature owns device facts).
 */
export const FACILITATOR_TABLETS_STORED = 1;

const ASSIGNED_SINCE: Record<string, string> = {
  "TAB-SMB-C-001": "2026-01-20",
  "TAB-SMB-C-002": "2026-01-21",
  "TAB-SMB-C-003": "2026-01-21",
  "TAB-SMB-C-004": "2026-01-22",
  "TAB-SMB-C-005": "2026-02-09",
  "TAB-SMB-C-006": "2026-04-06",
  "TAB-SMB-C-007": "2026-05-04",
  "TAB-SMB-C-008": "2026-06-01",
  "TAB-SMB-C-009": "2026-11-28",
};

const queueReport = (deviceId: string, queue: number | null): string =>
  deviceId === "TAB-SMB-C-010"
    ? "In store — Maralal hub"
    : queue === null
      ? "Not reported — device has never connected"
      : queue === 0
        ? "0 pending events"
        : `${queue} pending events at last check-in`;

export const FACILITATOR_DEVICES: FacilitatorDevice[] = REGISTRY_DEVICES.filter(
  (d) => d.type === "facilitator",
).map((d) => {
  const deployed = d.custodian_code !== null;
  const owner = REGISTRY_FACILITATORS.find((f) => f.device_id === d.device_id);
  return {
    device_id: d.device_id,
    deployed,
    owner_facilitator_id: owner?.facilitator_id ?? null,
    assigned_since: deployed ? ASSIGNED_SINCE[d.device_id] ?? null : null,
    last_sync: d.last_successful_sync ?? "2026-11-28T10:00:00+03:00",
    app_version: d.app_version ?? "v1.0.0",
    roster_version: d.roster_version ?? "v3",
    content_version: d.content_installed ?? "—",
    queue_reported: queueReport(d.device_id, d.last_reported_queue),
  };
});

/* -------------------------------------------------------------------------- */
/* Facilitator records                                                         */
/* -------------------------------------------------------------------------- */

export type FacilitatorStatus = "active" | "on_leave" | "inactive";

export const STATUS_LABELS: Record<FacilitatorStatus, string> = {
  active: "Active",
  on_leave: "On leave",
  inactive: "Inactive",
};

export type ProvisioningStatus = "provisioned" | "pending" | "suspended" | "revoked";

export const PROVISIONING_LABELS: Record<ProvisioningStatus, string> = {
  provisioned: "Provisioned",
  pending: "Pending",
  suspended: "Suspended",
  revoked: "Revoked",
};

/** §03 facilitator assignment: authorised groups + pathway, valid dates, replacement/transfer history. */
export interface FacilitatorAssignment {
  assignment_id: string;
  group_id: string;
  community_id: string;
  audience: Audience;
  valid_from: string;
  /** null = open-ended (current). */
  valid_to: string | null;
  state: "current" | "ended";
  change_note: string;
  /** Facilitator who took over this assignment when it ended. */
  replaced_by?: string;
  /** Facilitator this assignment replaced (replacement joins). */
  replaced?: string;
}

/** §09 facilitator events → session roll-up. Pending shows "—", never zero. */
export interface ChecklistItem {
  key: string;
  label: string;
  done: boolean;
}

export interface FacilitatorSession {
  session_id: string;
  group_id: string;
  audience: Audience;
  module_id: string;
  module_label: string;
  content_version: string;
  language_id: LanguageId;
  scheduled_date: string;
  /** Client occurrence timestamp; null until recorded and synced. */
  recorded_at: string | null;
  /** Server receive time; null until the batch arrives. */
  received_at: string | null;
  attendance_present: number | null;
  attendance_expected: number | null;
  /** Group records — never individual scores. */
  game_turns: number | null;
  game_reveals: number | null;
  participation_complete: boolean | null;
  checklist: ChecklistItem[];
  jingle: string | null;
  sync_acknowledged: boolean;
  status: "done" | "planned";
  note?: string;
}

export interface LoginEvent {
  timestamp: string;
  device_id: string;
  result: "success" | "failed";
  /** Failure reason code — diagnostic only, no credentials in payload. */
  reason?: string;
}

export interface AuditEntry {
  timestamp: string;
  /** Role-based actor only. */
  actor: string;
  action: string;
  reference: string;
  detail: string;
}

export interface DeviceTransfer {
  device_id: string;
  from: string;
  to: string;
  date: string;
  reason: string;
  reference: string;
}

export interface Facilitator {
  facilitator_id: string;
  display_name: string;
  staff_reference: string;
  /** Masked; restricted to authorised roles. null = not operationally necessary. */
  contact: string | null;
  community_id: string;
  languages: LanguageId[];
  status: FacilitatorStatus;
  provisioning: ProvisioningStatus;
  device: FacilitatorDevice | null;
  device_history: DeviceTransfer[];
  last_login: string | null;
  logins_30d: number;
  failed_logins_30d: number;
  assignments: FacilitatorAssignment[];
  sessions: FacilitatorSession[];
  login_history: LoginEvent[];
  audit: AuditEntry[];
  note?: string;
}

/* -------------------------------------------------------------------------- */
/* Fixture helpers (keep data deterministic and compact)                       */
/* -------------------------------------------------------------------------- */

function checklist(done: boolean, hasJingle: boolean): ChecklistItem[] {
  const items: ChecklistItem[] = [
    { key: "attendance", label: "Attendance registered", done },
    { key: "module", label: "Module screens delivered", done },
    { key: "discussion", label: "Discussion complete", done },
  ];
  if (hasJingle) items.push({ key: "jingle", label: "Jingle played", done });
  items.push({ key: "participation", label: "Participation marked complete", done });
  return items;
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

interface SessionSpec {
  id: string;
  group: string;
  audience: Audience;
  moduleId: string;
  moduleLabel: string;
  date: string;
  /** [present, expected]; null = not yet recorded (planned). */
  attendance: [number, number] | null;
  turns: number | null;
  reveals?: number;
  jingle?: string;
  language?: LanguageId;
  status?: "done" | "planned";
  note?: string;
}

function session(spec: SessionSpec): FacilitatorSession {
  const done = (spec.status ?? "done") === "done";
  const hasJingle = spec.jingle !== undefined;
  return {
    session_id: spec.id,
    group_id: spec.group,
    audience: spec.audience,
    module_id: spec.moduleId,
    module_label: spec.moduleLabel,
    content_version: "v1.0.0",
    language_id: spec.language ?? "samburu",
    scheduled_date: spec.date,
    recorded_at: done ? `${spec.date}T14:05:00+03:00` : null,
    received_at: done ? `${addDays(spec.date, 1)}T09:12:00+03:00` : null,
    attendance_present: spec.attendance !== null ? spec.attendance[0] : null,
    attendance_expected: spec.attendance !== null ? spec.attendance[1] : null,
    game_turns: done ? (spec.turns ?? 0) : null,
    game_reveals: done ? (spec.reveals ?? 0) : null,
    participation_complete: done ? true : null,
    checklist: checklist(done, hasJingle),
    jingle: spec.jingle ?? null,
    sync_acknowledged: done,
    status: done ? "done" : "planned",
    note: spec.note,
  };
}

/* -------------------------------------------------------------------------- */
/* Roster — 9 facilitators with Samburu-appropriate assignment patterns        */
/* -------------------------------------------------------------------------- */

export const FACILITATORS: Facilitator[] = [
  {
    facilitator_id: "FAC-001",
    display_name: "Grace Naserian",
    staff_reference: "OLM-SMB-101",
    contact: "+254 7XX XXX XXX",
    community_id: "COM-SMBC",
    languages: ["samburu", "sw"],
    status: "active",
    provisioning: "provisioned",
    device: FACILITATOR_DEVICES[0],
    device_history: [],
    last_login: "2026-12-26",
    logins_30d: 5,
    failed_logins_30d: 0,
    assignments: [
      {
        assignment_id: "ASG-2026-003",
        group_id: "GRP-SMBC-MIL-01",
        community_id: "COM-SMBC",
        audience: "MIL",
        valid_from: "2026-02-02",
        valid_to: null,
        state: "current",
        change_note: "Initial roster assignment from approved import ROST-2026-01-15.",
      },
      {
        assignment_id: "ASG-2026-041",
        group_id: "GRP-SMBC-PBW-03",
        community_id: "COM-SMBC",
        audience: "PBW",
        valid_from: "2026-10-12",
        valid_to: null,
        state: "current",
        change_note: "Household rotation custodianship received from FAC-003 on their transfer to Suguta Marmar; rotation schedule unchanged.",
        replaced: "FAC-003",
      },
    ],
    sessions: [
      session({ id: "SES-101", group: "GRP-SMBC-MIL-01", audience: "MIL", moduleId: "MIL01", moduleLabel: "MIL01 — Household food decisions", date: "2026-11-24", attendance: [18, 18], turns: 22, reveals: 20 }),
      session({ id: "SES-102", group: "GRP-SMBC-MIL-01", audience: "MIL", moduleId: "MIL02", moduleLabel: "MIL02 — Complementary feeding", date: "2026-12-01", attendance: [17, 18], turns: 26, reveals: 24, jingle: "MIL02-JINGLE-SAM-v01" }),
      session({ id: "SES-103", group: "GRP-SMBC-MIL-01", audience: "MIL", moduleId: "MIL03", moduleLabel: "MIL03 — Hygiene practices", date: "2026-12-08", attendance: [16, 18], turns: 24, reveals: 22 }),
      session({ id: "SES-104", group: "GRP-SMBC-MIL-01", audience: "MIL", moduleId: "MIL04", moduleLabel: "MIL04 — Maternal nutrition", date: "2026-12-15", attendance: [18, 18], turns: 28, reveals: 25 }),
      { ...session({ id: "SES-105", group: "GRP-SMBC-MIL-01", audience: "MIL", moduleId: "MIL05", moduleLabel: "MIL05 — Support networks", date: "2026-12-29", attendance: null, turns: null, status: "planned" }) },
      /* GRP-SMBC-PBW-03 household-rotation check-ins (custodianship since 12 Oct).
       * Attendance = [households visited, planned visits] — self-guided cohort,
       * so these are rotation check-ins, not delivery sessions. */
      session({ id: "SES-106", group: "GRP-SMBC-PBW-03", audience: "PBW", moduleId: "PBW01", moduleLabel: "PBW01 — rotation handover & check-in", date: "2026-10-24", attendance: [16, 20], turns: 18, reveals: 14 }),
      session({ id: "SES-108", group: "GRP-SMBC-PBW-03", audience: "PBW", moduleId: "PBW02", moduleLabel: "PBW02 — rotation handover & check-in", date: "2026-11-21", attendance: [17, 20], turns: 16, reveals: 12 }),
      session({ id: "SES-109", group: "GRP-SMBC-PBW-03", audience: "PBW", moduleId: "PBW03", moduleLabel: "PBW03 — rotation handover & check-in", date: "2026-12-15", attendance: [18, 20], turns: 14, reveals: 11 }),
    ],
    login_history: [
      { timestamp: "2026-12-26T08:41:00+03:00", device_id: "TAB-SMB-C-001", result: "success" },
      { timestamp: "2026-12-22T08:37:00+03:00", device_id: "TAB-SMB-C-001", result: "success" },
      { timestamp: "2026-12-15T08:52:00+03:00", device_id: "TAB-SMB-C-001", result: "success" },
      { timestamp: "2026-12-08T08:29:00+03:00", device_id: "TAB-SMB-C-001", result: "success" },
      { timestamp: "2026-12-01T09:03:00+03:00", device_id: "TAB-SMB-C-001", result: "success" },
    ],
    audit: [
      { timestamp: "2026-10-12T10:30:00+03:00", actor: "Programme manager", action: "Assignment received (transfer)", reference: "AUD-2026-0402", detail: "GRP-SMBC-PBW-03 household rotation received from FAC-003; roster version ROST-2026-10-12 synced to TAB-SMB-C-001." },
      { timestamp: "2026-02-02T09:15:00+03:00", actor: "Programme manager", action: "Assignment created", reference: "AUD-2026-0141", detail: "GRP-SMBC-MIL-01 (MIL pathway) valid from 02 Feb 2026." },
      { timestamp: "2026-01-20T11:02:00+03:00", actor: "System administrator", action: "Login code issued", reference: "AUD-2026-0121", detail: "Device login code issued for TAB-SMB-C-001; code stored hashed, never exported." },
      { timestamp: "2026-01-15T15:40:00+03:00", actor: "Programme manager", action: "Roster import", reference: "AUD-2026-0112", detail: "Facilitator FAC-001 imported from approved staff roster ROST-2026-01-15." },
    ],
  },
  {
    facilitator_id: "FAC-002",
    display_name: "Peter Lemoi",
    staff_reference: "OLM-SMB-102",
    contact: null,
    community_id: "COM-SMBC",
    languages: ["samburu", "sw", "en"],
    status: "active",
    provisioning: "provisioned",
    device: FACILITATOR_DEVICES[1],
    device_history: [],
    last_login: "2026-12-25",
    logins_30d: 4,
    failed_logins_30d: 0,
    assignments: [
      {
        assignment_id: "ASG-2026-004",
        group_id: "GRP-SMBC-HUSB-01",
        community_id: "COM-SMBC",
        audience: "HUSBAND",
        valid_from: "2026-02-04",
        valid_to: null,
        state: "current",
        change_note: "Initial roster assignment from approved import ROST-2026-01-15.",
      },
    ],
    sessions: [
      session({ id: "SES-111", group: "GRP-SMBC-HUSB-01", audience: "HUSBAND", moduleId: "HUSB01", moduleLabel: "HUSB01 — Shared decisions", date: "2026-12-02", attendance: [14, 16], turns: 18, reveals: 15, language: "samburu" }),
      session({ id: "SES-112", group: "GRP-SMBC-HUSB-01", audience: "HUSBAND", moduleId: "HUSB02", moduleLabel: "HUSB02 — Nutrition in the home", date: "2026-12-16", attendance: [13, 16], turns: 16, reveals: 14, language: "samburu" }),
    ],
    login_history: [
      { timestamp: "2026-12-25T09:12:00+03:00", device_id: "TAB-SMB-C-002", result: "success" },
      { timestamp: "2026-12-16T09:20:00+03:00", device_id: "TAB-SMB-C-002", result: "success" },
      { timestamp: "2026-12-02T08:55:00+03:00", device_id: "TAB-SMB-C-002", result: "success" },
      { timestamp: "2026-11-28T10:05:00+03:00", device_id: "TAB-SMB-C-002", result: "success" },
    ],
    audit: [
      { timestamp: "2026-02-04T09:00:00+03:00", actor: "Programme manager", action: "Assignment created", reference: "AUD-2026-0143", detail: "GRP-SMBC-HUSB-01 (HUSBAND pathway) valid from 04 Feb 2026." },
      { timestamp: "2026-01-21T10:44:00+03:00", actor: "System administrator", action: "Login code issued", reference: "AUD-2026-0122", detail: "Device login code issued for TAB-SMB-C-002 (hashed)." },
      { timestamp: "2026-01-15T15:40:00+03:00", actor: "Programme manager", action: "Roster import", reference: "AUD-2026-0112", detail: "Facilitator FAC-002 imported from approved staff roster ROST-2026-01-15." },
    ],
  },
  {
    facilitator_id: "FAC-003",
    display_name: "Joyce Lenkolae",
    staff_reference: "OLM-SMB-103",
    contact: "+254 7XX XXX XXX",
    community_id: "COM-SGTM",
    languages: ["samburu", "turkana"],
    status: "active",
    provisioning: "provisioned",
    device: FACILITATOR_DEVICES[2],
    device_history: [],
    last_login: "2026-12-22",
    logins_30d: 6,
    failed_logins_30d: 0,
    assignments: [
      {
        assignment_id: "ASG-2026-007",
        group_id: "GRP-SMBC-PBW-03",
        community_id: "COM-SMBC",
        audience: "PBW",
        valid_from: "2026-10-05",
        valid_to: "2026-10-12",
        state: "ended",
        change_note: "Rotation custodianship ended on relocation to Suguta Marmar; the household rotation passed to FAC-001.",
        replaced_by: "FAC-001",
      },
      {
        assignment_id: "ASG-2026-040",
        group_id: "GRP-SGTM-MIL-01",
        community_id: "COM-SGTM",
        audience: "MIL",
        valid_from: "2026-10-12",
        valid_to: null,
        state: "current",
        change_note: "Transfer from the Maralal Central household rotation GRP-SMBC-PBW-03 (custodianship passed to FAC-001; audited transfer AUD-2026-0401).",
      },
    ],
    sessions: [
      session({ id: "SES-121", group: "GRP-SGTM-MIL-01", audience: "MIL", moduleId: "MIL01", moduleLabel: "MIL01 — Household food decisions", date: "2026-12-22", attendance: [14, 16], turns: 24, reveals: 21, language: "samburu" }),
            { ...session({ id: "SES-123", group: "GRP-SGTM-MIL-01", audience: "MIL", moduleId: "MIL02", moduleLabel: "MIL02 — Complementary feeding", date: "2026-12-30", attendance: null, turns: null, status: "planned" }) },
    ],
    login_history: [
      { timestamp: "2026-12-22T08:47:00+03:00", device_id: "TAB-SMB-C-003", result: "success" },
      { timestamp: "2026-12-05T09:02:00+03:00", device_id: "TAB-SMB-C-003", result: "success" },
      { timestamp: "2026-11-24T08:38:00+03:00", device_id: "TAB-SMB-C-003", result: "success" },
      { timestamp: "2026-10-26T08:41:00+03:00", device_id: "TAB-SMB-C-003", result: "success" },
    ],
    audit: [
      { timestamp: "2026-10-12T10:30:00+03:00", actor: "Programme manager", action: "Assignment transfer", reference: "AUD-2026-0401", detail: "Facilitator transferred COM-SMBC → COM-SGTM: GRP-SMBC-PBW-03 custodianship ended (passed to FAC-001), GRP-SGTM-MIL-01 valid from 12 Oct 2026. Device TAB-SMB-C-003 ownership unchanged." },
      { timestamp: "2026-02-02T09:15:00+03:00", actor: "Programme manager", action: "Assignment created", reference: "AUD-2026-0145", detail: "GRP-SMBC-PBW-03 (PBW household rotation) custodian from 05 Oct 2026." },
      { timestamp: "2026-01-15T15:40:00+03:00", actor: "Programme manager", action: "Roster import", reference: "AUD-2026-0112", detail: "Facilitator FAC-003 imported from approved staff roster ROST-2026-01-15." },
    ],
  },
  {
    facilitator_id: "FAC-004",
    display_name: "Samuel Letipila",
    staff_reference: "OLM-SMB-104",
    contact: null,
    community_id: "COM-SGTM",
    languages: ["samburu"],
    status: "on_leave",
    provisioning: "suspended",
    device: FACILITATOR_DEVICES[3],
    device_history: [],
    last_login: "2026-11-18",
    logins_30d: 1,
    failed_logins_30d: 0,
    note: "On approved leave until 31 Jan 2027 — group GRP-SGTM-PBW-01 covered by replacement FAC-009; device TAB-SMB-C-004 retained by FAC-004 (last sync 18 Dec; package download interrupted, retrying with backoff).",
    assignments: [
      {
        assignment_id: "ASG-2026-012",
        group_id: "GRP-SGTM-PBW-01",
        community_id: "COM-SGTM",
        audience: "PBW",
        valid_from: "2026-09-28",
        valid_to: "2026-11-30",
        state: "ended",
        change_note: "Ended on approved leave; group handed over to replacement FAC-009 with two-day overlap for handover.",
        replaced_by: "FAC-009",
      },
    ],
    sessions: [
      session({ id: "SES-131", group: "GRP-SGTM-PBW-01", audience: "PBW", moduleId: "PBW01", moduleLabel: "PBW01 — rotation handover & check-in", date: "2026-10-20", attendance: [12, 15], turns: 14, reveals: 12, language: "samburu" }),
      {
        ...session({ id: "SES-132", group: "GRP-SGTM-PBW-01", audience: "PBW", moduleId: "PBW02", moduleLabel: "PBW02 — rotation handover & check-in", date: "2026-11-17", attendance: null, turns: null, status: "planned" }),
        note: "Missed planned meeting — facilitator on approved leave. Confirmed missing once coverage confirmed; reschedule pending.",
      },
    ],
    login_history: [
      { timestamp: "2026-11-18T08:35:00+03:00", device_id: "TAB-SMB-C-004", result: "success" },
      { timestamp: "2026-11-03T08:41:00+03:00", device_id: "TAB-SMB-C-004", result: "success" },
      { timestamp: "2026-10-20T08:29:00+03:00", device_id: "TAB-SMB-C-004", result: "success" },
    ],
    audit: [
      { timestamp: "2026-11-30T12:00:00+03:00", actor: "System administrator", action: "Account suspended", reference: "AUD-2026-0481", detail: "Login provisioning suspended for approved leave; no credential revocation signal to an offline tablet until next sync." },
      { timestamp: "2026-11-28T09:40:00+03:00", actor: "Programme manager", action: "Replacement assigned", reference: "AUD-2026-0471", detail: "FAC-009 assigned to GRP-SGTM-PBW-01 from 28 Nov 2026, replacing FAC-004 (approved leave)." },
      { timestamp: "2026-03-02T09:00:00+03:00", actor: "Programme manager", action: "Assignment created", reference: "AUD-2026-0161", detail: "GRP-SGTM-PBW-01 (PBW household rotation) custodian from 28 Sep 2026." },
      { timestamp: "2026-01-15T15:40:00+03:00", actor: "Programme manager", action: "Roster import", reference: "AUD-2026-0112", detail: "Facilitator FAC-004 imported from approved staff roster ROST-2026-01-15." },
    ],
  },
  {
    facilitator_id: "FAC-005",
    display_name: "Agnes Nasieku",
    staff_reference: "OLM-SMB-105",
    contact: "+254 7XX XXX XXX",
    community_id: "COM-ANGN",
    languages: ["samburu", "sw"],
    status: "active",
    provisioning: "provisioned",
    device: FACILITATOR_DEVICES[4],
    device_history: [],
    last_login: "2026-12-26",
    logins_30d: 4,
    failed_logins_30d: 0,
    assignments: [
      {
        assignment_id: "ASG-2026-015",
        group_id: "GRP-ANGN-HUSB-01",
        community_id: "COM-ANGN",
        audience: "HUSBAND",
        valid_from: "2026-02-09",
        valid_to: null,
        state: "current",
        change_note: "Initial roster assignment from approved import ROST-2026-01-15.",
      },
    ],
    sessions: [
      session({ id: "SES-141", group: "GRP-ANGN-HUSB-01", audience: "HUSBAND", moduleId: "HUSB01", moduleLabel: "HUSB01 — Shared decisions", date: "2026-12-19", attendance: [13, 15], turns: 20, reveals: 18, language: "samburu" }),
      { ...session({ id: "SES-142", group: "GRP-ANGN-HUSB-01", audience: "HUSBAND", moduleId: "HUSB02", moduleLabel: "HUSB02 — Nutrition in the home", date: "2026-12-30", attendance: null, turns: null, status: "planned" }) },
    ],
    login_history: [
      { timestamp: "2026-12-26T08:33:00+03:00", device_id: "TAB-SMB-C-005", result: "success" },
      { timestamp: "2026-12-19T08:47:00+03:00", device_id: "TAB-SMB-C-005", result: "success" },
      { timestamp: "2026-12-05T08:36:00+03:00", device_id: "TAB-SMB-C-005", result: "success" },
      { timestamp: "2026-11-21T09:10:00+03:00", device_id: "TAB-SMB-C-005", result: "success" },
    ],
    audit: [
      { timestamp: "2026-02-09T09:05:00+03:00", actor: "Programme manager", action: "Assignment created", reference: "AUD-2026-0152", detail: "GRP-ANGN-HUSB-01 (HUSBAND pathway) valid from 09 Feb 2026." },
      { timestamp: "2026-02-09T08:40:00+03:00", actor: "System administrator", action: "Login code issued", reference: "AUD-2026-0151", detail: "Device login code issued for TAB-SMB-C-005 (hashed)." },
      { timestamp: "2026-01-15T15:40:00+03:00", actor: "Programme manager", action: "Roster import", reference: "AUD-2026-0112", detail: "Facilitator FAC-005 imported from approved staff roster ROST-2026-01-15." },
    ],
  },
  {
    facilitator_id: "FAC-006",
    display_name: "Michael Parsaloi",
    staff_reference: "OLM-SMB-106",
    contact: null,
    community_id: "COM-ANGN",
    languages: ["samburu", "en"],
    status: "active",
    provisioning: "provisioned",
    device: FACILITATOR_DEVICES[5],
    device_history: [],
    last_login: "2026-12-20",
    logins_30d: 3,
    failed_logins_30d: 0,
    assignments: [
      {
        assignment_id: "ASG-2026-022",
        group_id: "GRP-ANGN-PBW-02",
        community_id: "COM-ANGN",
        audience: "PBW",
        valid_from: "2026-04-06",
        valid_to: null,
        state: "current",
        change_note: "Initial roster assignment from approved import ROST-2026-02-20.",
      },
    ],
    sessions: [
      session({ id: "SES-151", group: "GRP-ANGN-PBW-02", audience: "PBW", moduleId: "PBW01", moduleLabel: "PBW01 — rotation handover & check-in", date: "2026-11-25", attendance: [15, 16], turns: 16, reveals: 14, language: "samburu" }),
      session({ id: "SES-152", group: "GRP-ANGN-PBW-02", audience: "PBW", moduleId: "PBW02", moduleLabel: "PBW02 — rotation handover & check-in", date: "2026-12-16", attendance: [13, 16], turns: 12, reveals: 11, language: "samburu" }),
      { ...session({ id: "SES-153", group: "GRP-ANGN-PBW-02", audience: "PBW", moduleId: "PBW03", moduleLabel: "PBW03 — rotation handover & check-in", date: "2026-12-30", attendance: null, turns: null, status: "planned" }) },
      { ...session({ id: "SES-154", group: "GRP-ANGN-PBW-02", audience: "PBW", moduleId: "PBW04", moduleLabel: "PBW04 — rotation handover & check-in", date: "2027-01-13", attendance: null, turns: null, status: "planned" }) },
    ],
    login_history: [
      { timestamp: "2026-12-20T08:52:00+03:00", device_id: "TAB-SMB-C-006", result: "success" },
      { timestamp: "2026-12-16T08:44:00+03:00", device_id: "TAB-SMB-C-006", result: "success" },
      { timestamp: "2026-11-25T09:01:00+03:00", device_id: "TAB-SMB-C-006", result: "success" },
    ],
    audit: [
      { timestamp: "2026-04-06T09:00:00+03:00", actor: "Programme manager", action: "Assignment created", reference: "AUD-2026-0221", detail: "GRP-ANGN-PBW-02 (PBW household rotation) custodian from 16 Oct 2026." },
      { timestamp: "2026-02-20T15:22:00+03:00", actor: "Programme manager", action: "Roster import", reference: "AUD-2026-0202", detail: "Facilitator FAC-006 imported from approved staff roster ROST-2026-02-20." },
    ],
  },
  {
    facilitator_id: "FAC-007",
    display_name: "Diana Lelei",
    staff_reference: "OLM-SMB-107",
    contact: "+254 7XX XXX XXX",
    community_id: "COM-BARG",
    languages: ["samburu", "turkana"],
    status: "active",
    provisioning: "provisioned",
    device: FACILITATOR_DEVICES[6],
    device_history: [],
    last_login: "2026-12-14",
    logins_30d: 2,
    failed_logins_30d: 2,
    assignments: [
      {
        assignment_id: "ASG-2026-028",
        group_id: "GRP-BARG-HUSB-01",
        community_id: "COM-BARG",
        audience: "HUSBAND",
        valid_from: "2026-05-04",
        valid_to: null,
        state: "current",
        change_note: "Initial roster assignment from approved import ROST-2026-02-20.",
      },
      {
        assignment_id: "ASG-2026-029",
        group_id: "GRP-BARG-MIL-01",
        community_id: "COM-BARG",
        audience: "MIL",
        valid_from: "2026-11-02",
        valid_to: null,
        state: "current",
        change_note: "Second Baragoi cohort received at activation — multiple groups per facilitator per approved rules.",
      },
    ],
    sessions: [
      session({ id: "SES-167", group: "GRP-BARG-MIL-01", audience: "MIL", moduleId: "MIL01", moduleLabel: "MIL01 — Household food decisions", date: "2026-12-20", attendance: [17, 19], turns: 22, reveals: 11, language: "turkana" }),
      { ...session({ id: "SES-168", group: "GRP-BARG-MIL-01", audience: "MIL", moduleId: "MIL02", moduleLabel: "MIL02 — Complementary feeding", date: "2027-01-06", attendance: null, turns: null, status: "planned" }) },
      session({ id: "SES-161", group: "GRP-BARG-HUSB-01", audience: "HUSBAND", moduleId: "HUSB01", moduleLabel: "HUSB01 — Shared decisions", date: "2026-11-27", attendance: [12, 14], turns: 14, reveals: 13, language: "samburu" }),
      session({ id: "SES-162", group: "GRP-BARG-HUSB-01", audience: "HUSBAND", moduleId: "HUSB02", moduleLabel: "HUSB02 — Nutrition in the home", date: "2026-12-11", attendance: [11, 14], turns: 12, reveals: 10, language: "samburu" }),
      { ...session({ id: "SES-163", group: "GRP-BARG-HUSB-01", audience: "HUSBAND", moduleId: "HUSB03", moduleLabel: "HUSB03 — Caring practices", date: "2026-12-31", attendance: null, turns: null, status: "planned" }) },
      { ...session({ id: "SES-164", group: "GRP-BARG-HUSB-01", audience: "HUSBAND", moduleId: "HUSB04", moduleLabel: "HUSB04 — Family planning support", date: "2027-01-14", attendance: null, turns: null, status: "planned" }) },
      { ...session({ id: "SES-165", group: "GRP-BARG-HUSB-01", audience: "HUSBAND", moduleId: "HUSB05", moduleLabel: "HUSB05 — Water and hygiene", date: "2027-01-28", attendance: null, turns: null, status: "planned" }) },
      { ...session({ id: "SES-166", group: "GRP-BARG-HUSB-01", audience: "HUSBAND", moduleId: "HUSB06", moduleLabel: "HUSB06 — Closing session", date: "2027-02-11", attendance: null, turns: null, status: "planned" }) },
    ],
    login_history: [
      { timestamp: "2026-12-14T08:55:00+03:00", device_id: "TAB-SMB-C-007", result: "success" },
      { timestamp: "2026-12-12T09:10:00+03:00", device_id: "TAB-SMB-C-007", result: "failed", reason: "invalid_code" },
      { timestamp: "2026-12-11T08:40:00+03:00", device_id: "TAB-SMB-C-007", result: "success" },
      { timestamp: "2026-12-09T16:22:00+03:00", device_id: "TAB-SMB-C-007", result: "failed", reason: "invalid_code" },
      { timestamp: "2026-11-27T08:36:00+03:00", device_id: "TAB-SMB-C-007", result: "success" },
    ],
    audit: [
      { timestamp: "2026-12-09T16:25:00+03:00", actor: "Sync service", action: "Failed logins flagged", reference: "ALR-2026-0742", detail: "Two invalid device code attempts in 30 days — diagnostic only; code reset offered via authorised workflow." },
      { timestamp: "2026-11-02T09:10:00+03:00", actor: "Programme manager", action: "Assignment created", reference: "AUD-2026-0291", detail: "GRP-BARG-MIL-01 (MIL pathway) valid from 02 Nov 2026; FAC-007 leads both Baragoi cohorts per the approved multi-group rule." },
      { timestamp: "2026-05-04T09:00:00+03:00", actor: "Programme manager", action: "Assignment created", reference: "AUD-2026-0281", detail: "GRP-BARG-HUSB-01 (HUSBAND pathway) valid from 04 May 2026." },
      { timestamp: "2026-02-20T15:22:00+03:00", actor: "Programme manager", action: "Roster import", reference: "AUD-2026-0202", detail: "Facilitator FAC-007 imported from approved staff roster ROST-2026-02-20." },
    ],
  },
  {
    facilitator_id: "FAC-008",
    display_name: "Joseph Parsantoi",
    staff_reference: "OLM-SMB-108",
    contact: null,
    community_id: "COM-ARCP",
    languages: ["samburu", "sw", "en"],
    status: "active",
    provisioning: "provisioned",
    device: FACILITATOR_DEVICES[7],
    device_history: [],
    last_login: "2026-12-27",
    logins_30d: 4,
    failed_logins_30d: 0,
    assignments: [
      {
        assignment_id: "ASG-2026-031",
        group_id: "GRP-ARCP-MIL-01",
        community_id: "COM-ARCP",
        audience: "MIL",
        valid_from: "2026-06-01",
        valid_to: null,
        state: "current",
        change_note: "Initial roster assignment from approved import ROST-2026-02-20.",
      },
      {
        assignment_id: "ASG-2026-033",
        group_id: "GRP-ARCP-PBW-01",
        community_id: "COM-ARCP",
        audience: "PBW",
        valid_from: "2026-11-16",
        valid_to: null,
        state: "current",
        change_note: "Household rotation custodian for the Archer's Post PBW cohort; rotation tablets pending delivery.",
      },
    ],
    sessions: [
      session({ id: "SES-171", group: "GRP-ARCP-MIL-01", audience: "MIL", moduleId: "MIL01", moduleLabel: "MIL01 — Household food decisions", date: "2026-12-05", attendance: [11, 13], turns: 22, reveals: 19, language: "samburu" }),
      session({ id: "SES-172", group: "GRP-ARCP-MIL-01", audience: "MIL", moduleId: "MIL02", moduleLabel: "MIL02 — Complementary feeding", date: "2026-12-12", attendance: [10, 13], turns: 25, reveals: 23, jingle: "MIL02-JINGLE-SAM-v01", language: "samburu" }),
      session({ id: "SES-173", group: "GRP-ARCP-MIL-01", audience: "MIL", moduleId: "MIL03", moduleLabel: "MIL03 — Hygiene practices", date: "2026-12-19", attendance: [13, 13], turns: 19, reveals: 17, language: "samburu" }),
      { ...session({ id: "SES-174", group: "GRP-ARCP-MIL-01", audience: "MIL", moduleId: "MIL04", moduleLabel: "MIL04 — Maternal nutrition", date: "2026-12-31", attendance: null, turns: null, status: "planned" }) },
      { ...session({ id: "SES-175", group: "GRP-ARCP-MIL-01", audience: "MIL", moduleId: "MIL05", moduleLabel: "MIL05 — Support networks", date: "2027-01-07", attendance: null, turns: null, status: "planned" }) },
      { ...session({ id: "SES-176", group: "GRP-ARCP-MIL-01", audience: "MIL", moduleId: "MIL06", moduleLabel: "MIL06 — Closing session", date: "2027-01-14", attendance: null, turns: null, status: "planned" }) },
    ],
    login_history: [
      { timestamp: "2026-12-27T08:29:00+03:00", device_id: "TAB-SMB-C-008", result: "success" },
      { timestamp: "2026-12-19T08:47:00+03:00", device_id: "TAB-SMB-C-008", result: "success" },
      { timestamp: "2026-12-12T09:05:00+03:00", device_id: "TAB-SMB-C-008", result: "success" },
      { timestamp: "2026-12-05T08:38:00+03:00", device_id: "TAB-SMB-C-008", result: "success" },
    ],
    audit: [
      { timestamp: "2026-06-01T09:10:00+03:00", actor: "Programme manager", action: "Assignment created", reference: "AUD-2026-0311", detail: "GRP-ARCP-MIL-01 (MIL pathway) valid from 01 Jun 2026." },
      { timestamp: "2026-02-20T15:22:00+03:00", actor: "Programme manager", action: "Roster import", reference: "AUD-2026-0202", detail: "Facilitator FAC-008 imported from approved staff roster ROST-2026-02-20." },
    ],
  },
  {
    facilitator_id: "FAC-009",
    display_name: "Naomi Lekenyai",
    staff_reference: "OLM-SMB-109",
    contact: null,
    community_id: "COM-SGTM",
    languages: ["samburu", "turkana"],
    status: "active",
    provisioning: "provisioned",
    device: FACILITATOR_DEVICES[8],
    device_history: [],
    last_login: "2026-12-27",
    logins_30d: 5,
    failed_logins_30d: 0,
    note: "Replacement facilitator for FAC-004 (approved leave). Device TAB-SMB-C-009 assigned for the replacement posting; roster scoped to GRP-SGTM-PBW-01 only.",
    assignments: [
      {
        assignment_id: "ASG-2026-048",
        group_id: "GRP-SGTM-PBW-01",
        community_id: "COM-SGTM",
        audience: "PBW",
        valid_from: "2026-11-28",
        valid_to: null,
        state: "current",
        change_note: "Replacement assignment covering FAC-004 during approved leave; overlap handover 28–30 Nov 2026.",
        replaced: "FAC-004",
      },
    ],
    sessions: [
      session({ id: "SES-181", group: "GRP-SGTM-PBW-01", audience: "PBW", moduleId: "PBW03", moduleLabel: "PBW03 — rotation handover & check-in", date: "2026-12-12", attendance: [14, 15], turns: 18, reveals: 16, language: "samburu" }),
      { ...session({ id: "SES-182", group: "GRP-SGTM-PBW-01", audience: "PBW", moduleId: "PBW04", moduleLabel: "PBW04 — rotation handover & check-in", date: "2027-01-08", attendance: null, turns: null, status: "planned" }) },
    ],
    login_history: [
      { timestamp: "2026-12-27T11:02:00+03:00", device_id: "TAB-SMB-C-009", result: "success" },
      { timestamp: "2026-12-12T08:56:00+03:00", device_id: "TAB-SMB-C-009", result: "success" },
      { timestamp: "2026-11-30T09:14:00+03:00", device_id: "TAB-SMB-C-009", result: "success" },
      { timestamp: "2026-11-28T10:20:00+03:00", device_id: "TAB-SMB-C-009", result: "success" },
    ],
    audit: [
      { timestamp: "2026-11-30T10:05:00+03:00", actor: "System administrator", action: "Login code reissued", reference: "AUD-2026-0484", detail: "Login code issued for device TAB-SMB-C-009 at the replacement assignment." },
      { timestamp: "2026-11-28T09:40:00+03:00", actor: "Programme manager", action: "Replacement assigned", reference: "AUD-2026-0471", detail: "FAC-009 assigned to GRP-SGTM-PBW-01 from 28 Nov 2026, replacing FAC-004." },
      { timestamp: "2026-09-20T14:30:00+03:00", actor: "Programme manager", action: "Roster import", reference: "AUD-2026-0902", detail: "Facilitator FAC-009 imported from approved staff roster ROST-2026-09-20 (held spare until assignment)." },
    ],
  },
];

/* -------------------------------------------------------------------------- */
/* Bulk upload demo file (admin brief §04 facilitators CSV/XLSX)               */
/* -------------------------------------------------------------------------- */

/**
 * Raw staff-file row exactly as parsed from CSV/XLSX: every field is a string,
 * validation happens in the import preview. `row` is the spreadsheet row number
 * (row 1 is the header).
 */
export interface RawStaffRow {
  row: number;
  facilitator_id: string;
  staff_reference: string;
  community_id: string;
  group_id: string;
  /** ";"-separated language codes. */
  languages: string;
  device_id: string;
  status: string;
  valid_from: string;
  valid_to: string;
}

/** demo_facilitators.xlsx — 4 rows: 3 valid new assignments, 1 unknown group. */
export const DEMO_UPLOAD_FILE = { name: "demo_facilitators.xlsx", rowCount: 4 };

export const DEMO_UPLOAD_ROWS: RawStaffRow[] = [
  { row: 2, facilitator_id: "FAC-010", staff_reference: "OLM-SMB-110", community_id: "COM-ARCP", group_id: "GRP-ARCP-HUSB-01", languages: "samburu;sw", device_id: "TAB-SMB-C-010", status: "active", valid_from: "2026-01-11", valid_to: "" },
  { row: 3, facilitator_id: "FAC-011", staff_reference: "OLM-SMB-111", community_id: "COM-ANGN", group_id: "GRP-ANGN-HUSB-01", languages: "samburu;turkana", device_id: "", status: "active", valid_from: "2026-01-11", valid_to: "" },
  { row: 4, facilitator_id: "FAC-012", staff_reference: "OLM-SMB-112", community_id: "COM-ARCP", group_id: "GRP-ARCP-PBW-01", languages: "samburu;sw", device_id: "", status: "active", valid_from: "2026-01-11", valid_to: "" },
  // Invalid-by-design row: GRP-SMBC-MIL-99 is not a configured group (coherence: allow-invalid-id).
  { row: 5, facilitator_id: "FAC-013", staff_reference: "OLM-SMB-113", community_id: "COM-SMBC", group_id: "GRP-SMBC-MIL-99", languages: "samburu", device_id: "TAB-SMB-C-001", status: "active", valid_from: "2026-01-11", valid_to: "" },
];

/* -------------------------------------------------------------------------- */
/* Aggregates & helpers                                                        */
/* -------------------------------------------------------------------------- */

export function checklistComplete(s: FacilitatorSession): boolean {
  return s.status === "done" && s.checklist.every((item) => item.done);
}

export interface SessionTotals {
  delivered: number;
  planned: number;
  /** Summed roll-call across delivered sessions; null = none delivered yet. */
  attendancePresent: number | null;
  attendanceExpected: number | null;
  gameTurns: number | null;
  gameReveals: number | null;
  /** Delivered sessions with a complete checklist / delivered sessions. */
  checklistDone: number;
}

export function sessionTotals(f: Facilitator): SessionTotals {
  const done = f.sessions.filter((s) => s.status === "done");
  const present = done.reduce((sum, s) => sum + (s.attendance_present ?? 0), 0);
  const expected = done.reduce((sum, s) => sum + (s.attendance_expected ?? 0), 0);
  return {
    delivered: done.length,
    planned: f.sessions.length,
    attendancePresent: done.length > 0 ? present : null,
    attendanceExpected: done.length > 0 ? expected : null,
    gameTurns: done.length > 0 ? done.reduce((sum, s) => sum + (s.game_turns ?? 0), 0) : null,
    gameReveals: done.length > 0 ? done.reduce((sum, s) => sum + (s.game_reveals ?? 0), 0) : null,
    checklistDone: done.filter(checklistComplete).length,
  };
}

export interface RosterSummary {
  total: number;
  active: number;
  onLeave: number;
  assignmentsCurrent: number;
  groupsTotal: number;
  groupsUnassigned: number;
  sessionsDelivered: number;
  sessionsPlanned: number;
  tabletsAssigned: number;
  tabletsDeployed: number;
  provisioned: number;
  suspended: number;
}

export function rosterSummary(facilitators: Facilitator[]): RosterSummary {
  const sessionsDelivered = facilitators.reduce((sum, f) => sum + sessionTotals(f).delivered, 0);
  const sessionsPlanned = facilitators.reduce((sum, f) => sum + f.sessions.length, 0);
  return {
    total: facilitators.length,
    active: facilitators.filter((f) => f.status === "active").length,
    onLeave: facilitators.filter((f) => f.status === "on_leave").length,
    assignmentsCurrent: facilitators.reduce((sum, f) => sum + f.assignments.filter((a) => a.state === "current").length, 0),
    groupsTotal: GROUPS.length,
    groupsUnassigned: GROUPS.filter((g) => g.facilitator_id === null).length,
    sessionsDelivered,
    sessionsPlanned,
    tabletsAssigned: facilitators.filter((f) => f.device !== null).length,
    tabletsDeployed: FACILITATOR_DEVICES.filter((d) => d.deployed).length,
    provisioned: facilitators.filter((f) => f.provisioning === "provisioned").length,
    suspended: facilitators.filter((f) => f.provisioning === "suspended").length,
  };
}

/* -------------------------------------------------------------------------- */
/* Date formatting (deterministic, EAT)                                        */
/* -------------------------------------------------------------------------- */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-26" → "26 Dec". */
export function fmtDate(iso: string): string {
  const [, m, d] = iso.slice(0, 10).split("-");
  return `${Number(d)} ${MONTHS[Number(m) - 1]}`;
}

/** "2026-12-26" → "26 Dec 2026". */
export function fmtDateFull(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
}

/** "2026-12-22T14:05:00+03:00" → "22 Dec 2026, 14:05 EAT". */
export function fmtDateTime(iso: string): string {
  return `${fmtDateFull(iso)}, ${iso.slice(11, 16)} EAT`;
}

/** Whole days between two ISO date strings (as-of minus date). */
export function daysBefore(isoDate: string, asOfIso: string): number {
  const a = Date.parse(`${asOfIso.slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${isoDate.slice(0, 10)}T00:00:00Z`);
  return Math.round((a - b) / 86_400_000);
}

/** "2026-02-02"/null → "02 Feb 2026 → present" | "02 Feb 2026 → 12 Oct 2026". */
export function assignmentRange(validFrom: string, validTo: string | null): string {
  return `${fmtDateFull(validFrom)} → ${validTo === null ? "present" : fmtDateFull(validTo)}`;
}

/* -------------------------------------------------------------------------- */
/* Data access — demo fixtures only.                                            */
/*                                                                              */
/* Live wiring lives in the client views (src/components/facilitators/           */
/* *Live.tsx): it fetches /admin/facilitators with the authed apiGet (the       */
/* old branch here called the unauthed, unprefixed path and miscast the         */
/* FacilitatorListItem payload into this demo shape — removed rather than       */
/* left as a build-time trap for live-mode prerenders).                          */
/* -------------------------------------------------------------------------- */

export async function fetchFacilitators(): Promise<Facilitator[]> {
  return FACILITATORS;
}

export async function fetchFacilitator(id: string): Promise<Facilitator | undefined> {
  return FACILITATORS.find((f) => f.facilitator_id === id);
}
