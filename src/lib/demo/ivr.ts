/**
 * IVR demo fixtures — deterministic synthetic data for the IVR tracking
 * feature (admin brief §11). Mirrors what the FastAPI backend will serve
 * once connected; feature pages render from here in demo mode.
 *
 * Privacy (non-negotiable, brief §04/§11/§14):
 * - ZERO real personal data. Participant phones are displayed only as the
 *   uniform mask "+254 7XX XXX XXX"; linkage is keyed by an opaque hash.
 * - Participants are referenced by pseudonymous codes, never names.
 * - IVR consent is separate from registration and PIN linking.
 *
 * Model notes (brief §09/§11):
 * - Provider IVR attempts are stored separately from tablet learning events.
 * - Eligibility is evaluated only after the qualifying event AND the consent
 *   record have synced. Withdrawals stop future calls.
 * - A missing provider callback ("unknown") is NOT a failure.
 * - Queued (at provider) is distinct from actually dialled.
 */

/* ------------------------------------------------------------------ */
/* Constants                                                          */
/* ------------------------------------------------------------------ */

/** Server data received through (EAT) — data pages show this as-of stamp. */
import { communityName, groupById } from "./registry";

export const DEMO_AS_OF = "2026-12-28T14:30:00+03:00";
/** Provider callback reconciliation cut-off (EAT) — provider signals lag. */
export const PROVIDER_AS_OF = "2026-12-28T09:00:00+03:00";
/** Approved listen threshold: a call counts as completed at ≥ 30 sec. */
export const LISTEN_THRESHOLD_SEC = 30;
/** Approved jingle/message length (sec) — threshold is documented against it. */
export const MESSAGE_DURATION_SEC = 45;
/** Approved retry policy ceiling (brief §11: retry interval/max retries). */
export const MAX_RETRIES_ALLOWED = 2;

export const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  sw: "Kiswahili",
  samburu: "Samburu",
  turkana: "Turkana",
  maasai: "Maasai",
};

export const MASKED_MSISDN = "+254 7XX XXX XXX";

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

export type CampaignStatus = "draft" | "testing" | "approved" | "paused";

/** Audience union mirrors EventDimensions (src/lib/api.ts §09). */
export type IvrAudience = "MIL" | "HUSBAND" | "PBW";

export type ConsentState = "consented" | "withdrawn" | "none";

/** Provider-side attempt status (brief §11 delivery records). */
export type ProviderStatus =
  | "queued" // accepted by provider, not yet dialled
  | "connected" // call answered
  | "no-answer"
  | "busy"
  | "invalid-number"
  | "provider-error"
  | "unknown" // dispatch confirmed, provider callback missing
  | "stopped"; // cancelled before send (e.g. consent withdrawn)

export type KeypressOutcome = "none" | "confirm" | "replay" | "opt-out";

export interface TriggerRule {
  id: string;
  label: string;
  description: string;
}

export interface OptOutPolicy {
  id: string;
  label: string;
}

/** IVR-ready jingle/message audio derivative (brief §06 jingle & IVR). */
export interface AudioAsset {
  id: string;
  moduleId: string;
  languageId: string;
  durationSec: number;
  ivrReady: boolean;
  approved: boolean;
  approvedAt: string | null;
  note?: string;
}

export interface CampaignGates {
  audioTest: {
    done: boolean;
    testedAt: string | null;
    testedBy: string | null;
    result: "passed" | "failed" | null;
  };
  review: { done: boolean; reviewedAt: string | null; reviewedBy: string | null };
  approval: { approved: boolean; approvedAt: string | null; approvedBy: string | null };
  pause: { paused: boolean; pausedAt: string | null; reason: string | null };
}

export interface IvrCampaign {
  id: string;
  name: string;
  audience: IvrAudience;
  moduleId: string;
  moduleVersion: string;
  jingleId: string;
  languageId: string;
  triggerRuleId: string;
  /** Contact window, EAT (Africa/Nairobi, UTC+3, no DST). */
  contactWindowStart: string;
  contactWindowEnd: string;
  activeDays: string[];
  retryMax: number;
  retryIntervalHours: number;
  optOutPolicyId: string;
  status: CampaignStatus;
  groups: { id: string; community: string }[];
  createdAt: string;
  updatedAt: string;
  gates: CampaignGates;
  summary?: string;
}

/** A participant whose qualifying milestone has synced (brief §11 eligibility). */
export interface EligibilityRecord {
  campaignId: string;
  participantCode: string;
  groupId: string;
  community: string;
  languageId: string;
  milestone: string;
  sessionRef: string;
  milestoneSyncedAt: string;
  sourceDevice: string;
  consentState: ConsentState;
  consentedAt: string | null;
  consentSource: string | null;
  withdrawnAt: string | null;
  withdrawalChannel: string | null;
  consentNote: string | null;
  msisdnMasked: string | null;
  msisdnHash: string | null;
  phoneLinked: boolean;
}

/** One provider call attempt (brief §11 delivery records). */
export interface IvrAttempt {
  attemptId: string;
  campaignId: string;
  participantCode: string;
  messageVersion: string;
  attemptOrdinal: number;
  scheduledAt: string | null;
  sentAt: string | null;
  connectedAt: string | null;
  endedAt: string | null;
  providerStatus: ProviderStatus;
  durationListenedSec: number | null;
  keypress: KeypressOutcome;
  failureReason: string | null;
  note?: string;
}

/** Slim eligibility view used for KPI computation (server → client). */
export interface KpiRecord {
  campaignId: string;
  participantCode: string;
  consentState: ConsentState;
}

/** Slim attempt view used for KPI computation (server → client). */
export interface KpiAttempt {
  campaignId: string;
  participantCode: string;
  attemptOrdinal: number;
  sentAt: string | null;
  providerStatus: ProviderStatus;
  durationListenedSec: number | null;
}

export interface IvrKpis {
  /** Unique participants with a synced milestone record (consent evaluated). */
  milestoneSynced: number;
  /** Unique participants consented at dispatch evaluation. */
  eligible: number;
  queued: number;
  /** Unique participants with ≥ 1 dialled attempt. */
  attempted: number;
  /** Unique participants with ≥ 1 provider-confirmed connection. */
  answered: number;
  /** Unique participants whose best attempt reached the listen threshold. */
  completed: number;
  failed: number;
  /** Unique participants withdrawn from IVR (stops future calls). */
  optedOut: number;
  /** Unique participants with a milestone but no consent record. */
  noConsent: number;
  retriesDue: number;
  unknownCallbacks: number;
  withdrawnAttempted: number;
  attemptRows: number;
  /** False when no evaluated records exist (draft campaign) → show "—". */
  hasData: boolean;
}

export type ExceptionSeverity = "critical" | "warning" | "info";

export interface IvrException {
  id: string;
  campaignId: string;
  type: string;
  severity: ExceptionSeverity;
  record?: string;
  attemptId?: string;
  detail: string;
  action: string;
  status: "open" | "acknowledged" | "resolved";
}

/* ------------------------------------------------------------------ */
/* Reference data                                                      */
/* ------------------------------------------------------------------ */

export const TRIGGER_RULES: TriggerRule[] = [
  {
    id: "session-completed-attended",
    label: "Session completed + attended",
    description:
      "Facilitator session completed and attendance recorded for the participant.",
  },
  {
    id: "session-completed-checklist",
    label: "Session completed + checklist saved",
    description:
      "Facilitator session completed with the participation checklist saved.",
  },
  {
    id: "module-completed",
    label: "Module completed (self-guided)",
    description: "Household module completed on a rotation tablet.",
  },
];

export const OPT_OUT_POLICIES: OptOutPolicy[] = [
  {
    id: "keypress-or-register",
    label:
      "Keypress 9 during call or register withdrawal — both stop future calls immediately",
  },
  {
    id: "keypress-only",
    label: "Keypress 9 during call stops future calls (voice confirmation)",
  },
  {
    id: "register-only",
    label: "Register withdrawal via facilitator stops future calls",
  },
];

export const PATHWAYS: { id: IvrAudience; label: string; modules: string[] }[] = [
  {
    id: "MIL",
    label: "MIL — mothers-in-law (facilitator-guided)",
    modules: ["MIL01", "MIL02", "MIL03", "MIL04", "MIL05", "MIL06"],
  },
  {
    id: "HUSBAND",
    label: "HUSBAND — husbands (facilitator-guided)",
    modules: ["HUSB01", "HUSB02", "HUSB03", "HUSB04", "HUSB05", "HUSB06"],
  },
  {
    id: "PBW",
    label: "PBW — pregnant & breastfeeding women",
    modules: [
      "PBW01", "PBW02", "PBW03", "PBW04", "PBW05", "PBW06",
      "PBW07", "PBW08", "PBW09", "PBW10", "PBW11", "PBW12",
    ],
  },
];

export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const AUDIO_ASSETS: AudioAsset[] = [
  {
    id: "MIL01-JINGLE-SAM-v01",
    moduleId: "MIL01",
    languageId: "samburu",
    durationSec: 45,
    ivrReady: true,
    approved: true,
    approvedAt: "2026-11-27T09:30:00+03:00",
  },
  {
    id: "MIL02-JINGLE-SAM-v01",
    moduleId: "MIL02",
    languageId: "samburu",
    durationSec: 45,
    ivrReady: true,
    approved: true,
    approvedAt: "2026-11-30T10:00:00+03:00",
  },
  {
    id: "MIL02-JINGLE-SW-v01",
    moduleId: "MIL02",
    languageId: "sw",
    durationSec: 45,
    ivrReady: true,
    approved: true,
    approvedAt: "2026-12-02T14:30:00+03:00",
  },
  {
    id: "MIL04-JINGLE-SAM-v01",
    moduleId: "MIL04",
    languageId: "samburu",
    durationSec: 45,
    ivrReady: true,
    approved: true,
    approvedAt: "2026-12-08T09:15:00+03:00",
  },
  {
    id: "MIL04-JINGLE-TUR-v01",
    moduleId: "MIL04",
    languageId: "turkana",
    durationSec: 45,
    ivrReady: true,
    approved: true,
    approvedAt: "2026-12-12T16:00:00+03:00",
  },
  {
    id: "MIL04-JINGLE-MAA-v01",
    moduleId: "MIL04",
    languageId: "maasai",
    durationSec: 45,
    ivrReady: false,
    approved: false,
    approvedAt: null,
    note: "Pending linguistic review — cannot be selected until approved",
  },
];

/* ------------------------------------------------------------------ */
/* Campaign fixtures (MIL02 / MIL04, brief ticket scope)               */
/* ------------------------------------------------------------------ */

