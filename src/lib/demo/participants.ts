/**
 * Participants — deterministic demo fixtures and roster-import logic.
 *
 * Zero real PII by construction: participants are opaque codes (never names),
 * phones are stored/displayed masked (+254 7XX XXX XXX), and PINs exist only
 * as state + verifier notes. Registration and PIN credentials are modelled
 * separately from IVR consent per admin brief §04.
 *
 * The import pipeline (validate → preview → explicit confirm → transactional
 * commit) is pure and reusable: it mirrors the production contract so the UI
 * can be reviewed before the FastAPI backend ships.
 *
 * P0 coherence: groups and communities come from the registry (canonical
 * 13 cohorts / 5 communities). The fixture roster is the PBW household
 * cohort — the 200-participant denominator the dashboard reach KPI uses
 * (GRP-SMBC-PBW-03 80 · GRP-SGTM-PBW-01 50 · GRP-ANGN-PBW-02 40 ·
 * GRP-ARCP-PBW-01 30), with 144 participants reached in the demo period.
 * MIL/HUSBAND cohorts record attendance as group roll-call, not coded
 * roster entries (facilitator feature).
 */
import type { EventDimensions } from "@/lib/api";
import {
  COMMUNITY_NAMES,
  GROUPS as REGISTRY_GROUPS,
  facilitatorOfGroup,
} from "@/lib/demo/registry";

/* ------------------------------------------------------------------ */
/* Shared dimensions                                                    */
/* ------------------------------------------------------------------ */

export type Audience = EventDimensions["audience"];
export type LanguageId = "en" | "sw" | "samburu" | "turkana" | "maasai";
export type ParticipantStatus = "active" | "inactive";
export type Pathway = "household" | "group";
export type ConsentStatus = "granted" | "withdrawn" | "none";
export type PinLifecycle = "issued" | "never-issued" | "revoked";

export const AS_OF = "28 Dec 2026 18:00";
export const MASKED_PHONE = "+254 7XX XXX XXX";

export const LANGUAGE_OPTIONS: ReadonlyArray<{ id: LanguageId; label: string }> =
  [
    { id: "en", label: "English" },
    { id: "sw", label: "Kiswahili" },
    { id: "samburu", label: "Samburu" },
    { id: "turkana", label: "Turkana" },
    { id: "maasai", label: "Maa" },
  ];

export const AUDIENCES: readonly Audience[] = ["MIL", "HUSBAND", "PBW"];

export const PATHWAY_LABEL: Record<Pathway, string> = {
  household: "Household · self-guided",
  group: "Group · facilitator-guided",
};

export const languageLabel = (id: string): string =>
  LANGUAGE_OPTIONS.find((l) => l.id === id)?.label ?? id;

export interface GroupConfig {
  id: string;
  community: string;
  audience: Audience;
  pathway: Pathway;
}

/** Canonical communities from the registry. */
export const COMMUNITIES: readonly string[] = COMMUNITY_NAMES;

const COMMUNITY_BY_ID: Record<string, string> = {
  "COM-SMBC": "Maralal Central",
  "COM-SGTM": "Suguta Marmar",
  "COM-ANGN": "Angata Nanyukie",
  "COM-BARG": "Baragoi",
  "COM-ARCP": "Archer's Post",
};

/** Canonical cohorts from the registry (13 groups, community + audience + pathway). */
export const GROUPS: readonly GroupConfig[] = REGISTRY_GROUPS.map((g) => ({
  id: g.group_id,
  community: COMMUNITY_BY_ID[g.community_id] ?? g.community_id,
  audience: g.audience,
  pathway: g.delivery_mode === "self-guided" ? ("household" as const) : ("group" as const),
}));

const groupById = (id: string): GroupConfig | undefined =>
  GROUPS.find((g) => g.id === id);

/**
 * Facilitator label per community for generated attendance rows — derived
 * from the registry (the community's PBW household-cohort custodian, with a
 * fallback to a facilitator based in the community).
 */
const FACILITATOR_BY_COMMUNITY: Record<string, string> = {};
for (const groupId of [
  "GRP-SMBC-PBW-03",
  "GRP-SGTM-PBW-01",
  "GRP-ANGN-PBW-02",
  "GRP-ARCP-PBW-01",
  "GRP-BARG-MIL-01",
]) {
  const f = facilitatorOfGroup(groupId);
  const community = GROUPS.find((g) => g.id === groupId)?.community;
  if (f && community && !FACILITATOR_BY_COMMUNITY[community]) {
    FACILITATOR_BY_COMMUNITY[community] = `Facilitator ${f.facilitator_id}`;
  }
}

/* ------------------------------------------------------------------ */
/* Participant records                                                  */
/* ------------------------------------------------------------------ */

export interface ConsentRecord {
  status: ConsentStatus;
  recordedAt: string | null;
  source: string | null;
  scope: string | null;
  languageId: LanguageId | null;
  queuedAttempts: number;
}

export interface PinRecord {
  state: PinLifecycle;
  issuedAt: string | null;
  lastResetAt: string | null;
  device: string | null;
  verifierNote: string;
  rateLimitNote: string;
}

export interface Participant {
  code: string;
  groupId: string;
  community: string;
  audience: Audience;
  pathway: Pathway;
  languageId: LanguageId;
  status: ParticipantStatus;
  registeredAt: string;
  /** Day of December 2026 of the last synced activity; null = none recorded. */
  lastActivityDay: number | null;
  lastLoginDay: number | null;
  modulesComplete: number;
  minutesTotal: number;
  phoneMasked: string | null;
  consent: ConsentRecord;
  pin: PinRecord;
}

const PIN_VERIFIER_NOTE = "Argon2id hash + per-device verifier — plaintext never stored, displayed or exported";
const PIN_RATE_LIMIT_NOTE = "5 attempts / 15 min per device · lockout escalates to programme admin and is audit-logged";

const consentGranted = (
  day: string,
  source: string,
  languageId: LanguageId,
  queued = 1,
): ConsentRecord => ({
  status: "granted",
  recordedAt: day,
  source,
  scope: "Approved IVR follow-up",
  languageId,
  queuedAttempts: queued,
});

const consentWithdrawn = (day: string): ConsentRecord => ({
  status: "withdrawn",
  recordedAt: day,
  source: "Programme officer (admin)",
  scope: "Approved IVR follow-up — withdrawn",
  languageId: null,
  queuedAttempts: 0,
});

const consentNone = (): ConsentRecord => ({
  status: "none",
  recordedAt: null,
  source: null,
  scope: null,
  languageId: null,
  queuedAttempts: 0,
});

const pinIssued = (
  device: string,
  issuedAt = "14 Dec 2026",
  lastResetAt: string | null = null,
): PinRecord => ({
  state: "issued",
  issuedAt,
  lastResetAt,
  device,
  verifierNote: PIN_VERIFIER_NOTE,
  rateLimitNote: PIN_RATE_LIMIT_NOTE,
});

const pinGroupManaged = (): PinRecord => ({
  state: "never-issued",
  issuedAt: null,
  lastResetAt: null,
  device: null,
  verifierNote: PIN_VERIFIER_NOTE,
  rateLimitNote: PIN_RATE_LIMIT_NOTE,
});

const pinRevoked = (issuedAt: string | null, device: string | null): PinRecord => ({
  state: "revoked",
  issuedAt,
  lastResetAt: null,
  device,
  verifierNote: PIN_VERIFIER_NOTE,
  rateLimitNote: PIN_RATE_LIMIT_NOTE,
});

const P = (
  code: string,
  groupId: string,
  languageId: LanguageId,
  status: ParticipantStatus,
  lastActivityDay: number | null,
  modulesComplete: number,
  minutesTotal: number,
  lastLoginDay: number | null,
  consent: ConsentRecord,
  pin: PinRecord,
): Participant => {
  const g = groupById(groupId);
  if (!g) throw new Error(`Unknown demo group: ${groupId}`);
  return {
    code,
    groupId: g.id,
    community: g.community,
    audience: g.audience,
    pathway: g.pathway,
    languageId,
    status,
    registeredAt: "12 Dec 2026",
    lastActivityDay,
    lastLoginDay,
    modulesComplete,
    minutesTotal,
    phoneMasked: consent.status === "none" ? null : MASKED_PHONE,
    consent,
    pin,
  };
};

/**
 * Household cohort roster (the 200-participant denominator the dashboard
 * reach KPI uses). Hand-authored sample rows keep the walkthrough stories
 * (consent, PIN lifecycle, revocations); the deterministic bulk below fills
 * each cohort to its registry roster size so the register's total and the
 * 144-reached count are real fixture facts, not labels.
 */
const HAND_PARTICIPANTS: Participant[] = [
  /* GRP-SMBC-PBW-03 · Maralal Central · PBW household pathway */
  P("GRP-SMBC-PBW-03-P01", "GRP-SMBC-PBW-03", "samburu", "active", 26, 2, 34, 26, consentGranted("22 Dec 2026", "Facilitator (FAC-001)", "samburu", 1), pinIssued("TAB-SMB-H-004", "14 Dec 2026", "22 Dec 2026")),
  P("GRP-SMBC-PBW-03-P02", "GRP-SMBC-PBW-03", "samburu", "active", 25, 1, 18, 25, consentGranted("21 Dec 2026", "Facilitator (FAC-001)", "samburu"), pinIssued("TAB-SMB-H-001")),
  P("GRP-SMBC-PBW-03-P03", "GRP-SMBC-PBW-03", "sw", "active", 24, 1, 21, 24, consentNone(), pinIssued("TAB-SMB-H-002")),
  P("GRP-SMBC-PBW-03-P04", "GRP-SMBC-PBW-03", "samburu", "active", 22, 1, 16, 22, consentWithdrawn("18 Dec 2026"), pinIssued("TAB-SMB-H-003")),
  P("GRP-SMBC-PBW-03-P05", "GRP-SMBC-PBW-03", "samburu", "active", null, 0, 0, null, consentNone(), pinGroupManaged()),
  P("GRP-SMBC-PBW-03-P06", "GRP-SMBC-PBW-03", "samburu", "inactive", 12, 1, 15, 12, consentNone(), pinRevoked("14 Dec 2026", "TAB-SMB-H-002")),
  P("GRP-SMBC-PBW-03-P07", "GRP-SMBC-PBW-03", "turkana", "active", 21, 2, 30, 21, consentGranted("20 Dec 2026", "Facilitator (FAC-001)", "turkana"), pinIssued("TAB-SMB-H-001")),
  P("GRP-SMBC-PBW-03-P08", "GRP-SMBC-PBW-03", "samburu", "active", null, 0, 0, null, consentNone(), pinGroupManaged()),
  /* GRP-SGTM-PBW-01 · Suguta Marmar · PBW household pathway */
  P("GRP-SGTM-PBW-01-P01", "GRP-SGTM-PBW-01", "samburu", "active", 23, 2, 29, 23, consentGranted("22 Dec 2026", "Facilitator (FAC-009)", "samburu"), pinIssued("TAB-SMB-H-005")),
  P("GRP-SGTM-PBW-01-P02", "GRP-SGTM-PBW-01", "sw", "active", 20, 1, 17, 20, consentNone(), pinIssued("TAB-SMB-H-006")),
  P("GRP-SGTM-PBW-01-P03", "GRP-SGTM-PBW-01", "samburu", "active", null, 0, 0, null, consentNone(), pinGroupManaged()),
  P("GRP-SGTM-PBW-01-P04", "GRP-SGTM-PBW-01", "samburu", "inactive", 8, 1, 14, 8, consentNone(), pinRevoked("12 Dec 2026", null)),
  /* GRP-ANGN-PBW-02 · Angata Nanyukie · PBW household pathway */
  P("GRP-ANGN-PBW-02-P01", "GRP-ANGN-PBW-02", "samburu", "active", 19, 1, 22, 19, consentGranted("17 Dec 2026", "Facilitator (FAC-006)", "samburu"), pinIssued("TAB-SMB-H-008")),
  P("GRP-ANGN-PBW-02-P02", "GRP-ANGN-PBW-02", "samburu", "active", null, 0, 0, null, consentNone(), pinGroupManaged()),
  /* GRP-ARCP-PBW-01 · Archer's Post · PBW household pathway (tablets pending delivery) */
  P("GRP-ARCP-PBW-01-P01", "GRP-ARCP-PBW-01", "samburu", "active", 16, 1, 12, 16, consentGranted("15 Dec 2026", "Facilitator (FAC-008)", "samburu"), pinGroupManaged()),
  P("GRP-ARCP-PBW-01-P02", "GRP-ARCP-PBW-01", "sw", "active", null, 0, 0, null, consentNone(), pinGroupManaged()),
];