export const CAMPAIGNS: IvrCampaign[] = [
  {
    id: "IVR-MIL02-SAM-01",
    name: "MIL Module 2 follow-up (Samburu)",
    audience: "MIL",
    moduleId: "MIL02",
    moduleVersion: "v1.0.0",
    jingleId: "MIL02-JINGLE-SAM-v01",
    languageId: "samburu",
    triggerRuleId: "session-completed-attended",
    contactWindowStart: "16:00",
    contactWindowEnd: "18:30",
    activeDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    retryMax: 2,
    retryIntervalHours: 24,
    optOutPolicyId: "keypress-or-register",
    status: "approved",
    groups: [
      { id: "GRP-SMBC-MIL-01", community: "Maralal Central" },
      { id: "GRP-SGTM-MIL-01", community: "Suguta Marmar" },
    ],
    createdAt: "2026-12-10T09:00:00+03:00",
    updatedAt: "2026-12-14T11:20:00+03:00",
    gates: {
      audioTest: {
        done: true,
        testedAt: "2026-12-12T10:12:00+03:00",
        testedBy: "Programme admin",
        result: "passed",
      },
      review: {
        done: true,
        reviewedAt: "2026-12-13T15:40:00+03:00",
        reviewedBy: "Content reviewer",
      },
      approval: {
        approved: true,
        approvedAt: "2026-12-14T11:20:00+03:00",
        approvedBy: "Programme manager",
      },
      pause: { paused: false, pausedAt: null, reason: null },
    },
  },
  {
    id: "IVR-MIL02-SW-01",
    name: "MIL Module 2 follow-up (Kiswahili)",
    audience: "MIL",
    moduleId: "MIL02",
    moduleVersion: "v1.0.0",
    jingleId: "MIL02-JINGLE-SW-v01",
    languageId: "sw",
    triggerRuleId: "session-completed-attended",
    contactWindowStart: "16:00",
    contactWindowEnd: "18:30",
    activeDays: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    retryMax: 2,
    retryIntervalHours: 24,
    optOutPolicyId: "keypress-or-register",
    status: "testing",
    groups: [{ id: "GRP-ARCP-MIL-01", community: "Archer's Post" }],
    createdAt: "2026-12-14T10:00:00+03:00",
    updatedAt: "2026-12-19T12:00:00+03:00",
    summary:
      "Testing — pilot dispatch to an approved subset (7 records). Full dispatch pending approval.",
    gates: {
      audioTest: {
        done: true,
        testedAt: "2026-12-18T11:05:00+03:00",
        testedBy: "Programme admin",
        result: "passed",
      },
      review: {
        done: true,
        reviewedAt: "2026-12-19T12:00:00+03:00",
        reviewedBy: "Content reviewer",
      },
      approval: { approved: false, approvedAt: null, approvedBy: null },
      pause: { paused: false, pausedAt: null, reason: null },
    },
  },
  {
    id: "IVR-MIL04-SAM-01",
    name: "MIL Module 4 follow-up (Samburu)",
    audience: "MIL",
    moduleId: "MIL04",
    moduleVersion: "v1.0.0",
    jingleId: "MIL04-JINGLE-SAM-v01",
    languageId: "samburu",
    triggerRuleId: "session-completed-attended",
    contactWindowStart: "16:00",
    contactWindowEnd: "18:30",
    activeDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    retryMax: 2,
    retryIntervalHours: 24,
    optOutPolicyId: "keypress-or-register",
    status: "paused",
    groups: [
      { id: "GRP-SMBC-MIL-01", community: "Maralal Central" },
      { id: "GRP-SGTM-MIL-01", community: "Suguta Marmar" },
    ],
    createdAt: "2026-12-12T09:30:00+03:00",
    updatedAt: "2026-12-26T09:15:00+03:00",
    gates: {
      audioTest: {
        done: true,
        testedAt: "2026-12-15T10:40:00+03:00",
        testedBy: "Programme admin",
        result: "passed",
      },
      review: {
        done: true,
        reviewedAt: "2026-12-16T14:20:00+03:00",
        reviewedBy: "Content reviewer",
      },
      approval: {
        approved: true,
        approvedAt: "2026-12-18T09:00:00+03:00",
        approvedBy: "Programme manager",
      },
      pause: {
        paused: true,
        pausedAt: "2026-12-26T09:15:00+03:00",
        reason:
          "Provider callback delays under review — dispatch paused; retries held; consent respected",
      },
    },
  },
  {
    id: "IVR-MIL04-TUR-01",
    name: "MIL Module 4 follow-up (Turkana)",
    audience: "MIL",
    moduleId: "MIL04",
    moduleVersion: "v1.0.0",
    jingleId: "MIL04-JINGLE-TUR-v01",
    languageId: "turkana",
    triggerRuleId: "session-completed-attended",
    contactWindowStart: "16:00",
    contactWindowEnd: "18:30",
    activeDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    retryMax: 2,
    retryIntervalHours: 24,
    optOutPolicyId: "keypress-or-register",
    status: "draft",
    groups: [{ id: "GRP-BARG-MIL-01", community: "Baragoi" }],
    createdAt: "2026-12-21T15:00:00+03:00",
    updatedAt: "2026-12-27T10:30:00+03:00",
    summary:
      "Draft — configuration under review. No eligibility evaluation and no dispatch.",
    gates: {
      audioTest: { done: false, testedAt: null, testedBy: null, result: null },
      review: { done: false, reviewedAt: null, reviewedBy: null },
      approval: { approved: false, approvedAt: null, approvedBy: null },
      pause: { paused: false, pausedAt: null, reason: null },
    },
  },
];

/* ------------------------------------------------------------------ */
/* Eligibility fixtures                                                */
/* ------------------------------------------------------------------ */

interface EligSpec {
  code: string;
  groupId: string;
  community: string;
  syncedAt: string;
  device: string;
  sessionRef: string;
  consent: ConsentState;
  hash: string;
  consentedAt?: string;
  consentSource?: string;
  withdrawnAt?: string;
  withdrawalChannel?: string;
  consentNote?: string;
}

const eligFor =
  (campaignId: string, languageId: string, milestone: string) =>
  (s: EligSpec): EligibilityRecord => ({
    campaignId,
    participantCode: s.code,
    groupId: s.groupId,
    community: s.community,
    languageId,
    milestone,
    sessionRef: s.sessionRef,
    milestoneSyncedAt: s.syncedAt,
    sourceDevice: s.device,
    consentState: s.consent,
    consentedAt: s.consentedAt ?? null,
    consentSource: s.consentSource ?? null,
    withdrawnAt: s.withdrawnAt ?? null,
    withdrawalChannel: s.withdrawalChannel ?? null,
    consentNote: s.consentNote ?? null,
    msisdnMasked: s.consent === "none" ? null : MASKED_MSISDN,
    msisdnHash: s.consent === "none" ? null : s.hash,
    phoneLinked: s.consent !== "none",
  });

const c1Elig = eligFor(
  "IVR-MIL02-SAM-01",
  "samburu",
  "MIL02 session completed + attended",
);
const c2Elig = eligFor(
  "IVR-MIL02-SW-01",
  "sw",
  "MIL02 session completed + attended",
);
const c3Elig = eligFor(
  "IVR-MIL04-SAM-01",
  "samburu",
  "MIL04 session completed + attended",
);
const c5Elig = eligFor(
  "IVR-MIL01-SAM-01",
  "samburu",
  "MIL01 session completed + attended",
);

/** Campaign group scopes are DERIVED from the registry (no redefined records):
 * group ids and community names come from the canonical cohort registry. */
function groupScope(id: string): { groupId: string; community: string } {
  const group = groupById(id);
  return { groupId: id, community: group ? communityName(group.community_id) : "" };
}
const G1 = groupScope("GRP-SMBC-MIL-01");
const G4 = groupScope("GRP-SGTM-MIL-01");
const G5 = groupScope("GRP-ARCP-MIL-01");
const G6 = groupScope("GRP-BARG-MIL-01");

/** Milestone source tablets (registry): C-001 FAC-001, C-003 FAC-003, C-007 FAC-007, C-008 FAC-008. */
const DEV_MIL01 = "TAB-SMB-C-001";
const DEV_SGTM = "TAB-SMB-C-003";
const DEV_BARG = "TAB-SMB-C-007";
const DEV_ARCP = "TAB-SMB-C-008";