interface CohortPlan {
  group: string;
  /** Registry roster size for the cohort. */
  roster: number;
  /** Participants with synced activity in the period (dashboard "started"). */
  reached: number;
  /** First participant number generated by the bulk filler. */
  firstGenerated: number;
  /** Household rotation tablets serving the cohort (registry devices). */
  tablets: string[];
  languages: LanguageId[];
  facilitator: string;
}

/** Cohort plans mirror the registry roster sizes and the dashboard reach facts. */
const COHORT_PLANS: CohortPlan[] = [
  {
    group: "GRP-SMBC-PBW-03", roster: 80, reached: 66, firstGenerated: 9,
    tablets: ["TAB-SMB-H-001", "TAB-SMB-H-002", "TAB-SMB-H-003", "TAB-SMB-H-004"],
    languages: ["samburu", "samburu", "sw", "samburu", "turkana", "sw", "samburu", "samburu"],
    facilitator: "FAC-001",
  },
  {
    group: "GRP-SGTM-PBW-01", roster: 50, reached: 42, firstGenerated: 5,
    tablets: ["TAB-SMB-H-005", "TAB-SMB-H-006", "TAB-SMB-H-007"],
    languages: ["samburu", "sw", "samburu", "samburu", "sw"],
    facilitator: "FAC-009",
  },
  {
    group: "GRP-ANGN-PBW-02", roster: 40, reached: 32, firstGenerated: 3,
    tablets: ["TAB-SMB-H-008", "TAB-SMB-H-009", "TAB-SMB-H-010"],
    languages: ["samburu", "samburu", "sw", "turkana"],
    facilitator: "FAC-006",
  },
  {
    // Archer's Post: household tablets pending delivery — cohort temporarily
    // shares the facilitator tablet, so only a handful have activity.
    group: "GRP-ARCP-PBW-01", roster: 30, reached: 4, firstGenerated: 3,
    tablets: [],
    languages: ["samburu", "sw", "samburu"],
    facilitator: "FAC-008",
  },
];

/** Deterministic bulk filler — same output every render, exact reach counts. */
function generateCohort(plan: CohortPlan): Participant[] {
  const group = groupById(plan.group);
  if (!group) throw new Error(`Unknown demo group: ${plan.group}`);
  const prefix = `${plan.group}-P`;
  const handReached = HAND_PARTICIPANTS.filter(
    (p) => p.groupId === plan.group && p.lastActivityDay !== null,
  ).length;
  const genReached = Math.max(0, plan.reached - handReached);
  const rows: Participant[] = [];
  let reachedSoFar = 0;
  for (let n = plan.firstGenerated; n <= plan.roster; n++) {
    const code = `${prefix}${String(n).padStart(2, "0")}`;
    const languageId = plan.languages[n % plan.languages.length];
    const status: ParticipantStatus = n % 17 === 0 ? "inactive" : "active";
    const reached = reachedSoFar < genReached;
    if (reached) reachedSoFar += 1;
    const day = reached ? 3 + ((n * 7) % 26) : null;
    const modules = reached ? 1 + (n % 3) : 0;
    const minutes = reached ? 12 + ((n * 13) % 40) : 0;
    const consent =
      n % 5 === 0
        ? consentNone()
        : n % 11 === 0
          ? consentWithdrawn(`${10 + (n % 14)} Dec 2026`)
          : consentGranted(
              `${14 + (n % 12)} Dec 2026`,
              `Facilitator (${plan.facilitator})`,
              languageId,
            );
    const pin =
      plan.tablets.length === 0
        ? pinGroupManaged()
        : n % 9 === 0
          ? pinRevoked("14 Dec 2026", plan.tablets[n % plan.tablets.length])
          : pinIssued(plan.tablets[n % plan.tablets.length]);
    rows.push(
      P(code, plan.group, languageId, status, day, modules, minutes, day, consent, pin),
    );
  }
  return rows;
}

export const PARTICIPANTS: readonly Participant[] = [
  ...HAND_PARTICIPANTS,
  ...COHORT_PLANS.flatMap(generateCohort),
];

/** True roster size of the PBW household cohort (the dashboard denominator). */
export const ROSTER_TOTAL = PARTICIPANTS.length;
/** Participants with synced activity this period (dashboard "reached"). */
export const ROSTER_REACHED = PARTICIPANTS.filter((p) => p.lastActivityDay !== null).length;

export function getParticipants(): Participant[] {
  return [...PARTICIPANTS].sort((a, b) => a.code.localeCompare(b.code));
}

export interface RegisterSummary {
  total: number;
  active: number;
  /** Participants with synced activity this period (real count, never a label). */
  reached: number;
  consentGranted: number;
  consentWithdrawn: number;
  phonesLinked: number;
}

export function getRegisterSummary(
  participants: readonly Participant[],
): RegisterSummary {
  return {
    total: participants.length,
    active: participants.filter((p) => p.status === "active").length,
    reached: participants.filter((p) => p.lastActivityDay !== null).length,
    consentGranted: participants.filter((p) => p.consent.status === "granted").length,
    consentWithdrawn: participants.filter((p) => p.consent.status === "withdrawn").length,
    phonesLinked: participants.filter((p) => p.phoneMasked !== null).length,
  };
}

/* ------------------------------------------------------------------ */
/* Profile detail: learning history, attendance, audit                  */
/* ------------------------------------------------------------------ */

export interface ModuleProgress {
  moduleId: string;
  version: string;
  languageId: LanguageId;
  status: "done" | "active" | "future";
  /** Client event time (EAT). */
  lastActivity: string | null;
  /** Server receipt time of the last synced event. */
  receivedAt: string | null;
  minutes: number | null;
  firstScore: { num: number; den: number } | null;
  retries: number | null;
}

export interface AttendanceRecord {
  sessionId: string;
  date: string;
  receivedAt: string | null;
  mark: "present" | "absent" | "not-recorded";
  groupAttendance: { num: number; den: number } | null;
  facilitator: string;
}

export interface AuditEntry {
  timestamp: string;
  actor: string;
  action: string;
  details: string;
}

export interface ParticipantProfile {
  participant: Participant;
  modules: ModuleProgress[];
  attendance: AttendanceRecord[];
  audit: AuditEntry[];
}

export const FEATURED_CODE = "GRP-SMBC-PBW-03-P01";

const pad = (n: number): string => String(n).padStart(2, "0");

/** Deterministic string hash — keeps generated demo data stable across renders. */
const seed = (code: string): number => {
  let h = 7;
  for (let i = 0; i < code.length; i++) h = (h * 31 + code.charCodeAt(i)) % 100003;
  return h;
};

const moduleIdsFor = (audience: Audience): string[] => {
  if (audience === "PBW")
    return Array.from({ length: 12 }, (_, i) => `PBW${pad(i + 1)}`);
  if (audience === "MIL")
    return Array.from({ length: 6 }, (_, i) => `MIL${pad(i + 1)}`);
  return Array.from({ length: 6 }, (_, i) => `HUSB${pad(i + 1)}`);
};

const futureModule = (moduleId: string, languageId: LanguageId): ModuleProgress => ({
  moduleId,
  version: "v1.0.0",
  languageId,
  status: "future",
  lastActivity: null,
  receivedAt: null,
  minutes: null,
  firstScore: null,
  retries: null,
});

function generateModules(p: Participant): ModuleProgress[] {
  const ids = moduleIdsFor(p.audience);
  const s = seed(p.code);
  const minutesPer =
    p.modulesComplete > 0
      ? Math.max(6, Math.round(p.minutesTotal / p.modulesComplete))
      : 0;
  const out: ModuleProgress[] = [];
  ids.forEach((id, i) => {
    if (i < p.modulesComplete && p.lastActivityDay !== null) {
      const day = Math.max(2, p.lastActivityDay - i * 2);
      const hh = 8 + ((s >> (i + 1)) % 10);
      const mm = (s >> (i + 3)) % 60;
      const receivedHh = Math.min(23, hh + 2 + ((s >> i) % 2));
      out.push({
        moduleId: id,
        version: "v1.0.0",
        languageId: p.languageId,
        status: "done",
        lastActivity: `${day} Dec ${pad(hh)}:${pad(mm)}`,
        receivedAt: `${day} Dec ${pad(receivedHh)}:${pad(mm)}`,
        minutes: Math.max(8, minutesPer + (((s >> (i + 2)) % 5) - 2)),
        firstScore: { num: 1 + ((s >> (i + 4)) % 3), den: 3 },
        retries: (s >> (i + 5)) % 3,
      });
    } else if (
      i === p.modulesComplete &&
      p.lastActivityDay !== null &&
      p.modulesComplete < ids.length
    ) {
      const day = p.lastActivityDay;
      const hh = 9 + ((s >> 2) % 9);
      const mm = (s >> 6) % 60;
      out.push({
        moduleId: id,
        version: "v1.0.0",
        languageId: p.languageId,
        status: "active",
        lastActivity: `${day} Dec ${pad(hh)}:${pad(mm)}`,
        receivedAt: `${day} Dec ${pad(Math.min(23, hh + 2))}:${pad(mm)}`,
        minutes: Math.max(4, Math.round(minutesPer / 2)),
        firstScore: null,
        retries: null,
      });
    } else {
      out.push(futureModule(id, p.languageId));
    }
  });
  return out;
}

const ATTENDANCE_SESSIONS = [
  { day: 24, receivedAt: null },
  { day: 22, receivedAt: "22 Dec 18:05" },
  { day: 18, receivedAt: "18 Dec 17:55" },
  { day: 15, receivedAt: "15 Dec 19:10" },
] as const;

function generateAttendance(p: Participant): AttendanceRecord[] {
  const s = seed(p.code);
  const facilitator =
    FACILITATOR_BY_COMMUNITY[p.community] ?? "Facilitator FAC-001";
  return ATTENDANCE_SESSIONS.map((session, i) => ({
    sessionId: `SES-SMBC-12${session.day}`,
    date: `${session.day} Dec 2026`,
    receivedAt: session.receivedAt,
    mark:
      session.receivedAt === null
        ? "not-recorded"
        : (s >> (i * 3)) % 6 === 0
          ? "absent"
          : "present",
    groupAttendance:
      session.receivedAt === null
        ? null
        : { num: 15 + ((s >> (i + 1)) % 5), den: 20 },
    facilitator,
  }));
}

function generateAudit(p: Participant): AuditEntry[] {
  const entries: AuditEntry[] = [];
  const push = (
    day: number,
    time: string,
    actor: string,
    action: string,
    details: string,
  ) => entries.push({ timestamp: `${day} Dec 2026 ${time} EAT`, actor, action, details });

  if (p.phoneMasked)
    push(24, "10:12", "Programme officer (admin)", "Restricted view — phone unmasked", "Access logged; no changes made.");
  if (p.consent.status === "granted" && p.consent.recordedAt)
    push(22, "15:03", p.consent.source ?? "Facilitator (tablet)", "IVR consent recorded", `Scope: approved IVR follow-up · language: ${languageLabel(p.consent.languageId ?? p.languageId)} · source: facilitator interview.`);
  if (p.consent.status === "withdrawn" && p.consent.recordedAt)
    push(18, "11:40", "Programme officer (admin)", "IVR consent withdrawn", "Learning continues; queued IVR attempts cancelled. Phone link retained (masked).");
  if (p.pin.state === "revoked")
    push(20, "16:45", "Super admin", "Credential revoked", "Household device login disabled until re-issued; learning continues on facilitator tablets.");
  if (p.pin.state === "issued" && p.pin.issuedAt)
    push(14, "09:20", "Super admin", "PIN issued at provisioning", `Household tablet ${p.pin.device} assigned · numeric login PIN separate from participant identity.`);
  push(12, "08:55", "Super admin", "Participant registered", `Approved roster import · stable code ${p.code} assigned at import.`);

  return entries.sort(
    (a, b) => parseInt(b.timestamp, 10) - parseInt(a.timestamp, 10),
  );
}

/* Hand-authored profile for the walkthrough's featured participant. */
const FEATURED_MODULES: ModuleProgress[] = [
  { moduleId: "PBW01", version: "v1.0.0", languageId: "samburu", status: "done", lastActivity: "25 Dec 14:32", receivedAt: "25 Dec 16:05", minutes: 18, firstScore: { num: 2, den: 3 }, retries: 1 },
  { moduleId: "PBW02", version: "v1.0.0", languageId: "samburu", status: "done", lastActivity: "26 Dec 09:14", receivedAt: "26 Dec 11:02", minutes: 16, firstScore: { num: 1, den: 2 }, retries: 2 },
  { moduleId: "PBW03", version: "v1.0.0", languageId: "samburu", status: "active", lastActivity: "27 Dec 17:40", receivedAt: "27 Dec 18:12", minutes: 6, firstScore: null, retries: null },
  ...Array.from({ length: 9 }, (_, i) => futureModule(`PBW${pad(i + 4)}`, "samburu")),
];