export const ELIGIBILITY: EligibilityRecord[] = [
  /* ---- IVR-MIL02-SAM-01 (approved, Samburu) · GRP-SMBC-MIL-01 ----
   * Milestone: SES-102 (MIL02, 1 Dec, FAC-001) synced from TAB-SMB-C-001.
   * 18 records: 17 consented (P16 opted out during the 20 Dec call),
   * P18 declined at registration. P05/P17 share a household phone. */
  ...[
    { code: "GRP-SMBC-MIL-01-P01", ...G1, syncedAt: "2026-12-02T18:12:00+03:00", device: DEV_MIL01, sessionRef: "SES-102", consent: "consented" as ConsentState, hash: "h:7c2f9a41", consentedAt: "2026-11-15T10:20:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P02", ...G1, syncedAt: "2026-12-02T18:12:00+03:00", device: DEV_MIL01, sessionRef: "SES-102", consent: "consented" as ConsentState, hash: "h:3d8b60e2", consentedAt: "2026-11-15T10:25:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P03", ...G1, syncedAt: "2026-12-02T18:12:00+03:00", device: DEV_MIL01, sessionRef: "SES-102", consent: "consented" as ConsentState, hash: "h:a91c47f0", consentedAt: "2026-11-16T09:05:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P04", ...G1, syncedAt: "2026-12-02T18:12:00+03:00", device: DEV_MIL01, sessionRef: "SES-102", consent: "consented" as ConsentState, hash: "h:5e07b3d8", consentedAt: "2026-11-16T09:10:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P05", ...G1, syncedAt: "2026-12-02T18:12:00+03:00", device: DEV_MIL01, sessionRef: "SES-102", consent: "consented" as ConsentState, hash: "h:9f2c41ab", consentedAt: "2026-11-18T14:30:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P06", ...G1, syncedAt: "2026-12-02T18:12:00+03:00", device: DEV_MIL01, sessionRef: "SES-102", consent: "consented" as ConsentState, hash: "h:64d1f8e9", consentedAt: "2026-11-18T14:35:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P07", ...G1, syncedAt: "2026-12-02T18:12:00+03:00", device: DEV_MIL01, sessionRef: "SES-102", consent: "consented" as ConsentState, hash: "h:0b3e5c25", consentedAt: "2026-11-20T11:00:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P08", ...G1, syncedAt: "2026-12-02T18:12:00+03:00", device: DEV_MIL01, sessionRef: "SES-102", consent: "consented" as ConsentState, hash: "h:87f4a0c3", consentedAt: "2026-11-20T11:05:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P09", ...G1, syncedAt: "2026-12-02T18:12:00+03:00", device: DEV_MIL01, sessionRef: "SES-102", consent: "consented" as ConsentState, hash: "h:d5903b7e", consentedAt: "2026-11-22T16:40:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P10", ...G1, syncedAt: "2026-12-02T18:12:00+03:00", device: DEV_MIL01, sessionRef: "SES-102", consent: "consented" as ConsentState, hash: "h:e1a85b42", consentedAt: "2026-11-24T09:15:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P11", ...G1, syncedAt: "2026-12-02T18:12:00+03:00", device: DEV_MIL01, sessionRef: "SES-102", consent: "consented" as ConsentState, hash: "h:40c97d16", consentedAt: "2026-11-25T10:30:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P12", ...G1, syncedAt: "2026-12-02T18:12:00+03:00", device: DEV_MIL01, sessionRef: "SES-102", consent: "consented" as ConsentState, hash: "h:b7e2f083", consentedAt: "2026-11-26T08:50:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P13", ...G1, syncedAt: "2026-12-02T18:12:00+03:00", device: DEV_MIL01, sessionRef: "SES-102", consent: "consented" as ConsentState, hash: "h:73a5c928", consentedAt: "2026-11-28T09:40:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P14", ...G1, syncedAt: "2026-12-02T18:12:00+03:00", device: DEV_MIL01, sessionRef: "SES-102", consent: "consented" as ConsentState, hash: "h:1f68d0a4", consentedAt: "2026-11-29T14:05:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P15", ...G1, syncedAt: "2026-12-02T18:12:00+03:00", device: DEV_MIL01, sessionRef: "SES-102", consent: "consented" as ConsentState, hash: "h:cd4051e8", consentedAt: "2026-11-30T11:20:00+03:00", consentSource: "Registration flow" },
    {
      code: "GRP-SMBC-MIL-01-P16", ...G1, syncedAt: "2026-12-02T18:12:00+03:00", device: DEV_MIL01, sessionRef: "SES-102",
      consent: "withdrawn" as ConsentState, hash: "h:2c6d94f1",
      consentedAt: "2026-11-24T10:00:00+03:00", consentSource: "Registration flow",
      withdrawnAt: "2026-12-20T16:21:00+03:00", withdrawalChannel: "Call keypress (9)",
      consentNote: "Opted out during the 20 Dec call — future calls stopped; learning continues unaffected",
    },
    { code: "GRP-SMBC-MIL-01-P17", ...G1, syncedAt: "2026-12-02T18:12:00+03:00", device: DEV_MIL01, sessionRef: "SES-102", consent: "consented" as ConsentState, hash: "h:9f2c41ab", consentedAt: "2026-12-01T09:15:00+03:00", consentSource: "Registration flow", consentNote: "Shares a household phone with GRP-SMBC-MIL-01-P05 (matching hash) — flagged, not rejected" },
    { code: "GRP-SMBC-MIL-01-P18", ...G1, syncedAt: "2026-12-02T18:12:00+03:00", device: DEV_MIL01, sessionRef: "SES-102", consent: "none" as ConsentState, hash: "", consentNote: "Declined at registration — not callable; learning continues without a phone" },
  ].map(c1Elig),

  /* ---- IVR-MIL02-SW-01 (testing, Kiswahili pilot) · GRP-ARCP-MIL-01 ----
   * Milestone: SES-172 (MIL02, 12 Dec, FAC-008) synced from TAB-SMB-C-008.
   * 13 records: 12 consented, P13 consent captured offline (not yet synced). */
  ...[
    { code: "GRP-ARCP-MIL-01-P01", ...G5, syncedAt: "2026-12-13T17:20:00+03:00", device: DEV_ARCP, sessionRef: "SES-172", consent: "consented" as ConsentState, hash: "h:6f0c82b3", consentedAt: "2026-12-06T10:10:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-ARCP-MIL-01-P02", ...G5, syncedAt: "2026-12-13T17:20:00+03:00", device: DEV_ARCP, sessionRef: "SES-172", consent: "consented" as ConsentState, hash: "h:d48f17a9", consentedAt: "2026-12-06T10:15:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-ARCP-MIL-01-P03", ...G5, syncedAt: "2026-12-13T17:20:00+03:00", device: DEV_ARCP, sessionRef: "SES-172", consent: "consented" as ConsentState, hash: "h:0a73e5f4", consentedAt: "2026-12-06T10:20:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-ARCP-MIL-01-P04", ...G5, syncedAt: "2026-12-13T17:20:00+03:00", device: DEV_ARCP, sessionRef: "SES-172", consent: "consented" as ConsentState, hash: "h:8b5d29c7", consentedAt: "2026-12-07T11:00:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-ARCP-MIL-01-P05", ...G5, syncedAt: "2026-12-13T17:20:00+03:00", device: DEV_ARCP, sessionRef: "SES-172", consent: "consented" as ConsentState, hash: "h:31e0a6b8", consentedAt: "2026-12-07T11:05:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-ARCP-MIL-01-P06", ...G5, syncedAt: "2026-12-13T17:20:00+03:00", device: DEV_ARCP, sessionRef: "SES-172", consent: "consented" as ConsentState, hash: "h:f79c4d02", consentedAt: "2026-12-08T09:30:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-ARCP-MIL-01-P07", ...G5, syncedAt: "2026-12-13T17:20:00+03:00", device: DEV_ARCP, sessionRef: "SES-172", consent: "consented" as ConsentState, hash: "h:c26b90e5", consentedAt: "2026-12-08T09:35:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-ARCP-MIL-01-P08", ...G5, syncedAt: "2026-12-13T17:20:00+03:00", device: DEV_ARCP, sessionRef: "SES-172", consent: "consented" as ConsentState, hash: "h:5d31c8a0", consentedAt: "2026-12-09T14:45:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-ARCP-MIL-01-P09", ...G5, syncedAt: "2026-12-13T17:20:00+03:00", device: DEV_ARCP, sessionRef: "SES-172", consent: "consented" as ConsentState, hash: "h:e804b7f2", consentedAt: "2026-12-09T14:50:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-ARCP-MIL-01-P10", ...G5, syncedAt: "2026-12-13T17:20:00+03:00", device: DEV_ARCP, sessionRef: "SES-172", consent: "consented" as ConsentState, hash: "h:49f1d3b6", consentedAt: "2026-12-10T10:20:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-ARCP-MIL-01-P11", ...G5, syncedAt: "2026-12-13T17:20:00+03:00", device: DEV_ARCP, sessionRef: "SES-172", consent: "consented" as ConsentState, hash: "h:a57e0c94", consentedAt: "2026-12-10T10:25:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-ARCP-MIL-01-P12", ...G5, syncedAt: "2026-12-13T17:20:00+03:00", device: DEV_ARCP, sessionRef: "SES-172", consent: "consented" as ConsentState, hash: "h:93b760c1", consentedAt: "2026-12-11T16:30:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-ARCP-MIL-01-P13", ...G5, syncedAt: "2026-12-13T17:20:00+03:00", device: DEV_ARCP, sessionRef: "SES-172", consent: "none" as ConsentState, hash: "", consentNote: "Facilitator reports consent captured offline 13 Dec — awaiting tablet sync; not eligible until the consent record syncs" },
  ].map(c2Elig),

  /* ---- IVR-MIL04-SAM-01 (paused, Samburu) · GRP-SMBC-MIL-01 ----
   * Milestone: SES-104 (MIL04, 15 Dec, FAC-001) synced from TAB-SMB-C-001.
   * Same group as IVR-MIL02-SAM-01 — participants progressed MIL02 → MIL04,
   * so codes and phone hashes are consistent across both campaigns. */
  ...[
    { code: "GRP-SMBC-MIL-01-P01", ...G1, syncedAt: "2026-12-16T18:05:00+03:00", device: DEV_MIL01, sessionRef: "SES-104", consent: "consented" as ConsentState, hash: "h:7c2f9a41", consentedAt: "2026-11-15T10:20:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P02", ...G1, syncedAt: "2026-12-16T18:05:00+03:00", device: DEV_MIL01, sessionRef: "SES-104", consent: "consented" as ConsentState, hash: "h:3d8b60e2", consentedAt: "2026-11-15T10:25:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P03", ...G1, syncedAt: "2026-12-16T18:05:00+03:00", device: DEV_MIL01, sessionRef: "SES-104", consent: "consented" as ConsentState, hash: "h:a91c47f0", consentedAt: "2026-11-16T09:05:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P04", ...G1, syncedAt: "2026-12-16T18:05:00+03:00", device: DEV_MIL01, sessionRef: "SES-104", consent: "consented" as ConsentState, hash: "h:5e07b3d8", consentedAt: "2026-11-16T09:10:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P05", ...G1, syncedAt: "2026-12-16T18:05:00+03:00", device: DEV_MIL01, sessionRef: "SES-104", consent: "consented" as ConsentState, hash: "h:9f2c41ab", consentedAt: "2026-11-18T14:30:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P06", ...G1, syncedAt: "2026-12-16T18:05:00+03:00", device: DEV_MIL01, sessionRef: "SES-104", consent: "consented" as ConsentState, hash: "h:64d1f8e9", consentedAt: "2026-11-18T14:35:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P07", ...G1, syncedAt: "2026-12-16T18:05:00+03:00", device: DEV_MIL01, sessionRef: "SES-104", consent: "consented" as ConsentState, hash: "h:0b3e5c25", consentedAt: "2026-11-20T11:00:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SMBC-MIL-01-P08", ...G1, syncedAt: "2026-12-16T18:05:00+03:00", device: DEV_MIL01, sessionRef: "SES-104", consent: "consented" as ConsentState, hash: "h:87f4a0c3", consentedAt: "2026-11-20T11:05:00+03:00", consentSource: "Registration flow" },
  ].map(c3Elig),

  /* ---- IVR-MIL01-SAM-01 (approved, Samburu) · GRP-SGTM-MIL-01 + GRP-BARG-MIL-01 ----
   * Milestones: SES-121 (MIL01, 22 Dec, FAC-003, TAB-SMB-C-003) and
   * SES-167 (MIL01, 20 Dec, FAC-007, TAB-SMB-C-007). */
  ...[
    { code: "GRP-SGTM-MIL-01-P01", ...G4, syncedAt: "2026-12-23T18:10:00+03:00", device: DEV_SGTM, sessionRef: "SES-121", consent: "consented" as ConsentState, hash: "h:b41d77c3", consentedAt: "2026-11-26T15:10:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SGTM-MIL-01-P02", ...G4, syncedAt: "2026-12-23T18:10:00+03:00", device: DEV_SGTM, sessionRef: "SES-121", consent: "consented" as ConsentState, hash: "h:80f2a35d", consentedAt: "2026-11-26T15:15:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SGTM-MIL-01-P03", ...G4, syncedAt: "2026-12-23T18:10:00+03:00", device: DEV_SGTM, sessionRef: "SES-121", consent: "consented" as ConsentState, hash: "h:2e94bf60", consentedAt: "2026-11-28T09:40:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SGTM-MIL-01-P04", ...G4, syncedAt: "2026-12-23T18:10:00+03:00", device: DEV_SGTM, sessionRef: "SES-121", consent: "consented" as ConsentState, hash: "h:c7f1d9a2", consentedAt: "2026-11-30T11:20:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SGTM-MIL-01-P05", ...G4, syncedAt: "2026-12-23T18:10:00+03:00", device: DEV_SGTM, sessionRef: "SES-121", consent: "consented" as ConsentState, hash: "h:59d0e83b", consentedAt: "2026-12-02T14:05:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SGTM-MIL-01-P06", ...G4, syncedAt: "2026-12-23T18:10:00+03:00", device: DEV_SGTM, sessionRef: "SES-121", consent: "consented" as ConsentState, hash: "h:a3c64f18", consentedAt: "2026-12-02T14:10:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SGTM-MIL-01-P07", ...G4, syncedAt: "2026-12-23T18:10:00+03:00", device: DEV_SGTM, sessionRef: "SES-121", consent: "consented" as ConsentState, hash: "h:f6820b4c", consentedAt: "2026-12-04T10:55:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SGTM-MIL-01-P08", ...G4, syncedAt: "2026-12-23T18:10:00+03:00", device: DEV_SGTM, sessionRef: "SES-121", consent: "consented" as ConsentState, hash: "h:1d7a92e5", consentedAt: "2026-12-05T13:25:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SGTM-MIL-01-P09", ...G4, syncedAt: "2026-12-23T18:10:00+03:00", device: DEV_SGTM, sessionRef: "SES-121", consent: "consented" as ConsentState, hash: "h:74b8c3f0", consentedAt: "2026-12-08T09:20:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SGTM-MIL-01-P10", ...G4, syncedAt: "2026-12-23T18:10:00+03:00", device: DEV_SGTM, sessionRef: "SES-121", consent: "consented" as ConsentState, hash: "h:9e25d0a7", consentedAt: "2026-12-09T11:45:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SGTM-MIL-01-P11", ...G4, syncedAt: "2026-12-23T18:10:00+03:00", device: DEV_SGTM, sessionRef: "SES-121", consent: "consented" as ConsentState, hash: "h:3f90b2d6", consentedAt: "2026-12-10T16:05:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SGTM-MIL-01-P12", ...G4, syncedAt: "2026-12-23T18:10:00+03:00", device: DEV_SGTM, sessionRef: "SES-121", consent: "consented" as ConsentState, hash: "h:c15e78a9", consentedAt: "2026-12-12T10:30:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SGTM-MIL-01-P13", ...G4, syncedAt: "2026-12-23T18:10:00+03:00", device: DEV_SGTM, sessionRef: "SES-121", consent: "consented" as ConsentState, hash: "h:60a9f4b3", consentedAt: "2026-12-14T15:40:00+03:00", consentSource: "Registration flow" },
    {
      code: "GRP-SGTM-MIL-01-P14", ...G4, syncedAt: "2026-12-23T18:10:00+03:00", device: DEV_SGTM, sessionRef: "SES-121",
      consent: "withdrawn" as ConsentState, hash: "h:8d47c1e2",
      consentedAt: "2026-12-16T09:50:00+03:00", consentSource: "Registration flow",
      withdrawnAt: "2026-12-27T11:02:00+03:00", withdrawalChannel: "Facilitator register",
      consentNote: "Withdrawal synced 27 Dec — removed from every campaign queue; the 23 Dec call was dispatched under a valid consent record",
    },
    { code: "GRP-SGTM-MIL-01-P15", ...G4, syncedAt: "2026-12-23T18:10:00+03:00", device: DEV_SGTM, sessionRef: "SES-121", consent: "consented" as ConsentState, hash: "h:27d9e6f4", consentedAt: "2026-12-18T14:20:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-SGTM-MIL-01-P16", ...G4, syncedAt: "2026-12-23T18:10:00+03:00", device: DEV_SGTM, sessionRef: "SES-121", consent: "none" as ConsentState, hash: "", consentNote: "Facilitator reports consent captured offline 23 Dec — no consent record on the server yet; verify after next tablet sync" },
    { code: "GRP-BARG-MIL-01-P01", ...G6, syncedAt: "2026-12-22T18:15:00+03:00", device: DEV_BARG, sessionRef: "SES-167", consent: "consented" as ConsentState, hash: "h:4d80c3a9", consentedAt: "2026-11-30T09:10:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-BARG-MIL-01-P02", ...G6, syncedAt: "2026-12-22T18:15:00+03:00", device: DEV_BARG, sessionRef: "SES-167", consent: "consented" as ConsentState, hash: "h:b2f65e0d", consentedAt: "2026-11-30T09:15:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-BARG-MIL-01-P03", ...G6, syncedAt: "2026-12-22T18:15:00+03:00", device: DEV_BARG, sessionRef: "SES-167", consent: "consented" as ConsentState, hash: "h:71c8d24f", consentedAt: "2026-12-01T10:40:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-BARG-MIL-01-P04", ...G6, syncedAt: "2026-12-22T18:15:00+03:00", device: DEV_BARG, sessionRef: "SES-167", consent: "consented" as ConsentState, hash: "h:e95370ba", consentedAt: "2026-12-01T10:45:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-BARG-MIL-01-P05", ...G6, syncedAt: "2026-12-22T18:15:00+03:00", device: DEV_BARG, sessionRef: "SES-167", consent: "consented" as ConsentState, hash: "h:0c4e9b76", consentedAt: "2026-12-03T14:25:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-BARG-MIL-01-P06", ...G6, syncedAt: "2026-12-22T18:15:00+03:00", device: DEV_BARG, sessionRef: "SES-167", consent: "consented" as ConsentState, hash: "h:f8215d40", consentedAt: "2026-12-03T14:30:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-BARG-MIL-01-P07", ...G6, syncedAt: "2026-12-22T18:15:00+03:00", device: DEV_BARG, sessionRef: "SES-167", consent: "consented" as ConsentState, hash: "h:5a63f08c", consentedAt: "2026-12-05T11:15:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-BARG-MIL-01-P08", ...G6, syncedAt: "2026-12-22T18:15:00+03:00", device: DEV_BARG, sessionRef: "SES-167", consent: "consented" as ConsentState, hash: "h:96d7a3e1", consentedAt: "2026-12-05T11:20:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-BARG-MIL-01-P09", ...G6, syncedAt: "2026-12-22T18:15:00+03:00", device: DEV_BARG, sessionRef: "SES-167", consent: "consented" as ConsentState, hash: "h:28b0c4f9", consentedAt: "2026-12-07T16:50:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-BARG-MIL-01-P10", ...G6, syncedAt: "2026-12-22T18:15:00+03:00", device: DEV_BARG, sessionRef: "SES-167", consent: "consented" as ConsentState, hash: "h:7f39e051", consentedAt: "2026-12-07T16:55:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-BARG-MIL-01-P11", ...G6, syncedAt: "2026-12-22T18:15:00+03:00", device: DEV_BARG, sessionRef: "SES-167", consent: "consented" as ConsentState, hash: "h:d4b7816c", consentedAt: "2026-12-09T13:35:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-BARG-MIL-01-P12", ...G6, syncedAt: "2026-12-22T18:15:00+03:00", device: DEV_BARG, sessionRef: "SES-167", consent: "consented" as ConsentState, hash: "h:1e90c7a3", consentedAt: "2026-12-10T09:45:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-BARG-MIL-01-P13", ...G6, syncedAt: "2026-12-22T18:15:00+03:00", device: DEV_BARG, sessionRef: "SES-167", consent: "consented" as ConsentState, hash: "h:6b2f8d05", consentedAt: "2026-12-12T15:10:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-BARG-MIL-01-P14", ...G6, syncedAt: "2026-12-22T18:15:00+03:00", device: DEV_BARG, sessionRef: "SES-167", consent: "consented" as ConsentState, hash: "h:c9e1f478", consentedAt: "2026-12-14T11:05:00+03:00", consentSource: "Registration flow" },
    { code: "GRP-BARG-MIL-01-P16", ...G6, syncedAt: "2026-12-22T18:15:00+03:00", device: DEV_BARG, sessionRef: "SES-167", consent: "consented" as ConsentState, hash: "h:03ad69b2", consentedAt: "2026-12-17T10:20:00+03:00", consentSource: "Registration flow" },
    {
      code: "GRP-BARG-MIL-01-P15", ...G6, syncedAt: "2026-12-22T18:15:00+03:00", device: DEV_BARG, sessionRef: "SES-167",
      consent: "withdrawn" as ConsentState, hash: "h:a5c80d3f",
      consentedAt: "2026-12-15T09:30:00+03:00", consentSource: "Registration flow",
      withdrawnAt: "2026-12-27T11:02:00+03:00", withdrawalChannel: "Facilitator register",
      consentNote: "Withdrawal synced 27 Dec — the 25 Dec call was dispatched under a valid consent record; the scheduled retry was cancelled before send",
    },
    { code: "GRP-BARG-MIL-01-P17", ...G6, syncedAt: "2026-12-22T18:15:00+03:00", device: DEV_BARG, sessionRef: "SES-167", consent: "none" as ConsentState, hash: "", consentNote: "Declined at registration — not callable" },
  ].map(c5Elig),
];