/* Rotation check-ins for GRP-SMBC-PBW-03 (self-guided cohort — attendance rows
 * reference facilitators.ts session records SES-106/108/109 exactly). The
 * 19 Dec check-in was taken on paper and has not been entered at the hub yet:
 * the server shows it as not-recorded (pending, never zero). */
const FEATURED_ATTENDANCE: AttendanceRecord[] = [
  { sessionId: "—", date: "19 Dec 2026", receivedAt: null, mark: "not-recorded", groupAttendance: null, facilitator: "Facilitator FAC-001" },
  { sessionId: "SES-109", date: "15 Dec 2026", receivedAt: "16 Dec 09:12", mark: "present", groupAttendance: { num: 18, den: 20 }, facilitator: "Facilitator FAC-001" },
  { sessionId: "SES-108", date: "21 Nov 2026", receivedAt: "22 Nov 09:12", mark: "present", groupAttendance: { num: 17, den: 20 }, facilitator: "Facilitator FAC-001" },
  { sessionId: "SES-106", date: "24 Oct 2026", receivedAt: "25 Oct 09:12", mark: "absent", groupAttendance: { num: 16, den: 20 }, facilitator: "Facilitator FAC-001" },
];

const FEATURED_AUDIT: AuditEntry[] = [
  { timestamp: "24 Dec 2026 10:12 EAT", actor: "Programme officer (admin)", action: "Restricted view — phone unmasked", details: "Access logged; no changes made." },
  { timestamp: "22 Dec 2026 15:03 EAT", actor: "Facilitator FAC-001 (tablet)", action: "IVR consent recorded", details: "Scope: approved IVR follow-up · language: Samburu · source: facilitator interview." },
  { timestamp: "22 Dec 2026 15:04 EAT", actor: "Super admin", action: "PIN reset", details: "Verifier rotated · updated roster queued for next device sync." },
  { timestamp: "18 Dec 2026 11:40 EAT", actor: "Super admin", action: "Roster import — profile updated", details: "IMP-2026-12-18 · 2 field changes (preferred language, status)." },
  { timestamp: "14 Dec 2026 09:20 EAT", actor: "Super admin", action: "PIN issued at provisioning", details: "Household tablet TAB-SMB-H-004 assigned · numeric login PIN separate from participant identity." },
  { timestamp: "12 Dec 2026 08:55 EAT", actor: "Super admin", action: "Participant registered", details: "Approved roster import IMP-2026-12-04 · stable code assigned at import." },
];

export function getParticipantProfile(code: string): ParticipantProfile | null {
  const p = PARTICIPANTS.find((x) => x.code === code);
  if (!p) return null;
  if (p.code === FEATURED_CODE) {
    return {
      participant: p,
      modules: FEATURED_MODULES,
      attendance: FEATURED_ATTENDANCE,
      audit: FEATURED_AUDIT,
    };
  }
  return {
    participant: p,
    modules: generateModules(p),
    attendance: generateAttendance(p),
    audit: generateAudit(p),
  };
}

/* ------------------------------------------------------------------ */
/* Roster import — CSV template, parsing, validation, transactional     */
/* commit with a hard upsert-by-code guard (zero duplicates)            */
/* ------------------------------------------------------------------ */

export interface RosterRow {
  /** 1-based line number in the file, header line = 1. */
  row: number;
  participantCode: string;
  community: string;
  groupId: string;
  audience: string;
  languageId: string;
  status: string;
  ivrPhone?: string;
  internalReference?: string;
  /** Prohibited column — presence is a row-level error. */
  pin?: string;
}

export interface RowValidation {
  row: RosterRow;
  result: "valid" | "flag" | "error";
  category: string;
  detail: string;
  suggestion: string | null;
}

const REQUIRED_COLUMNS = [
  "participant_code",
  "community",
  "group",
  "audience",
  "language",
  "status",
] as const;

/**
 * Validate a roster against configuration. Row-level errors are returned with
 * a suggested fix; duplicate phones are flagged, never auto-rejected (shared
 * household numbers are permitted).
 */
export function validateRoster(
  rows: readonly RosterRow[],
  registeredCodes: ReadonlySet<string>,
): RowValidation[] {
  const seenCodes = new Map<string, number>();
  const seenPhones = new Map<string, number>();
  const out: RowValidation[] = [];

  for (const r of rows) {
    const missing = REQUIRED_COLUMNS.filter((col) => {
      switch (col) {
        case "participant_code":
          return r.participantCode.trim() === "";
        case "community":
          return r.community.trim() === "";
        case "group":
          return r.groupId.trim() === "";
        case "audience":
          return r.audience.trim() === "";
        case "language":
          return r.languageId.trim() === "";
        case "status":
          return r.status.trim() === "";
      }
    });
    if (missing.length > 0) {
      out.push({
        row: r,
        result: "error",
        category: "Required field missing",
        detail: `Missing: ${missing.join(", ")}`,
        suggestion: "Fill every required column — see the downloadable template.",
      });
      continue;
    }
    if (r.pin && r.pin.trim() !== "") {
      out.push({
        row: r,
        result: "error",
        category: "PIN in import file",
        detail: "PINs are never imported — credentials are provisioned separately after the roster commit.",
        suggestion: "Delete the pin column and re-upload.",
      });
      continue;
    }
    if (!AUDIENCES.includes(r.audience.trim().toUpperCase() as Audience)) {
      out.push({
        row: r,
        result: "error",
        category: "Invalid audience",
        detail: `Unknown audience "${r.audience.trim()}".`,
        suggestion: "Use MIL, HUSBAND or PBW.",
      });
      continue;
    }
    const languageIds = LANGUAGE_OPTIONS.map((l) => l.id as string);
    if (!languageIds.includes(r.languageId.trim().toLowerCase())) {
      out.push({
        row: r,
        result: "error",
        category: "Invalid language",
        detail: `Unknown language "${r.languageId.trim()}".`,
        suggestion: "Use en, sw, samburu, turkana or maasai.",
      });
      continue;
    }
    if (!["active", "inactive"].includes(r.status.trim().toLowerCase())) {
      out.push({
        row: r,
        result: "error",
        category: "Invalid status",
        detail: `Unknown status "${r.status.trim()}".`,
        suggestion: "Use active or inactive.",
      });
      continue;
    }
    if (!COMMUNITIES.includes(r.community.trim())) {
      out.push({
        row: r,
        result: "error",
        category: "Unknown community",
        detail: `Community "${r.community.trim()}" is not in configuration.`,
        suggestion: `Use a configured community: ${COMMUNITIES.join(", ")}.`,
      });
      continue;
    }
    const group = groupById(r.groupId.trim());
    if (!group) {
      const sameCommunity = GROUPS.find(
        (g) => g.community === r.community.trim(),
      );
      out.push({
        row: r,
        result: "error",
        category: "Group not found",
        detail: `Group "${r.groupId.trim()}" is not in configuration.`,
        suggestion: sameCommunity
          ? `Did you mean ${sameCommunity.id}?`
          : "Use a configured group ID (see participant register).",
      });
      continue;
    }
    const code = r.participantCode.trim();
    const firstCodeRow = seenCodes.get(code);
    if (firstCodeRow !== undefined) {
      out.push({
        row: r,
        result: "error",
        category: "Duplicate in import",
        detail: `Participant code already appeared at row ${firstCodeRow}.`,
        suggestion: `Remove row ${r.row} or correct the code.`,
      });
      continue;
    }
    seenCodes.set(code, r.row);

    const phone = (r.ivrPhone ?? "").trim();
    if (phone !== "") {
      const firstPhoneRow = seenPhones.get(phone);
      if (firstPhoneRow !== undefined) {
        out.push({
          row: r,
          result: "flag",
          category: "Duplicate phone — flagged, not rejected",
          detail: `Phone also used at row ${firstPhoneRow}. Shared household numbers are allowed; verify with the participant.`,
          suggestion: "Confirm shared household use with the facilitator.",
        });
        continue;
      }
      seenPhones.set(phone, r.row);
    }

    if (registeredCodes.has(code)) {
      out.push({
        row: r,
        result: "valid",
        category: "Existing ID — update candidate",
        detail: "Record will be updated in place (upsert by participant code; no duplicate created).",
        suggestion: null,
      });
    } else {
      out.push({
        row: r,
        result: "valid",
        category: "New participant",
        detail: `Stable code ${code} will be assigned at commit.`,
        suggestion: null,
      });
    }
  }
  return out;
}

export interface RejectedRow {
  row: number;
  code: string;
  reason: string;
}

export interface ImportOutcome {
  importId: string;
  committedAt: string;
  totalRows: number;
  committed: number;
  newCount: number;
  updateCount: number;
  flaggedCount: number;
  rejected: RejectedRow[];
  /** Hard guard: upsert-by-code can never produce duplicates. */
  duplicatesCreated: 0;
  committedCodes: string[];
}

/**
 * Transactional commit of a validated roster: every non-error row commits as
 * one unit, error rows are rejected with reasons. Codes are upsert keys, so
 * re-importing the same file updates in place and creates zero duplicates.
 */
export function applyImport(
  validations: readonly RowValidation[],
  registeredCodes: ReadonlySet<string>,
): ImportOutcome {
  const committedCodes: string[] = [];
  const rejected: RejectedRow[] = [];
  let newCount = 0;
  let updateCount = 0;
  let flaggedCount = 0;

  for (const v of validations) {
    if (v.result === "error") {
      rejected.push({
        row: v.row.row,
        code: v.row.participantCode,
        reason: `${v.category} — ${v.detail}`,
      });
      continue;
    }
    const code = v.row.participantCode.trim();
    if (registeredCodes.has(code)) updateCount += 1;
    else newCount += 1;
    if (v.result === "flag") flaggedCount += 1;
    committedCodes.push(code);
  }

  return {
    importId: "IMP-2026-12-28",
    committedAt: AS_OF,
    totalRows: validations.length,
    committed: committedCodes.length,
    newCount,
    updateCount,
    flaggedCount,
    rejected,
    duplicatesCreated: 0,
    committedCodes,
  };
}

export interface ImportHistoryEntry {
  id: string;
  date: string;
  file: string;
  totalRows: number;
  newCount: number;
  updateCount: number;
  rejectedCount: number;
  rejectionReasons: string[];
  committedBy: string;
  duplicatesCreated: 0;
  status: "Committed" | "Dry run only";
  note?: string;
}

export function buildHistoryEntry(
  outcome: ImportOutcome,
  file: string,
  committedBy = "Super admin",
): ImportHistoryEntry {
  return {
    id: outcome.importId,
    date: "28 Dec 2026",
    file,
    totalRows: outcome.totalRows,
    newCount: outcome.newCount,
    updateCount: outcome.updateCount,
    rejectedCount: outcome.rejected.length,
    rejectionReasons: outcome.rejected.map(
      (r) => `Row ${r.row} (${r.code}) — ${r.reason}`,
    ),
    committedBy,
    duplicatesCreated: 0,
    status: "Committed",
    note:
      outcome.rejected.length > 0
        ? "Permitted partial import — valid rows only, confirmed explicitly."
        : "Full import — all rows passed validation.",
  };
}