/* Campaign IVR-MIL04-TUR-01 is a draft: no eligibility evaluation, no
 * attempts, no dispatch — its dashboard row intentionally shows "—". */

/* ------------------------------------------------------------------ */
/* Attempt fixtures                                                    */
/* ------------------------------------------------------------------ */

interface AttSpec {
  code: string;
  ordinal: number;
  scheduledAt: string | null;
  sentAt?: string | null;
  connectedAt?: string | null;
  endedAt?: string | null;
  status: ProviderStatus;
  duration?: number | null;
  keypress?: KeypressOutcome;
  failure?: string | null;
  note?: string;
}

let attSeq = 0;
const attFor =
  (campaignId: string, messageVersion: string) =>
  (s: AttSpec): IvrAttempt => ({
    attemptId: `ATT-2026-${String(++attSeq).padStart(4, "0")}`,
    campaignId,
    participantCode: s.code,
    messageVersion,
    attemptOrdinal: s.ordinal,
    scheduledAt: s.scheduledAt,
    sentAt: s.sentAt ?? null,
    connectedAt: s.connectedAt ?? null,
    endedAt: s.endedAt ?? null,
    providerStatus: s.status,
    durationListenedSec: s.duration ?? null,
    keypress: s.keypress ?? "none",
    failureReason: s.failure ?? null,
    ...(s.note ? { note: s.note } : {}),
  });

const c1Att = attFor("IVR-MIL02-SAM-01", "MIL02-JINGLE-SAM-v01");
const c2Att = attFor("IVR-MIL02-SW-01", "MIL02-JINGLE-SW-v01");
const c3Att = attFor("IVR-MIL04-SAM-01", "MIL04-JINGLE-SAM-v01");
const c5Att = attFor("IVR-MIL01-SAM-01", "MIL01-JINGLE-SAM-v01");

/** Attempt IDs are assigned deterministically in this declaration order.
 *
 * Cross-campaign totals across all four live campaigns (computeKpis over
 * CAMPAIGNS): 60 dialled, 42 answered.
 *  - GRP-SMBC-MIL-01  17 dialled / 13 answered (IVR-MIL02-SAM-01)
 *  - GRP-ARCP-MIL-01  12 dialled /  8 answered (IVR-MIL02-SW-01)
 *  - GRP-SGTM-MIL-01  15 dialled / 11 answered (IVR-MIL01-SAM-01)
 *  - GRP-BARG-MIL-01  16 dialled / 10 answered (IVR-MIL01-SAM-01)
 * IVR-MIL04-SAM-01 (paused) re-dials 8 codes that also appear in
 * IVR-MIL02-SAM-01; the merged view keeps the highest attempt per code. */