export const IMPORT_HISTORY: readonly ImportHistoryEntry[] = [
  {
    id: "IMP-2026-12-18",
    date: "18 Dec 2026",
    file: "samburu_pbw_roster_v3.csv",
    totalRows: 64,
    newCount: 42,
    updateCount: 19,
    rejectedCount: 3,
    rejectionReasons: [
      // Historical rejection record — the group code was never in configuration
      // (invalid-by-design reference, coherence: allow-invalid-id).
      "Row 9 (GRP-SMBC-PBW-09-P01) — Group not found — GRP-SMBC-PBW-09 is not in configuration.",
      "Row 31 (GRP-SMBC-PBW-03-P14) — Invalid language — Unknown language \"kisw\".",
      "Row 58 (GRP-SMBC-PBW-01-P07) — Required field missing — status.",
    ],
    committedBy: "Super admin",
    duplicatesCreated: 0,
    status: "Committed",
    note: "Permitted partial import — valid rows only, confirmed explicitly.",
  },
  {
    id: "IMP-2026-12-11",
    date: "11 Dec 2026",
    file: "husband_cohort_refresh.xlsx",
    totalRows: 28,
    newCount: 12,
    updateCount: 16,
    rejectedCount: 0,
    rejectionReasons: [],
    committedBy: "Programme officer",
    duplicatesCreated: 0,
    status: "Committed",
    note: "Full import — all rows passed validation.",
  },
  {
    id: "IMP-2026-12-04",
    date: "4 Dec 2026",
    file: "maralal_mil_updates.csv",
    totalRows: 41,
    newCount: 0,
    updateCount: 39,
    rejectedCount: 2,
    rejectionReasons: [
      "Row 14 (GRP-SMBC-MIL-01-P03) — Duplicate in import — first occurrence at row 6.",
      "Row 27 (GRP-SMBC-MIL-01-P11) — PIN in import file — delete the pin column.",
    ],
    committedBy: "Super admin",
    duplicatesCreated: 0,
    status: "Committed",
    note: "Re-import of the IMP-2026-12-03 roster — zero duplicates created (upsert by participant code).",
  },
  {
    id: "IMP-2026-12-02",
    date: "2 Dec 2026",
    file: "baragoi_mil_full.csv",
    totalRows: 55,
    newCount: 55,
    updateCount: 0,
    rejectedCount: 0,
    rejectionReasons: [],
    committedBy: "Programme officer",
    duplicatesCreated: 0,
    status: "Dry run only",
    note: "Dry run validated; nothing committed — file superseded by IMP-2026-12-04.",
  },
];

export function getImportHistory(): ImportHistoryEntry[] {
  return [...IMPORT_HISTORY];
}

/* ------------------------------------------------------------------ */
/* CSV helpers (client-downloadable; quote-aware minimal parser)        */
/* ------------------------------------------------------------------ */

export const TEMPLATE_COLUMNS = [
  "participant_code",
  "community",
  "group",
  "audience",
  "language",
  "status",
  "ivr_phone",
  "internal_reference",
] as const;

const csvEscape = (value: string): string =>
  /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

export function buildTemplateCsv(): string {
  const header = TEMPLATE_COLUMNS.join(",");
  const examples = [
    ["GRP-SMBC-PBW-03-P13", "Maralal Central", "GRP-SMBC-PBW-03", "PBW", "samburu", "active", "", "SND-REF-0113"],
    ["GRP-SMBC-MIL-01-P10", "Maralal Central", "GRP-SMBC-MIL-01", "MIL", "sw", "active", "", "SND-REF-0210"],
  ];
  return [header, ...examples.map((r) => r.map(csvEscape).join(","))].join("\n");
}

/** Errors + flagged rows with suggested fixes, for download. */
export function buildCorrectionsCsv(
  validations: readonly RowValidation[],
): string {
  const header = [
    "row",
    "participant_code",
    "community",
    "group",
    "audience",
    "language",
    "status",
    "result",
    "issue",
    "suggested_fix",
  ].join(",");
  const lines = validations
    .filter((v) => v.result !== "valid")
    .map((v) =>
      [
        String(v.row.row),
        v.row.participantCode,
        v.row.community,
        v.row.groupId,
        v.row.audience,
        v.row.languageId,
        v.row.status,
        v.category,
        v.detail,
        v.suggestion ?? "",
      ]
        .map(csvEscape)
        .join(","),
    );
  return [header, ...lines].join("\n");
}

/** De-identified register export — codes and dimensions only. */
export function buildRegisterCsv(
  participants: readonly Participant[],
): string {
  const header = "participant_code,community,group,audience,language,status,last_activity,ivr_consent";
  const lines = participants.map((p) =>
    [
      p.code,
      p.community,
      p.groupId,
      p.audience,
      p.languageId,
      p.status,
      p.lastActivityDay === null ? "" : `${p.lastActivityDay} Dec`,
      p.consent.status,
    ]
      .map(csvEscape)
      .join(","),
  );
  return [header, ...lines].join("\n");
}

const COLUMN_ALIASES: Record<string, keyof RosterRow> = {
  participant_code: "participantCode",
  participant_id: "participantCode",
  code: "participantCode",
  community: "community",
  community_id: "community",
  group: "groupId",
  group_id: "groupId",
  audience: "audience",
  language: "languageId",
  preferred_language: "languageId",
  language_id: "languageId",
  status: "status",
  active_status: "status",
  ivr_phone: "ivrPhone",
  phone: "ivrPhone",
  internal_reference: "internalReference",
  reference: "internalReference",
  pin: "pin",
  device_pin: "pin",
  login_pin: "pin",
};

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else inQuotes = false;
      } else current += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") {
      fields.push(current);
      current = "";
    } else current += ch;
  }
  fields.push(current);
  return fields;
}

/**
 * Parse an uploaded CSV roster. Row numbers count the header as row 1, so the
 * first data row is row 2 — matching the validation table in the walkthrough.
 * Returns no rows when the template columns are absent.
 */
export function parseRosterCsv(text: string): RosterRow[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lines.length < 2) return [];
  const headerCells = parseCsvLine(lines[0]).map((h) =>
    h.trim().toLowerCase().replace(/[\s-]+/g, "_"),
  );
  const columnMap = new Map<keyof RosterRow, number>();
  headerCells.forEach((header, index) => {
    const target = COLUMN_ALIASES[header];
    if (target && !columnMap.has(target)) columnMap.set(target, index);
  });
  if (!columnMap.has("participantCode")) return [];

  const rows: RosterRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i]);
    const at = (key: keyof RosterRow): string =>
      (cells[columnMap.get(key) ?? -1] ?? "").trim();
    rows.push({
      row: i + 1,
      participantCode: at("participantCode"),
      community: at("community"),
      groupId: at("groupId"),
      audience: at("audience"),
      languageId: at("languageId"),
      status: at("status"),
      ivrPhone: at("ivrPhone"),
      internalReference: at("internalReference"),
      pin: at("pin"),
    });
  }
  return rows;
}

/* ------------------------------------------------------------------ */
/* Bundled demo roster (20 rows — the approved sample the walkthrough   */
/* validates) + its CSV representation                                 */
/* ------------------------------------------------------------------ */

const rosterRow = (
  row: number,
  participantCode: string,
  community: string,
  groupId: string,
  audience: string,
  languageId: string,
  status: string,
  ivrPhone = "",
  internalReference = "",
): RosterRow => ({
  row,
  participantCode,
  community,
  groupId,
  audience,
  languageId,
  status,
  ivrPhone,
  internalReference,
});

export const DEMO_ROSTER_FILE = "demo_roster.xlsx";

export const DEMO_ROSTER_ROWS: readonly RosterRow[] = [
  rosterRow(2, "GRP-SMBC-PBW-03-P02", "Maralal Central", "GRP-SMBC-PBW-03", "PBW", "samburu", "active"),
  rosterRow(3, "GRP-SMBC-PBW-03-P09", "Maralal Central", "GRP-SMBC-PBW-03", "PBW", "samburu", "active", "", "SND-REF-0309"),
  rosterRow(4, "GRP-SMBC-PBW-03-P10", "Maralal Central", "GRP-SMBC-PBW-03", "PBW", "samburu", "active", MASKED_PHONE, "SND-REF-0310"),
  rosterRow(5, "GRP-SMBC-PBW-03-P11", "Maralal Central", "GRP-SMBC-PBW-03", "PBW", "samburu", "active", MASKED_PHONE, "SND-REF-0311"),
  rosterRow(6, "GRP-SMBC-MIL-01-P01", "Maralal Central", "GRP-SMBC-MIL-01", "MIL", "samburu", "active"),
  rosterRow(7, "GRP-SMBC-MIL-01-P07", "Maralal Central", "GRP-SMBC-MIL-01", "MIL", "samburu", "active"),
  rosterRow(8, "GRP-SMBC-MIL-01-P08", "Maralal Central", "GRP-SMBC-MIL-01", "MIL", "sw", "active", "", "SND-REF-0108"),
  rosterRow(9, "GRP-SMBC-MIL-01-P08", "Maralal Central", "GRP-SMBC-MIL-01", "MIL", "sw", "active"),
  // Invalid-by-design row: GRP-SMBC-MIL-99 is not a configured group (coherence: allow-invalid-id).
  rosterRow(10, "GRP-SMBC-MIL-99-P04", "Baragoi", "GRP-SMBC-MIL-99", "MIL", "samburu", "active"),
  rosterRow(11, "GRP-SMBC-HUSB-01-P05", "Maralal Central", "GRP-SMBC-HUSB-01", "HUSBAND", "samburu", "active"),
  rosterRow(12, "GRP-SMBC-HUSB-01-P06", "Maralal Central", "GRP-SMBC-HUSB-01", "HUSBAND", "samburu", "active", "", "SND-REF-0206"),
  rosterRow(13, "GRP-ANGN-HUSB-01-P03", "Angata Nanyukie", "GRP-ANGN-HUSB-01", "HUSBAND", "samburu", "inactive"),
  rosterRow(14, "GRP-SGTM-PBW-01-P05", "Suguta Marmar", "GRP-SGTM-PBW-01", "PBW", "samburu", "active"),
  rosterRow(15, "GRP-SGTM-PBW-01-P06", "Suguta Marmar", "GRP-SGTM-PBW-01", "PBW", "turkana", "active"),
  rosterRow(16, "GRP-SGTM-PBW-01-P02", "Suguta Marmar", "GRP-SGTM-PBW-01", "PBW", "sw", "active"),
  rosterRow(17, "GRP-BARG-MIL-01-P05", "Baragoi", "GRP-BARG-MIL-01", "MIL", "samburu", "active", "", "SND-REF-0405"),
  rosterRow(18, "GRP-SMBC-HUSB-01-P07", "Maralal Central", "GRP-SMBC-HUSB-01", "HUSBAND", "sw", "active"),
  rosterRow(19, "GRP-ANGN-PBW-02-P12", "Angata Nanyukie", "GRP-ANGN-PBW-02", "PBW", "samburu", "active"),
  rosterRow(20, "GRP-ANGN-HUSB-01-P04", "Angata Nanyukie", "GRP-ANGN-HUSB-01", "HUSBAND", "samburu", "active"),
  rosterRow(21, "GRP-SMBC-MIL-01-P09", "Maralal Central", "GRP-SMBC-MIL-01", "MIL", "samburu", "active"),
];

/* ------------------------------------------------------------------ */
/* Add-participant staging (single record, pending roster commit)      */
/* ------------------------------------------------------------------ */

export interface ParticipantDraft {
  participantCode: string;
  groupId: string;
  languageId: LanguageId;
  status: ParticipantStatus;
  ivrPhone: boolean;
}

export function createStagedParticipant(draft: ParticipantDraft): Participant {
  const g = groupById(draft.groupId);
  if (!g) throw new Error(`Unknown demo group: ${draft.groupId}`);
  return {
    code: draft.participantCode,
    groupId: g.id,
    community: g.community,
    audience: g.audience,
    pathway: g.pathway,
    languageId: draft.languageId,
    status: draft.status,
    registeredAt: "28 Dec 2026 (staged in this session)",
    lastActivityDay: null,
    lastLoginDay: null,
    modulesComplete: 0,
    minutesTotal: 0,
    phoneMasked: draft.ivrPhone ? MASKED_PHONE : null,
    consent: consentNone(),
    pin: pinGroupManaged(),
  };
}

/* ------------------------------------------------------------------ */
/* Display helpers                                                      */
/* ------------------------------------------------------------------ */

export const activityLabel = (day: number | null): string =>
  day === null ? "—" : `${day} Dec`;

export const activityHint = (day: number | null): string =>
  day === null ? "No activity recorded yet" : `Last synced activity ${day} Dec 2026`;

export function consentBadge(
  status: ConsentStatus,
): { text: string; tone: "mint" | "amber" | "gray" } {
  if (status === "granted") return { text: "Granted", tone: "mint" };
  if (status === "withdrawn") return { text: "Withdrawn", tone: "amber" };
  return { text: "Not requested", tone: "gray" };
}

export function pinBadge(
  state: PinLifecycle,
): { text: string; tone: "mint" | "gray" | "rose" } {
  if (state === "issued") return { text: "Protected", tone: "mint" };
  if (state === "revoked") return { text: "Revoked", tone: "rose" };
  return { text: "Not issued", tone: "gray" };
}

export function consentSummaryLine(consent: ConsentRecord): string {
  if (consent.status === "granted")
    return `IVR consent: recorded (${consent.recordedAt} · ${consent.source})`;
  if (consent.status === "withdrawn")
    return `IVR consent: withdrawn ${consent.recordedAt}`;
  return "IVR consent: not requested";
}