export const ATTEMPTS: IvrAttempt[] = [
  /* ---- IVR-MIL02-SAM-01 (approved, Samburu) · GRP-SMBC-MIL-01 — 17 dialled / 13 answered ---- */
  c1Att({ code: "GRP-SMBC-MIL-01-P01", ordinal: 1, scheduledAt: "2026-12-18T16:00:00+03:00", sentAt: "2026-12-18T16:01:00+03:00", connectedAt: "2026-12-18T16:01:00+03:00", endedAt: "2026-12-18T16:02:00+03:00", status: "connected", duration: 41, keypress: "confirm" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P02", ordinal: 1, scheduledAt: "2026-12-18T16:00:00+03:00", sentAt: "2026-12-18T16:04:00+03:00", endedAt: "2026-12-18T16:05:00+03:00", status: "no-answer", failure: "No answer" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P02", ordinal: 2, scheduledAt: "2026-12-19T16:00:00+03:00", sentAt: "2026-12-19T16:03:00+03:00", connectedAt: "2026-12-19T16:03:00+03:00", endedAt: "2026-12-19T16:04:00+03:00", status: "connected", duration: 37, keypress: "confirm", note: "Retry success — confirmed on second attempt" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P03", ordinal: 1, scheduledAt: "2026-12-18T16:00:00+03:00", sentAt: "2026-12-18T16:12:00+03:00", connectedAt: "2026-12-18T16:12:00+03:00", endedAt: "2026-12-18T16:13:00+03:00", status: "connected", duration: 12, keypress: "none", note: "Listened below threshold — hung up early" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P04", ordinal: 1, scheduledAt: "2026-12-21T16:00:00+03:00", sentAt: "2026-12-21T16:10:00+03:00", status: "unknown", note: "Dispatch confirmed by provider; outcome callback missing — reconcile" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P05", ordinal: 1, scheduledAt: "2026-12-19T16:00:00+03:00", sentAt: "2026-12-19T16:02:00+03:00", connectedAt: "2026-12-19T16:02:00+03:00", endedAt: "2026-12-19T16:03:00+03:00", status: "connected", duration: 38, keypress: "confirm" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P06", ordinal: 1, scheduledAt: "2026-12-19T16:00:00+03:00", sentAt: "2026-12-19T16:07:00+03:00", endedAt: "2026-12-19T16:08:00+03:00", status: "busy", failure: "Line busy" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P06", ordinal: 2, scheduledAt: "2026-12-20T16:00:00+03:00", sentAt: "2026-12-20T16:05:00+03:00", connectedAt: "2026-12-20T16:05:00+03:00", endedAt: "2026-12-20T16:06:00+03:00", status: "connected", duration: 35, keypress: "confirm", note: "Retry success — confirmed on second attempt" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P07", ordinal: 1, scheduledAt: "2026-12-20T16:00:00+03:00", sentAt: "2026-12-20T16:03:00+03:00", connectedAt: "2026-12-20T16:03:00+03:00", endedAt: "2026-12-20T16:04:00+03:00", status: "connected", duration: 45, keypress: "replay", note: "Full message plus replay request" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P08", ordinal: 1, scheduledAt: "2026-12-20T16:00:00+03:00", sentAt: "2026-12-20T16:08:00+03:00", connectedAt: "2026-12-20T16:08:00+03:00", endedAt: "2026-12-20T16:09:00+03:00", status: "connected", duration: 33, keypress: "confirm" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P09", ordinal: 1, scheduledAt: "2026-12-22T16:00:00+03:00", sentAt: "2026-12-22T16:02:00+03:00", endedAt: "2026-12-22T16:02:00+03:00", status: "invalid-number", failure: "Number flagged unreachable by provider — reconcile contact record", note: "Hold dispatch for this record until the contact is reconciled" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P10", ordinal: 1, scheduledAt: "2026-12-22T16:00:00+03:00", sentAt: "2026-12-22T16:15:00+03:00", connectedAt: "2026-12-22T16:15:00+03:00", endedAt: "2026-12-22T16:16:00+03:00", status: "connected", duration: 44, keypress: "confirm" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P11", ordinal: 1, scheduledAt: "2026-12-22T16:00:00+03:00", sentAt: "2026-12-22T16:21:00+03:00", connectedAt: "2026-12-22T16:21:00+03:00", endedAt: "2026-12-22T16:21:00+03:00", status: "connected", duration: 9, keypress: "none", note: "Listened below threshold — hung up early" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P12", ordinal: 1, scheduledAt: "2026-12-23T16:00:00+03:00", sentAt: "2026-12-23T16:06:00+03:00", connectedAt: "2026-12-23T16:06:00+03:00", endedAt: "2026-12-23T16:07:00+03:00", status: "connected", duration: 30, keypress: "confirm", note: "Listened exactly to the completion threshold — counted as listened" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P13", ordinal: 1, scheduledAt: "2026-12-23T16:00:00+03:00", sentAt: "2026-12-23T16:12:00+03:00", endedAt: "2026-12-23T16:13:00+03:00", status: "no-answer", failure: "No answer" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P13", ordinal: 2, scheduledAt: "2026-12-24T16:00:00+03:00", status: "queued", note: "Retry accepted by provider queue — queued is not dialled" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P14", ordinal: 1, scheduledAt: "2026-12-24T16:00:00+03:00", sentAt: "2026-12-24T16:02:00+03:00", connectedAt: "2026-12-24T16:02:00+03:00", endedAt: "2026-12-24T16:03:00+03:00", status: "connected", duration: 31, keypress: "confirm" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P15", ordinal: 1, scheduledAt: "2026-12-24T16:00:00+03:00", sentAt: "2026-12-24T16:10:00+03:00", endedAt: "2026-12-24T16:11:00+03:00", status: "no-answer", failure: "No answer" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P15", ordinal: 2, scheduledAt: "2026-12-25T16:00:00+03:00", sentAt: "2026-12-25T16:05:00+03:00", endedAt: "2026-12-25T16:06:00+03:00", status: "no-answer", failure: "No answer after 2 attempts — max retries reached" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P16", ordinal: 1, scheduledAt: "2026-12-20T16:00:00+03:00", sentAt: "2026-12-20T16:20:00+03:00", connectedAt: "2026-12-20T16:20:00+03:00", endedAt: "2026-12-20T16:21:00+03:00", status: "connected", duration: 40, keypress: "opt-out", note: "Opted out via keypress 9 on this call — withdrawal recorded; future calls stopped" }),
  c1Att({ code: "GRP-SMBC-MIL-01-P17", ordinal: 1, scheduledAt: "2026-12-25T16:00:00+03:00", sentAt: "2026-12-25T16:11:00+03:00", connectedAt: "2026-12-25T16:11:00+03:00", endedAt: "2026-12-25T16:12:00+03:00", status: "connected", duration: 36, keypress: "confirm", note: "Shares a household phone with GRP-SMBC-MIL-01-P05 — answered both calls" }),

  /* ---- IVR-MIL02-SW-01 (testing, Kiswahili pilot) · GRP-ARCP-MIL-01 — 12 dialled / 8 answered ---- */
  c2Att({ code: "GRP-ARCP-MIL-01-P01", ordinal: 1, scheduledAt: "2026-12-17T16:00:00+03:00", sentAt: "2026-12-17T16:01:00+03:00", connectedAt: "2026-12-17T16:01:00+03:00", endedAt: "2026-12-17T16:02:00+03:00", status: "connected", duration: 39, keypress: "confirm" }),
  c2Att({ code: "GRP-ARCP-MIL-01-P02", ordinal: 1, scheduledAt: "2026-12-17T16:00:00+03:00", sentAt: "2026-12-17T16:07:00+03:00", connectedAt: "2026-12-17T16:07:00+03:00", endedAt: "2026-12-17T16:08:00+03:00", status: "connected", duration: 14, keypress: "none", note: "Listened below threshold — hung up early" }),
  c2Att({ code: "GRP-ARCP-MIL-01-P03", ordinal: 1, scheduledAt: "2026-12-17T16:00:00+03:00", sentAt: "2026-12-17T16:13:00+03:00", endedAt: "2026-12-17T16:14:00+03:00", status: "no-answer", failure: "No answer" }),
  c2Att({ code: "GRP-ARCP-MIL-01-P03", ordinal: 2, scheduledAt: "2026-12-18T16:00:00+03:00", sentAt: "2026-12-18T16:09:00+03:00", endedAt: "2026-12-18T16:10:00+03:00", status: "no-answer", failure: "No answer after 2 attempts — max retries reached" }),
  c2Att({ code: "GRP-ARCP-MIL-01-P04", ordinal: 1, scheduledAt: "2026-12-18T16:00:00+03:00", sentAt: "2026-12-18T16:15:00+03:00", status: "unknown", note: "Dispatch confirmed by provider; outcome callback missing — reconcile" }),
  c2Att({ code: "GRP-ARCP-MIL-01-P05", ordinal: 1, scheduledAt: "2026-12-19T16:00:00+03:00", sentAt: "2026-12-19T16:02:00+03:00", connectedAt: "2026-12-19T16:02:00+03:00", endedAt: "2026-12-19T16:03:00+03:00", status: "connected", duration: 33, keypress: "confirm" }),
  c2Att({ code: "GRP-ARCP-MIL-01-P06", ordinal: 1, scheduledAt: "2026-12-19T16:00:00+03:00", sentAt: "2026-12-19T16:08:00+03:00", connectedAt: "2026-12-19T16:08:00+03:00", endedAt: "2026-12-19T16:09:00+03:00", status: "connected", duration: 41, keypress: "confirm" }),
  c2Att({ code: "GRP-ARCP-MIL-01-P07", ordinal: 1, scheduledAt: "2026-12-20T16:00:00+03:00", sentAt: "2026-12-20T16:03:00+03:00", endedAt: "2026-12-20T16:03:00+03:00", status: "invalid-number", failure: "Number flagged unreachable by provider — reconcile contact record", note: "Hold dispatch for this record until the contact is reconciled" }),
  c2Att({ code: "GRP-ARCP-MIL-01-P08", ordinal: 1, scheduledAt: "2026-12-21T16:00:00+03:00", sentAt: "2026-12-21T16:01:00+03:00", connectedAt: "2026-12-21T16:01:00+03:00", endedAt: "2026-12-21T16:02:00+03:00", status: "connected", duration: 30, keypress: "confirm" }),
  c2Att({ code: "GRP-ARCP-MIL-01-P09", ordinal: 1, scheduledAt: "2026-12-21T16:00:00+03:00", sentAt: "2026-12-21T16:07:00+03:00", connectedAt: "2026-12-21T16:07:00+03:00", endedAt: "2026-12-21T16:08:00+03:00", status: "connected", duration: 35, keypress: "confirm" }),
  c2Att({ code: "GRP-ARCP-MIL-01-P10", ordinal: 1, scheduledAt: "2026-12-22T16:00:00+03:00", sentAt: "2026-12-22T16:12:00+03:00", endedAt: "2026-12-22T16:13:00+03:00", status: "no-answer", failure: "No answer" }),
  c2Att({ code: "GRP-ARCP-MIL-01-P11", ordinal: 1, scheduledAt: "2026-12-22T16:00:00+03:00", sentAt: "2026-12-22T16:18:00+03:00", connectedAt: "2026-12-22T16:18:00+03:00", endedAt: "2026-12-22T16:19:00+03:00", status: "connected", duration: 44, keypress: "confirm" }),
  c2Att({ code: "GRP-ARCP-MIL-01-P12", ordinal: 1, scheduledAt: "2026-12-23T16:00:00+03:00", sentAt: "2026-12-23T16:04:00+03:00", endedAt: "2026-12-23T16:04:00+03:00", status: "busy", failure: "Line busy" }),
  c2Att({ code: "GRP-ARCP-MIL-01-P12", ordinal: 2, scheduledAt: "2026-12-24T16:00:00+03:00", sentAt: "2026-12-24T16:06:00+03:00", connectedAt: "2026-12-24T16:06:00+03:00", endedAt: "2026-12-24T16:07:00+03:00", status: "connected", duration: 28, keypress: "confirm", note: "Retry success — confirmed on second attempt" }),

  /* ---- IVR-MIL04-SAM-01 (paused, Samburu) · GRP-SMBC-MIL-01 — 8 dialled; codes ⊆ IVR-MIL02-SAM-01 ---- */
  c3Att({ code: "GRP-SMBC-MIL-01-P01", ordinal: 1, scheduledAt: "2026-12-17T16:00:00+03:00", sentAt: "2026-12-17T16:02:00+03:00", connectedAt: "2026-12-17T16:02:00+03:00", endedAt: "2026-12-17T16:03:00+03:00", status: "connected", duration: 42, keypress: "confirm" }),
  c3Att({ code: "GRP-SMBC-MIL-01-P02", ordinal: 1, scheduledAt: "2026-12-17T16:00:00+03:00", sentAt: "2026-12-17T16:09:00+03:00", connectedAt: "2026-12-17T16:09:00+03:00", endedAt: "2026-12-17T16:10:00+03:00", status: "connected", duration: 18, keypress: "none", note: "Listened below threshold — hung up early" }),
  c3Att({ code: "GRP-SMBC-MIL-01-P03", ordinal: 1, scheduledAt: "2026-12-18T16:00:00+03:00", sentAt: "2026-12-18T16:11:00+03:00", endedAt: "2026-12-18T16:12:00+03:00", status: "no-answer", failure: "No answer" }),
  c3Att({ code: "GRP-SMBC-MIL-01-P03", ordinal: 2, scheduledAt: "2026-12-19T16:00:00+03:00", status: "queued", note: "Retry held at provider — campaign paused 19 Dec; consent still valid" }),
  c3Att({ code: "GRP-SMBC-MIL-01-P04", ordinal: 1, scheduledAt: "2026-12-19T16:00:00+03:00", sentAt: "2026-12-19T16:14:00+03:00", status: "unknown", note: "Dispatch confirmed by provider; outcome callback missing — reconcile" }),
  c3Att({ code: "GRP-SMBC-MIL-01-P05", ordinal: 1, scheduledAt: "2026-12-20T16:00:00+03:00", sentAt: "2026-12-20T16:09:00+03:00", connectedAt: "2026-12-20T16:09:00+03:00", endedAt: "2026-12-20T16:10:00+03:00", status: "connected", duration: 36, keypress: "confirm" }),
  c3Att({ code: "GRP-SMBC-MIL-01-P06", ordinal: 1, scheduledAt: "2026-12-20T16:00:00+03:00", sentAt: "2026-12-20T16:16:00+03:00", endedAt: "2026-12-20T16:16:00+03:00", status: "busy", failure: "Line busy" }),
  c3Att({ code: "GRP-SMBC-MIL-01-P06", ordinal: 2, scheduledAt: "2026-12-21T16:00:00+03:00", sentAt: "2026-12-21T16:10:00+03:00", endedAt: "2026-12-21T16:11:00+03:00", status: "no-answer", failure: "No answer after 2 attempts — max retries reached" }),
  c3Att({ code: "GRP-SMBC-MIL-01-P07", ordinal: 1, scheduledAt: "2026-12-21T16:00:00+03:00", sentAt: "2026-12-21T16:15:00+03:00", status: "unknown", note: "Dispatch confirmed by provider; outcome callback missing — reconcile" }),
  c3Att({ code: "GRP-SMBC-MIL-01-P08", ordinal: 1, scheduledAt: "2026-12-22T16:00:00+03:00", sentAt: "2026-12-22T16:07:00+03:00", connectedAt: "2026-12-22T16:07:00+03:00", endedAt: "2026-12-22T16:08:00+03:00", status: "connected", duration: 40, keypress: "replay", note: "Full message plus replay request" }),

  /* ---- IVR-MIL01-SAM-01 (approved, Samburu) · GRP-SGTM-MIL-01 — 15 dialled / 11 answered ---- */
  c5Att({ code: "GRP-SGTM-MIL-01-P01", ordinal: 1, scheduledAt: "2026-12-23T16:00:00+03:00", sentAt: "2026-12-23T16:01:00+03:00", connectedAt: "2026-12-23T16:01:00+03:00", endedAt: "2026-12-23T16:02:00+03:00", status: "connected", duration: 43, keypress: "confirm" }),
  c5Att({ code: "GRP-SGTM-MIL-01-P02", ordinal: 1, scheduledAt: "2026-12-23T16:00:00+03:00", sentAt: "2026-12-23T16:06:00+03:00", connectedAt: "2026-12-23T16:06:00+03:00", endedAt: "2026-12-23T16:07:00+03:00", status: "connected", duration: 22, keypress: "none", note: "Listened below threshold — hung up early" }),
  c5Att({ code: "GRP-SGTM-MIL-01-P03", ordinal: 1, scheduledAt: "2026-12-23T16:00:00+03:00", sentAt: "2026-12-23T16:12:00+03:00", endedAt: "2026-12-23T16:13:00+03:00", status: "no-answer", failure: "No answer" }),
  c5Att({ code: "GRP-SGTM-MIL-01-P04", ordinal: 1, scheduledAt: "2026-12-24T16:00:00+03:00", sentAt: "2026-12-24T16:02:00+03:00", connectedAt: "2026-12-24T16:02:00+03:00", endedAt: "2026-12-24T16:03:00+03:00", status: "connected", duration: 34, keypress: "confirm" }),
  c5Att({ code: "GRP-SGTM-MIL-01-P05", ordinal: 1, scheduledAt: "2026-12-24T16:00:00+03:00", sentAt: "2026-12-24T16:08:00+03:00", connectedAt: "2026-12-24T16:08:00+03:00", endedAt: "2026-12-24T16:09:00+03:00", status: "connected", duration: 29, keypress: "confirm" }),
  c5Att({ code: "GRP-SGTM-MIL-01-P06", ordinal: 1, scheduledAt: "2026-12-24T16:00:00+03:00", sentAt: "2026-12-24T16:14:00+03:00", endedAt: "2026-12-24T16:14:00+03:00", status: "invalid-number", failure: "Number flagged unreachable by provider — reconcile contact record", note: "Hold dispatch for this record until the contact is reconciled" }),
  c5Att({ code: "GRP-SGTM-MIL-01-P07", ordinal: 1, scheduledAt: "2026-12-25T16:00:00+03:00", sentAt: "2026-12-25T16:03:00+03:00", connectedAt: "2026-12-25T16:03:00+03:00", endedAt: "2026-12-25T16:04:00+03:00", status: "connected", duration: 38, keypress: "confirm" }),
  c5Att({ code: "GRP-SGTM-MIL-01-P08", ordinal: 1, scheduledAt: "2026-12-25T16:00:00+03:00", sentAt: "2026-12-25T16:09:00+03:00", connectedAt: "2026-12-25T16:09:00+03:00", endedAt: "2026-12-25T16:10:00+03:00", status: "connected", duration: 45, keypress: "replay", note: "Full message plus replay request" }),
  c5Att({ code: "GRP-SGTM-MIL-01-P09", ordinal: 1, scheduledAt: "2026-12-25T16:00:00+03:00", sentAt: "2026-12-25T16:16:00+03:00", status: "unknown", note: "Dispatch confirmed by provider; outcome callback missing — reconcile" }),
  c5Att({ code: "GRP-SGTM-MIL-01-P10", ordinal: 1, scheduledAt: "2026-12-26T16:00:00+03:00", sentAt: "2026-12-26T16:02:00+03:00", connectedAt: "2026-12-26T16:02:00+03:00", endedAt: "2026-12-26T16:03:00+03:00", status: "connected", duration: 31, keypress: "confirm" }),
  c5Att({ code: "GRP-SGTM-MIL-01-P11", ordinal: 1, scheduledAt: "2026-12-26T16:00:00+03:00", sentAt: "2026-12-26T16:07:00+03:00", connectedAt: "2026-12-26T16:07:00+03:00", endedAt: "2026-12-26T16:08:00+03:00", status: "connected", duration: 27, keypress: "confirm" }),
  c5Att({ code: "GRP-SGTM-MIL-01-P12", ordinal: 1, scheduledAt: "2026-12-26T16:00:00+03:00", sentAt: "2026-12-26T16:13:00+03:00", connectedAt: "2026-12-26T16:13:00+03:00", endedAt: "2026-12-26T16:14:00+03:00", status: "connected", duration: 39, keypress: "confirm" }),
  c5Att({ code: "GRP-SGTM-MIL-01-P13", ordinal: 1, scheduledAt: "2026-12-27T16:00:00+03:00", sentAt: "2026-12-27T16:01:00+03:00", endedAt: "2026-12-27T16:01:00+03:00", status: "busy", failure: "Line busy" }),
  c5Att({ code: "GRP-SGTM-MIL-01-P13", ordinal: 2, scheduledAt: "2026-12-28T16:00:00+03:00", sentAt: "2026-12-28T16:05:00+03:00", endedAt: "2026-12-28T16:06:00+03:00", status: "no-answer", failure: "No answer after 2 attempts — max retries reached" }),
  c5Att({ code: "GRP-SGTM-MIL-01-P14", ordinal: 1, scheduledAt: "2026-12-23T16:00:00+03:00", sentAt: "2026-12-23T16:18:00+03:00", connectedAt: "2026-12-23T16:18:00+03:00", endedAt: "2026-12-23T16:19:00+03:00", status: "connected", duration: 41, keypress: "confirm", note: "Consent was valid at dispatch; withdrawal synced 27 Dec — removed from every queue afterwards" }),
  c5Att({ code: "GRP-SGTM-MIL-01-P15", ordinal: 1, scheduledAt: "2026-12-27T16:00:00+03:00", sentAt: "2026-12-27T16:10:00+03:00", connectedAt: "2026-12-27T16:10:00+03:00", endedAt: "2026-12-27T16:11:00+03:00", status: "connected", duration: 35, keypress: "confirm" }),

  /* ---- IVR-MIL01-SAM-01 (approved, Samburu) · GRP-BARG-MIL-01 — 16 dialled / 10 answered ---- */
  c5Att({ code: "GRP-BARG-MIL-01-P01", ordinal: 1, scheduledAt: "2026-12-22T16:00:00+03:00", sentAt: "2026-12-22T16:01:00+03:00", connectedAt: "2026-12-22T16:01:00+03:00", endedAt: "2026-12-22T16:02:00+03:00", status: "connected", duration: 40, keypress: "confirm" }),
  c5Att({ code: "GRP-BARG-MIL-01-P02", ordinal: 1, scheduledAt: "2026-12-22T16:00:00+03:00", sentAt: "2026-12-22T16:06:00+03:00", connectedAt: "2026-12-22T16:06:00+03:00", endedAt: "2026-12-22T16:07:00+03:00", status: "connected", duration: 26, keypress: "confirm" }),
  c5Att({ code: "GRP-BARG-MIL-01-P03", ordinal: 1, scheduledAt: "2026-12-22T16:00:00+03:00", sentAt: "2026-12-22T16:12:00+03:00", endedAt: "2026-12-22T16:13:00+03:00", status: "no-answer", failure: "No answer" }),
  c5Att({ code: "GRP-BARG-MIL-01-P04", ordinal: 1, scheduledAt: "2026-12-23T16:00:00+03:00", sentAt: "2026-12-23T16:03:00+03:00", connectedAt: "2026-12-23T16:03:00+03:00", endedAt: "2026-12-23T16:04:00+03:00", status: "connected", duration: 32, keypress: "confirm" }),
  c5Att({ code: "GRP-BARG-MIL-01-P05", ordinal: 1, scheduledAt: "2026-12-23T16:00:00+03:00", sentAt: "2026-12-23T16:09:00+03:00", connectedAt: "2026-12-23T16:09:00+03:00", endedAt: "2026-12-23T16:10:00+03:00", status: "connected", duration: 44, keypress: "confirm" }),
  c5Att({ code: "GRP-BARG-MIL-01-P06", ordinal: 1, scheduledAt: "2026-12-23T16:00:00+03:00", sentAt: "2026-12-23T16:15:00+03:00", status: "unknown", note: "Dispatch confirmed by provider; outcome callback missing — reconcile" }),
  c5Att({ code: "GRP-BARG-MIL-01-P07", ordinal: 1, scheduledAt: "2026-12-24T16:00:00+03:00", sentAt: "2026-12-24T16:04:00+03:00", connectedAt: "2026-12-24T16:04:00+03:00", endedAt: "2026-12-24T16:05:00+03:00", status: "connected", duration: 37, keypress: "confirm" }),
  c5Att({ code: "GRP-BARG-MIL-01-P08", ordinal: 1, scheduledAt: "2026-12-24T16:00:00+03:00", sentAt: "2026-12-24T16:10:00+03:00", connectedAt: "2026-12-24T16:10:00+03:00", endedAt: "2026-12-24T16:11:00+03:00", status: "connected", duration: 30, keypress: "confirm", note: "Listened exactly to the completion threshold — counted as listened" }),
  c5Att({ code: "GRP-BARG-MIL-01-P09", ordinal: 1, scheduledAt: "2026-12-24T16:00:00+03:00", sentAt: "2026-12-24T16:16:00+03:00", connectedAt: "2026-12-24T16:16:00+03:00", endedAt: "2026-12-24T16:17:00+03:00", status: "connected", duration: 33, keypress: "confirm" }),
  c5Att({ code: "GRP-BARG-MIL-01-P10", ordinal: 1, scheduledAt: "2026-12-25T16:00:00+03:00", sentAt: "2026-12-25T16:02:00+03:00", endedAt: "2026-12-25T16:03:00+03:00", status: "no-answer", failure: "No answer" }),
  c5Att({ code: "GRP-BARG-MIL-01-P10", ordinal: 2, scheduledAt: "2026-12-26T16:00:00+03:00", sentAt: "2026-12-26T16:08:00+03:00", endedAt: "2026-12-26T16:09:00+03:00", status: "no-answer", failure: "No answer after 2 attempts — max retries reached" }),
  c5Att({ code: "GRP-BARG-MIL-01-P11", ordinal: 1, scheduledAt: "2026-12-25T16:00:00+03:00", sentAt: "2026-12-25T16:11:00+03:00", connectedAt: "2026-12-25T16:11:00+03:00", endedAt: "2026-12-25T16:12:00+03:00", status: "connected", duration: 36, keypress: "confirm" }),
  c5Att({ code: "GRP-BARG-MIL-01-P12", ordinal: 1, scheduledAt: "2026-12-26T16:00:00+03:00", sentAt: "2026-12-26T16:14:00+03:00", connectedAt: "2026-12-26T16:14:00+03:00", endedAt: "2026-12-26T16:15:00+03:00", status: "connected", duration: 42, keypress: "replay", note: "Full message plus replay request" }),
  c5Att({ code: "GRP-BARG-MIL-01-P13", ordinal: 1, scheduledAt: "2026-12-26T16:00:00+03:00", sentAt: "2026-12-26T16:20:00+03:00", endedAt: "2026-12-26T16:20:00+03:00", status: "busy", failure: "Line busy" }),
  c5Att({ code: "GRP-BARG-MIL-01-P13", ordinal: 2, scheduledAt: "2026-12-27T16:00:00+03:00", sentAt: "2026-12-27T16:12:00+03:00", endedAt: "2026-12-27T16:13:00+03:00", status: "no-answer", failure: "No answer after 2 attempts — max retries reached" }),
  c5Att({ code: "GRP-BARG-MIL-01-P14", ordinal: 1, scheduledAt: "2026-12-27T16:00:00+03:00", sentAt: "2026-12-27T16:17:00+03:00", endedAt: "2026-12-27T16:18:00+03:00", status: "no-answer", failure: "No answer" }),
  c5Att({ code: "GRP-BARG-MIL-01-P15", ordinal: 1, scheduledAt: "2026-12-25T16:00:00+03:00", sentAt: "2026-12-25T16:19:00+03:00", endedAt: "2026-12-25T16:20:00+03:00", status: "no-answer", failure: "No answer" }),
  c5Att({ code: "GRP-BARG-MIL-01-P15", ordinal: 2, scheduledAt: "2026-12-27T17:30:00+03:00", status: "stopped", note: "Retry cancelled before send — consent withdrawn via facilitator register 27 Dec" }),
  c5Att({ code: "GRP-BARG-MIL-01-P16", ordinal: 1, scheduledAt: "2026-12-28T16:00:00+03:00", sentAt: "2026-12-28T16:06:00+03:00", connectedAt: "2026-12-28T16:06:00+03:00", endedAt: "2026-12-28T16:07:00+03:00", status: "connected", duration: 28, keypress: "confirm" }),
];
/* ------------------------------------------------------------------ */
/* Lookups                                                             */
/* ------------------------------------------------------------------ */

export function getCampaign(id: string): IvrCampaign | undefined {
  return CAMPAIGNS.find((c) => c.id === id);
}

export function eligibilityFor(campaignId: string): EligibilityRecord[] {
  return ELIGIBILITY.filter((r) => r.campaignId === campaignId);
}

export function attemptsFor(campaignId: string): IvrAttempt[] {
  return ATTEMPTS.filter((a) => a.campaignId === campaignId);
}

export function triggerRuleLabel(triggerRuleId: string): string {
  return TRIGGER_RULES.find((t) => t.id === triggerRuleId)?.label ?? triggerRuleId;
}

export function optOutPolicyLabel(optOutPolicyId: string): string {
  return OPT_OUT_POLICIES.find((p) => p.id === optOutPolicyId)?.label ?? optOutPolicyId;
}

export function getAudioAsset(id: string): AudioAsset | undefined {
  return AUDIO_ASSETS.find((a) => a.id === id);
}

/* ------------------------------------------------------------------ */
/* Display helpers                                                     */
/* ------------------------------------------------------------------ */

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** "20 Dec 2026" */
export function fmtDate(iso: string): string {
  return `${iso.slice(8, 10)} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
}

/** "16:04" */
export function fmtTime(iso: string): string {
  return iso.slice(11, 16);
}

/** "20 Dec 2026, 16:04" */
export function fmtDateTime(iso: string): string {
  return `${fmtDate(iso)}, ${fmtTime(iso)}`;
}

/** "20 Dec, 16:04" */
export function fmtDayTime(iso: string): string {
  return `${iso.slice(8, 10)} ${MONTHS[Number(iso.slice(5, 7)) - 1]}, ${fmtTime(iso)}`;
}

/** "41 sec" · "1 min 12 sec" · "—" when not reported. */
export function fmtDuration(sec: number | null): string {
  if (sec === null) return "—";
  if (sec < 60) return `${sec} sec`;
  const min = Math.floor(sec / 60);
  const rest = sec % 60;
  return rest === 0 ? `${min} min` : `${min} min ${rest} sec`;
}

export const PROVIDER_STATUS_LABELS: Record<ProviderStatus, string> = {
  queued: "Queued at provider",
  connected: "Connected",
  "no-answer": "No answer",
  busy: "Line busy",
  "invalid-number": "Invalid number",
  "provider-error": "Provider error",
  unknown: "Unknown — callback missing",
  stopped: "Stopped before send",
};

export const KEYPRESS_LABELS: Record<KeypressOutcome, string> = {
  none: "—",
  confirm: "Confirmed (1)",
  replay: "Replay (0)",
  "opt-out": "Opt-out (9)",
};

export type AttemptDisplayStatus =
  | "Queued"
  | "Complete"
  | "Partial"
  | "Retry due"
  | "Failed"
  | "Unknown"
  | "Stopped";

/** Attempt-level display status (design chips; brief §11). */
export function attemptDisplayStatus(
  a: Pick<IvrAttempt, "providerStatus" | "attemptOrdinal" | "durationListenedSec">,
  retryMax: number,
): AttemptDisplayStatus {
  switch (a.providerStatus) {
    case "queued":
      return "Queued";
    case "unknown":
      return "Unknown";
    case "stopped":
      return "Stopped";
    case "connected":
      return (a.durationListenedSec ?? 0) >= LISTEN_THRESHOLD_SEC
        ? "Complete"
        : "Partial";
    case "invalid-number":
    case "provider-error":
      return "Failed";
    case "no-answer":
    case "busy":
      return a.attemptOrdinal >= retryMax ? "Failed" : "Retry due";
  }
}

/* ------------------------------------------------------------------ */
/* KPI computation (pure; runs on server and in the dashboard client) */
/* ------------------------------------------------------------------ */

export const EMPTY_KPIS: IvrKpis = {
  milestoneSynced: 0,
  eligible: 0,
  queued: 0,
  attempted: 0,
  answered: 0,
  completed: 0,
  failed: 0,
  optedOut: 0,
  noConsent: 0,
  retriesDue: 0,
  unknownCallbacks: 0,
  withdrawnAttempted: 0,
  attemptRows: 0,
  hasData: false,
};

/**
 * Merged KPI snapshot for a set of campaigns. Unique-code counts are
 * computed over the merged record set, never summed per campaign (the same
 * participant may progress through several module campaigns). A person's
 * "latest dialled attempt" is the highest attempt ordinal, with fixture
 * order as the stable tie-break; per-campaign views are exact.
 */
export function computeKpis(
  records: KpiRecord[],
  attempts: KpiAttempt[],
  retryMaxByCampaign: Record<string, number>,
  campaignIds: string[],
): IvrKpis {
  const scope = new Set(campaignIds);
  const recs = records.filter((r) => scope.has(r.campaignId));
  const atts = attempts.filter((a) => scope.has(a.campaignId));
  if (recs.length === 0 && atts.length === 0) return { ...EMPTY_KPIS };

  const consentedByCode = new Set(
    recs.filter((r) => r.consentState === "consented").map((r) => r.participantCode),
  );
  const withdrawnByCode = new Set(
    recs.filter((r) => r.consentState === "withdrawn").map((r) => r.participantCode),
  );

  const dialled = atts.filter((a) => a.sentAt !== null);
  const latestDialledByCode = new Map<string, KpiAttempt>();
  for (const a of dialled) {
    const prev = latestDialledByCode.get(a.participantCode);
    if (!prev || a.attemptOrdinal > prev.attemptOrdinal) {
      latestDialledByCode.set(a.participantCode, a);
    }
  }

  const attemptedCodes = latestDialledByCode.size;
  let answered = 0;
  let completed = 0;
  let failed = 0;
  let retriesDue = 0;
  const retryMaxOf = (a: KpiAttempt) => retryMaxByCampaign[a.campaignId] ?? 2;
  for (const [code, latest] of latestDialledByCode) {
    if (latest.providerStatus === "connected") {
      answered += 1;
      // Completed: any dialled attempt for the code reached the threshold.
      const best = dialled
        .filter((a) => a.participantCode === code)
        .reduce((m, a) => Math.max(m, a.durationListenedSec ?? 0), 0);
      if (best >= LISTEN_THRESHOLD_SEC) completed += 1;
    } else {
      const status = attemptDisplayStatus(latest, retryMaxOf(latest));
      if (status === "Failed") failed += 1;
      if (status === "Retry due" && !withdrawnByCode.has(code)) retriesDue += 1;
    }
  }

  let withdrawnAttempted = 0;
  for (const code of latestDialledByCode.keys()) {
    if (withdrawnByCode.has(code)) withdrawnAttempted += 1;
  }

  return {
    milestoneSynced: new Set(recs.map((r) => r.participantCode)).size,
    eligible: consentedByCode.size,
    queued: atts.filter((a) => a.providerStatus === "queued").length,
    attempted: attemptedCodes,
    answered,
    completed,
    failed,
    optedOut: withdrawnByCode.size,
    noConsent: new Set(
      recs.filter((r) => r.consentState === "none").map((r) => r.participantCode),
    ).size,
    retriesDue,
    unknownCallbacks: atts.filter((a) => a.providerStatus === "unknown").length,
    withdrawnAttempted,
    attemptRows: atts.length,
    hasData: recs.length > 0,
  };
}

/** Convenience: server-side KPI snapshot for a single campaign. */
export function campaignKpis(campaignId: string): IvrKpis {
  const retryMaxByCampaign: Record<string, number> = {};
  for (const c of CAMPAIGNS) retryMaxByCampaign[c.id] = c.retryMax;
  const records: KpiRecord[] = ELIGIBILITY.map((r) => ({
    campaignId: r.campaignId,
    participantCode: r.participantCode,
    consentState: r.consentState,
  }));
  const attempts: KpiAttempt[] = ATTEMPTS.map((a) => ({
    campaignId: a.campaignId,
    participantCode: a.participantCode,
    attemptOrdinal: a.attemptOrdinal,
    sentAt: a.sentAt,
    providerStatus: a.providerStatus,
    durationListenedSec: a.durationListenedSec,
  }));
  return computeKpis(records, attempts, retryMaxByCampaign, [campaignId]);
}

/* ------------------------------------------------------------------ */
/* Record dispatch state (eligibility view)                            */
/* ------------------------------------------------------------------ */

export interface DispatchStateView {
  label: string;
  tone: "teal" | "amber" | "rose" | "sky" | "gray";
  note?: string;
}

/** Current dispatch state of one eligible record (consent-aware). */
export function recordDispatchState(
  record: EligibilityRecord,
  campaign: IvrCampaign,
): DispatchStateView {
  if (record.consentState === "none") {
    return {
      label: "Not callable",
      tone: "gray",
      note: "No consent record — do not dispatch",
    };
  }
  if (record.consentState === "withdrawn") {
    return {
      label: "Stopped — future calls stopped",
      tone: "rose",
      note: `Withdrawn ${fmtDate(record.withdrawnAt ?? record.milestoneSyncedAt)} · ${record.withdrawalChannel}`,
    };
  }
  const rows = ATTEMPTS.filter(
    (a) => a.campaignId === record.campaignId && a.participantCode === record.participantCode,
  );
  const dialled = rows.filter((a) => a.sentAt !== null);
  const paused = campaign.gates.pause.paused;
  if (dialled.length === 0) {
    if (rows.some((a) => a.providerStatus === "queued")) {
      return {
        label: paused ? "Queued — held (paused)" : "Queued at provider",
        tone: "sky",
        note: "Queued is not dialled",
      };
    }
    if (rows.some((a) => a.providerStatus === "stopped")) {
      return { label: "Stopped before send", tone: "rose" };
    }
    return {
      label: paused ? "Held — campaign paused" : "Awaiting dispatch",
      tone: "gray",
    };
  }
  const latest = dialled.reduce((m, a) =>
    a.attemptOrdinal > m.attemptOrdinal ? a : m,
  );
  const status = attemptDisplayStatus(latest, campaign.retryMax);
  if (status === "Complete") {
    return { label: "Completed — listen ≥ threshold", tone: "teal" };
  }
  if (status === "Partial") {
    return { label: "Partial listen", tone: "amber", note: "Below listen threshold" };
  }
  if (rows.some((a) => a.providerStatus === "unknown")) {
    return {
      label: "Awaiting provider callback",
      tone: "sky",
      note: "Unknown is not failed — reconcile",
    };
  }
  if (status === "Retry due") {
    return {
      label: paused ? "Retry due (held — paused)" : "Retry due",
      tone: "amber",
      note: `Retry ${latest.attemptOrdinal + 1} of ${campaign.retryMax} · confirm consent at dispatch`,
    };
  }
  if (status === "Failed") {
    return { label: "Failed — no further attempts", tone: "rose", note: latest.failureReason ?? undefined };
  }
  return { label: "Attempted", tone: "sky" };
}

/* ------------------------------------------------------------------ */
/* Exceptions (brief §13 IVR exceptions — hold dispatch and reconcile) */
/* ------------------------------------------------------------------ */

/** Hours before the as-of stamp at which a missing callback escalates. */
const UNKNOWN_ESCALATION_HOURS = 48;

function hoursBefore(iso: string): number {
  const asOf = Date.parse(DEMO_AS_OF);
  return (asOf - Date.parse(iso)) / 3_600_000;
}

/** Deterministic exception list for one campaign, derived from records. */
export function campaignExceptions(campaignId: string): IvrException[] {
  const campaign = getCampaign(campaignId);
  if (!campaign) return [];
  const records = eligibilityFor(campaignId);
  const attempts = attemptsFor(campaignId);
  const out: IvrException[] = [];
  let seq = 0;
  const push = (e: Omit<IvrException, "id" | "campaignId">) => {
    out.push({ ...e, id: `${campaignId}-EX-${String(++seq).padStart(2, "0")}`, campaignId });
  };

  for (const a of attempts) {
    if (a.providerStatus === "unknown") {
      const overdue = hoursBefore(a.sentAt ?? DEMO_AS_OF);
      push({
        type: "Provider callback missing",
        severity: overdue > UNKNOWN_ESCALATION_HOURS ? "critical" : "warning",
        record: a.participantCode,
        attemptId: a.attemptId,
        detail: `Attempt ${a.attemptId} dispatched ${fmtDayTime(a.sentAt ?? DEMO_AS_OF)} — no provider outcome callback. Unknown is not failed.`,
        action: "Reconcile with the provider; hold retries for this record until the outcome is confirmed.",
        status: "open",
      });
    }
    if (a.providerStatus === "invalid-number") {
      push({
        type: "Invalid phone flagged",
        severity: "warning",
        record: a.participantCode,
        attemptId: a.attemptId,
        detail: `Provider flagged the linked number as unreachable or invalid for ${a.participantCode}.`,
        action: "Hold dispatch for this record; reconcile the contact with the field team. Number stays masked.",
        status: "open",
      });
    }
    if (a.providerStatus === "provider-error") {
      push({
        type: "Provider send failure",
        severity: "critical",
        record: a.participantCode,
        attemptId: a.attemptId,
        detail: `Provider error at send for attempt ${a.attemptId} (${a.failureReason ?? "unspecified"}).`,
        action: "Raise a technical ticket with the provider; reconcile before any retry. Attempt not billable.",
        status: "open",
      });
    }
    if (a.providerStatus === "stopped") {
      push({
        type: "Opt-out conflict",
        severity: "info",
        record: a.participantCode,
        attemptId: a.attemptId,
        detail: `Scheduled retry ${a.attemptId} was cancelled before send — consent withdrawn. Withdrawal stops future calls.`,
        action: "Resolved: record removed from the queue; no learning penalty. Sync pending withdrawals promptly.",
        status: "resolved",
      });
    }
  }

  for (const r of records) {
    if (r.consentState === "none") {
      push({
        type: "Consent record missing",
        severity: "warning",
        record: r.participantCode,
        detail: `Milestone synced ${fmtDate(r.milestoneSyncedAt)} but no consent record on the server. ${r.consentNote ?? ""}`.trim(),
        action:
          "Verify consent with the field team; not callable until a consent record syncs. Registration ≠ IVR consent.",
        status: "open",
      });
    }
  }

  // Shared household phone (duplicate call risk) — flagged, not rejected (§04).
  const byHash = new Map<string, string[]>();
  for (const r of records) {
    if (r.consentState === "consented" && r.msisdnHash) {
      const list = byHash.get(r.msisdnHash) ?? [];
      list.push(r.participantCode);
      byHash.set(r.msisdnHash, list);
    }
  }
  for (const [hash, codes] of byHash) {
    if (codes.length > 1) {
      push({
        type: "Shared household phone",
        severity: "warning",
        record: codes.join(", "),
        detail: `${codes.length} eligible records share one household phone (hash ${hash}). A shared phone may be answered by another household member.`,
        action: "Dedupe calls within the window; treat connected or listened calls as delivery indicators, not verified comprehension.",
        status: "open",
      });
    }
  }

  // Max retries reached — informational follow-up (§13 excessive retries).
  const failedCodes = new Set<string>();
  for (const a of attempts) {
    if (a.sentAt !== null && attemptDisplayStatus(a, campaign.retryMax) === "Failed") {
      failedCodes.add(a.participantCode);
    }
  }
  for (const code of failedCodes) {
    const rows = attempts.filter((a) => a.participantCode === code);
    const failedRows = rows.filter(
      (a) => a.sentAt !== null && attemptDisplayStatus(a, campaign.retryMax) === "Failed",
    );
    const last = failedRows[failedRows.length - 1];
    push({
      type: "Maximum retries reached",
      severity: "warning",
      record: code,
      attemptId: last?.attemptId,
      detail: `No successful connection for ${code} — ${last?.failureReason ?? "max retries reached"}.`,
      action: "No further attempts. Optional field-team follow-up; do not call again.",
      status: "open",
    });
  }

  // Retries due (scheduled, consent still valid).
  for (const r of records) {
    if (r.consentState !== "consented") continue;
    const rows = attempts.filter((a) => a.participantCode === r.participantCode);
    const dialled = rows.filter((a) => a.sentAt !== null);
    if (dialled.length === 0) continue;
    const latest = dialled.reduce((m, a) => (a.attemptOrdinal > m.attemptOrdinal ? a : m));
    if (attemptDisplayStatus(latest, campaign.retryMax) === "Retry due") {
      const held = campaign.gates.pause.paused;
      push({
        type: "Retry due",
        severity: held ? "warning" : "info",
        record: r.participantCode,
        attemptId: latest.attemptId,
        detail: `Retry ${latest.attemptOrdinal + 1} of ${campaign.retryMax} permitted for ${r.participantCode}${held ? " — held while the campaign is paused" : ""}.`,
        action:
          "Confirm consent validity and the approved contact window at dispatch; withdrawal stops future calls.",
        status: held ? "acknowledged" : "open",
      });
    }
  }

  // Operational pause.
  if (campaign.gates.pause.paused) {
    push({
      type: "Campaign paused",
      severity: "warning",
      detail: `Dispatch paused ${fmtDateTime(campaign.gates.pause.pausedAt ?? DEMO_AS_OF)}. ${campaign.gates.pause.reason ?? ""}`.trim(),
      action: "Reconcile provider callbacks before resuming; retries held; consent respected.",
      status: "acknowledged",
    });
  }

  const rank: Record<ExceptionSeverity, number> = { critical: 0, warning: 1, info: 2 };
  return out.sort((a, b) => rank[a.severity] - rank[b.severity]);
}
