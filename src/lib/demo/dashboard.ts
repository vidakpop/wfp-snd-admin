/**
 * Dashboard demo fixtures (WFP-35) — deterministic synthetic data.
 *
 * Every number here is illustrative demo data consistent with the Admin
 * Portal UI/UX walkthrough ("17/20 synced is an illustrative example, not
 * actual programme data. Missing sync does not mean no learning."). No real
 * participant records, names or phone numbers are included: participant
 * cohorts are referenced by group codes only and any phone-like value is
 * masked (+254 7XX XXX XXX).
 *
 * Semantics of the fact rows (admin brief §02, §08, §10):
 * - One module fact = one group's delivery of one module inside the
 *   reporting period, with participant-distinct funnel counts. Household
 *   modules unlock monthly, so in a one-month window each household
 *   participant engages at most one module — module-level sums therefore
 *   line up with distinct active codes for the demo window.
 * - `week` is the week of the period the activity was received in
 *   (1: 28 Nov–4 Dec · 2: 5–11 Dec · 3: 12–18 Dec · 4: 19–28 Dec 2026).
 * - Counts are already de-duplicated server-side aggregates (the sync layer
 *   deduplicates by event_id); pending/unknown is modelled by absent rows,
 *   never by zeros.
 */

import {
  COMMUNITY_NAMES,
  DEVICES,
  DEVICE_IDS,
  FACILITATOR_IDS,
  communityName,
  daysSinceSync,
  facilitatorById,
  groupById,
} from "./registry";
import { GROUP_SESSIONS } from "./analytics";
import { ATTEMPTS } from "./ivr";
import type { IvrAttempt } from "./ivr";

/* ------------------------------------------------------------------ types */

export type AudienceCode = "MIL" | "HUSBAND" | "PBW";
export type PathwayCode = "household-pbw" | "group-mil" | "group-husband";
export type DeliveryMode = "self-guided" | "facilitator-guided";
export type Week = 1 | 2 | 3 | 4;
export type OpsCategory = "sync" | "content" | "ivr" | "imports";
export type OpsSeverity = "critical" | "warning" | "info";

/** Learning/delivery aggregates for one group × module slice. */
export interface ModuleFact {
  group: string;
  community: string;
  audience: AudienceCode;
  pathway: PathwayCode;
  deliveryMode: DeliveryMode;
  module: string;
  language: string;
  /** Content version actually viewed (brief §07 — never recalculated). */
  contentVersion: string;
  facilitator: string;
  device: string;
  week: Week;
  assigned: number;
  started: number;
  videoViewed: number;
  questionsAnswered: number;
  completed: number;
  firstTotal: number;
  firstCorrect: number;
  activeMinutes: number;
  replays: number;
  skips: number;
  /** Facilitator-guided rows only; 0 for self-guided modules. */
  sessionsPlanned: number;
  sessionsDelivered: number;
}

/** Facilitator tablet fleet (the 20 assigned devices the sync KPI covers). */
export interface DeviceFact {
  code: string;
  custodian: string;
  community: string;
  group: string | null;
  audience: AudienceCode;
  pathway: PathwayCode;
  language: string;
  installedVersion: string;
  lastSyncDaysAgo: number;
}

/** IVR campaign delivery aggregate (jingle reinforcement, brief §11). */
export interface IvrFact {
  campaign: string;
  community: string;
  group: string;
  audience: AudienceCode;
  pathway: PathwayCode;
  module: string;
  language: string;
  contentVersion: string;
  facilitator: string;
  week: Week;
  eligible: number;
  answered: number;
}

/** Operational exception surfaced on the dashboard follow-up list. */
export interface OpsItem {
  id: string;
  category: OpsCategory;
  severity: OpsSeverity;
  title: string;
  detail: string;
  stamp: string;
  href: string;
  /** Scope dimensions — absent when the exception is not scoped to them. */
  community?: string;
  device?: string;
  facilitator?: string;
  module?: string;
  audience?: AudienceCode;
}

export interface Catalog {
  communities: string[];
  audienceLabels: Record<AudienceCode, string>;
  pathwayLabels: Record<PathwayCode, string>;
  languageLabels: Record<string, string>;
  modules: string[];
  facilitators: string[];
  devices: string[];
  contentVersions: string[];
  dateRanges: string[];
}

export interface DashboardDemoData {
  period: { label: string; weekLabels: Record<Week, string> };
  asOf: string;
  lastSyncNote: string;
  moduleFacts: ModuleFact[];
  deviceFacts: DeviceFact[];
  ivrFacts: IvrFact[];
  opsItems: OpsItem[];
  catalog: Catalog;
}

/* -------------------------------------------------------------- catalogue */

const pad = (n: number) => String(n).padStart(2, "0");
const range = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, i) => `${prefix}${pad(i + 1)}`);

const COMMUNITIES = [...COMMUNITY_NAMES];

const AUDIENCE_LABELS: Record<AudienceCode, string> = {
  MIL: "Mothers-in-law (MIL)",
  HUSBAND: "Husbands (HUSBAND)",
  PBW: "Pregnant & breastfeeding women (PBW)",
};

const PATHWAY_LABELS: Record<PathwayCode, string> = {
  "household-pbw": "Household self-guided (PBW)",
  "group-mil": "Group — mothers-in-law",
  "group-husband": "Group — husbands",
};

const LANGUAGE_LABELS: Record<string, string> = {
  samburu: "Samburu (samburu)",
  sw: "Kiswahili (sw)",
  turkana: "Turkana (turkana)",
  maasai: "Maa (maasai)",
  en: "English (en)",
};

/* Filter catalogues derive from the registry — no invented ids (WFP-35 fix:
 * options must match the ids used in the fact rows, e.g. FAC-001 not FAC-01). */
const MODULES = [...range("MIL", 6), ...range("HUSB", 6), ...range("PBW", 12)];
const FACILITATORS = [...FACILITATOR_IDS];
const DEVICES_LIST = [...DEVICE_IDS];
const CONTENT_VERSIONS = ["v1.0.0", "v1.1.0"];
const DATE_RANGES = ["28 Nov – 28 Dec 2026", "Last 14 days", "Last 7 days"];

export type FilterKey =
  | "dateRange"
  | "community"
  | "audience"
  | "pathway"
  | "module"
  | "language"
  | "facilitator"
  | "device"
  | "contentVersion";

/** Select options for the dashboard filter bar ("All …" = no restriction). */
export const FILTER_OPTIONS: Record<FilterKey, string[]> = {
  dateRange: DATE_RANGES,
  community: ["All communities", ...COMMUNITIES],
  audience: ["All audiences", ...Object.values(AUDIENCE_LABELS)],
  pathway: ["All pathways", ...Object.values(PATHWAY_LABELS)],
  module: ["All modules", ...MODULES],
  language: ["All languages", ...Object.values(LANGUAGE_LABELS)],
  facilitator: ["All facilitators", ...FACILITATORS],
  device: ["All devices", ...DEVICES_LIST],
  contentVersion: ["All versions", ...CONTENT_VERSIONS],
};

/* ------------------------------------------------------------ module facts */

/** Session counts per facilitator-guided group, derived from the analytics
 * GROUP_SESSIONS fixture (itself derived from facilitators.ts — the session
 * facts owner). Sums across group rows: 14 delivered of 25 planned. */
const sessionCounts = new Map<string, { sessionsPlanned: number; sessionsDelivered: number }>();
for (const row of GROUP_SESSIONS) {
  const c = sessionCounts.get(row.groupId) ?? { sessionsPlanned: 0, sessionsDelivered: 0 };
  c.sessionsPlanned += 1;
  if (row.status === "delivered") c.sessionsDelivered += 1;
  sessionCounts.set(row.groupId, c);
}
const sessionFact = (groupId: string): { sessionsPlanned: number; sessionsDelivered: number } =>
  sessionCounts.get(groupId) ?? { sessionsPlanned: 0, sessionsDelivered: 0 };

/**
 * Household rows mirror analytics.ts REACH_ROWS exactly (assigned/started/
 * completed per canonical PBW cohort; sums 200/144/112 → the "participants
 * reached 144/200" and "modules completed 112/144" KPIs). Group rows carry
 * the facilitator-guided funnel; their session counts derive from
 * GROUP_SESSIONS. firstTotal/firstCorrect across all rows sum to 1072/731
 * ≈ 68% — the "first-attempt accuracy" KPI.
 */
const MODULE_FACTS: ModuleFact[] = [
  // Household self-guided (PBW) — registry target modules per cohort
  {
    group: "GRP-SMBC-PBW-03", community: "Maralal Central", audience: "PBW",
    pathway: "household-pbw", deliveryMode: "self-guided", module: "PBW05",
    language: "samburu", contentVersion: "v1.0.0", facilitator: "FAC-001",
    device: "TAB-SMB-H-001", week: 2,
    assigned: 80, started: 66, videoViewed: 62, questionsAnswered: 59, completed: 51,
    firstTotal: 240, firstCorrect: 163, activeMinutes: 1180, replays: 26, skips: 18,
    sessionsPlanned: 0, sessionsDelivered: 0,
  },
  {
    group: "GRP-SGTM-PBW-01", community: "Suguta Marmar", audience: "PBW",
    pathway: "household-pbw", deliveryMode: "self-guided", module: "PBW04",
    language: "sw", contentVersion: "v1.1.0", facilitator: "FAC-009",
    device: "TAB-SMB-H-005", week: 3,
    assigned: 50, started: 42, videoViewed: 39, questionsAnswered: 37, completed: 33,
    firstTotal: 150, firstCorrect: 102, activeMinutes: 740, replays: 17, skips: 12,
    sessionsPlanned: 0, sessionsDelivered: 0,
  },
  {
    group: "GRP-ANGN-PBW-02", community: "Angata Nanyukie", audience: "PBW",
    pathway: "household-pbw", deliveryMode: "self-guided", module: "PBW03",
    language: "samburu", contentVersion: "v1.0.0", facilitator: "FAC-006",
    device: "TAB-SMB-H-008", week: 3,
    assigned: 40, started: 32, videoViewed: 30, questionsAnswered: 28, completed: 25,
    firstTotal: 110, firstCorrect: 75, activeMinutes: 580, replays: 13, skips: 9,
    sessionsPlanned: 0, sessionsDelivered: 0,
  },
  {
    group: "GRP-ARCP-PBW-01", community: "Archer's Post", audience: "PBW",
    pathway: "household-pbw", deliveryMode: "self-guided", module: "PBW02",
    language: "samburu", contentVersion: "v1.0.0", facilitator: "FAC-008",
    device: "TAB-SMB-C-008", week: 4,
    assigned: 30, started: 4, videoViewed: 4, questionsAnswered: 4, completed: 3,
    firstTotal: 10, firstCorrect: 7, activeMinutes: 72, replays: 2, skips: 1,
    sessionsPlanned: 0, sessionsDelivered: 0,
  },
  // Facilitator-guided group pathways — sessions derive from GROUP_SESSIONS
  {
    group: "GRP-SMBC-MIL-01", community: "Maralal Central", audience: "MIL",
    pathway: "group-mil", deliveryMode: "facilitator-guided", module: "MIL04",
    language: "samburu", contentVersion: "v1.0.0", facilitator: "FAC-001",
    device: "TAB-SMB-C-001", week: 3,
    assigned: 18, started: 17, videoViewed: 16, questionsAnswered: 15, completed: 14,
    firstTotal: 130, firstCorrect: 89, activeMinutes: 312, replays: 11, skips: 4,
    ...sessionFact("GRP-SMBC-MIL-01"),
  },
  {
    group: "GRP-SMBC-HUSB-01", community: "Maralal Central", audience: "HUSBAND",
    pathway: "group-husband", deliveryMode: "facilitator-guided", module: "HUSB02",
    language: "samburu", contentVersion: "v1.0.0", facilitator: "FAC-002",
    device: "TAB-SMB-C-002", week: 3,
    assigned: 17, started: 16, videoViewed: 15, questionsAnswered: 14, completed: 13,
    firstTotal: 100, firstCorrect: 69, activeMinutes: 224, replays: 6, skips: 5,
    ...sessionFact("GRP-SMBC-HUSB-01"),
  },
  {
    group: "GRP-SGTM-MIL-01", community: "Suguta Marmar", audience: "MIL",
    pathway: "group-mil", deliveryMode: "facilitator-guided", module: "MIL01",
    language: "samburu", contentVersion: "v1.0.0", facilitator: "FAC-003",
    device: "TAB-SMB-C-003", week: 4,
    assigned: 16, started: 15, videoViewed: 14, questionsAnswered: 13, completed: 12,
    firstTotal: 48, firstCorrect: 33, activeMinutes: 190, replays: 6, skips: 3,
    ...sessionFact("GRP-SGTM-MIL-01"),
  },
  {
    group: "GRP-ANGN-HUSB-01", community: "Angata Nanyukie", audience: "HUSBAND",
    pathway: "group-husband", deliveryMode: "facilitator-guided", module: "HUSB01",
    language: "samburu", contentVersion: "v1.0.0", facilitator: "FAC-005",
    device: "TAB-SMB-C-005", week: 4,
    assigned: 15, started: 14, videoViewed: 13, questionsAnswered: 12, completed: 11,
    firstTotal: 56, firstCorrect: 38, activeMinutes: 175, replays: 5, skips: 3,
    ...sessionFact("GRP-ANGN-HUSB-01"),
  },
  {
    group: "GRP-BARG-MIL-01", community: "Baragoi", audience: "MIL",
    pathway: "group-mil", deliveryMode: "facilitator-guided", module: "MIL01",
    language: "turkana", contentVersion: "v1.0.0", facilitator: "FAC-007",
    device: "TAB-SMB-C-007", week: 4,
    assigned: 19, started: 18, videoViewed: 17, questionsAnswered: 16, completed: 15,
    firstTotal: 72, firstCorrect: 49, activeMinutes: 210, replays: 7, skips: 4,
    ...sessionFact("GRP-BARG-MIL-01"),
  },
  {
    group: "GRP-BARG-HUSB-01", community: "Baragoi", audience: "HUSBAND",
    pathway: "group-husband", deliveryMode: "facilitator-guided", module: "HUSB02",
    language: "samburu", contentVersion: "v1.0.0", facilitator: "FAC-007",
    device: "TAB-SMB-C-007", week: 3,
    assigned: 14, started: 13, videoViewed: 12, questionsAnswered: 11, completed: 10,
    firstTotal: 88, firstCorrect: 60, activeMinutes: 200, replays: 6, skips: 3,
    ...sessionFact("GRP-BARG-HUSB-01"),
  },
  {
    group: "GRP-ARCP-MIL-01", community: "Archer's Post", audience: "MIL",
    pathway: "group-mil", deliveryMode: "facilitator-guided", module: "MIL03",
    language: "samburu", contentVersion: "v1.0.0", facilitator: "FAC-008",
    device: "TAB-SMB-C-008", week: 4,
    assigned: 13, started: 12, videoViewed: 11, questionsAnswered: 10, completed: 9,
    firstTotal: 68, firstCorrect: 46, activeMinutes: 165, replays: 5, skips: 2,
    ...sessionFact("GRP-ARCP-MIL-01"),
  },
];

/* ----------------------------------------------------------- device facts */

/** Never-synced sentinel for the sync-window comparison (H-010). */
const NEVER_SYNCED_DAYS = 999;

/** Device facts derive from the registry fleet (devices.ts owns device facts):
 * 20 devices = TAB-SMB-C-001…010 + TAB-SMB-H-001…010. lastSyncDaysAgo uses the
 * registry's daysSinceSync, so the "devices synced" KPI (≤ window) is a true
 * count: 17 of 20 — only TAB-SMB-C-010 (38d), TAB-SMB-H-009 (35d) and
 * TAB-SMB-H-010 (never) fall outside the 30-day window. */
function deriveDeviceFacts(): DeviceFact[] {
  return DEVICES.map((d) => {
    const assignment = d.assignments[0];
    const audience: AudienceCode = assignment?.audience ?? "MIL";
    const pathway: PathwayCode =
      audience === "PBW" ? "household-pbw" : audience === "MIL" ? "group-mil" : "group-husband";
    const fac = d.custodian_kind === "facilitator" && d.custodian_code ? facilitatorById(d.custodian_code) : undefined;
    return {
      code: d.device_id,
      custodian: d.custodian_code ?? "Unassigned (hub spare)",
      community: communityName(d.community_id),
      group: assignment?.group_id ?? null,
      audience,
      pathway,
      language: fac?.languages[0] ?? "samburu",
      installedVersion: d.app_version ?? "—",
      lastSyncDaysAgo: daysSinceSync(d.last_successful_sync) ?? NEVER_SYNCED_DAYS,
    };
  });
}

const DEVICE_FACTS: DeviceFact[] = deriveDeviceFacts();

/* --------------------------------------------------------------- IVR facts */

/** Group-scoped IVR aggregates. eligible/answered are derived from the ivr
 * fixture's ATTEMPTS (latest dialled attempt per participant code — the same
 * merge ivr.ts computeKpis applies): MIL-01 17/13, SGTM-MIL-01 15/11,
 * ARCP-MIL-01 12/8, BARG-MIL-01 16/10 → 42 answered of 60 attempted. */
const IVR_GROUP_SCOPES: { group: string; campaign: string; module: string; language: string; week: Week }[] = [
  { group: "GRP-SMBC-MIL-01", campaign: "IVR-MIL02-SAM-01 + IVR-MIL04-SAM-01 (paused)", module: "MIL02", language: "samburu", week: 3 },
  { group: "GRP-SGTM-MIL-01", campaign: "IVR-MIL01-SAM-01", module: "MIL01", language: "samburu", week: 4 },
  { group: "GRP-ARCP-MIL-01", campaign: "IVR-MIL02-SW-01", module: "MIL02", language: "sw", week: 3 },
  { group: "GRP-BARG-MIL-01", campaign: "IVR-MIL01-SAM-01", module: "MIL01", language: "samburu", week: 4 },
];

/** Community + current facilitator for a registry group. */
function groupMeta(groupId: string): { community: string; facilitator: string } {
  const g = groupById(groupId);
  return {
    community: g ? communityName(g.community_id) : "",
    facilitator: g?.facilitator_id ?? "—",
  };
}

function deriveIvrFacts(): IvrFact[] {
  return IVR_GROUP_SCOPES.map((sc) => {
    const group = groupMeta(sc.group);
    const latest = new Map<string, IvrAttempt>();
    for (const a of ATTEMPTS) {
      if (a.sentAt === null) continue;
      if (!a.participantCode.startsWith(`${sc.group}-P`)) continue;
      const prev = latest.get(a.participantCode);
      if (!prev || a.attemptOrdinal > prev.attemptOrdinal) latest.set(a.participantCode, a);
    }
    let answered = 0;
    for (const a of latest.values()) if (a.providerStatus === "connected") answered += 1;
    return {
      campaign: sc.campaign,
      community: group.community,
      group: sc.group,
      audience: "MIL" as const,
      pathway: "group-mil" as const,
      module: sc.module,
      language: sc.language,
      contentVersion: "v1.0.0",
      facilitator: group.facilitator,
      week: sc.week,
      eligible: latest.size,
      answered,
    };
  });
}

const IVR_FACTS: IvrFact[] = deriveIvrFacts();

/* ------------------------------------------------- operational follow-up */

/**
 * The follow-up list is regenerated from the device fixtures (devices.ts owns
 * device facts — the old list invented a "TAB-SMB-C-009 42 days overdue" item
 * that contradicted the devices feature, where C-009 synced 6 days ago).
 * Every sync/content item below states the registry's real sync ages; IVR
 * items reflect ivr.ts campaign states (paused IVR-MIL04-SAM-01, invalid
 * numbers, unknown callbacks, retries due).
 */
const OPS_ITEMS: OpsItem[] = [
  {
    id: "ops-sync-c010-overdue", category: "sync", severity: "critical",
    title: "TAB-SMB-C-010 overdue for sync — 38 days",
    detail: "Hub spare (Maralal office) · last batch failed the server-side commit, retrying with backoff · last successful sync 20 Nov 2026 · 128 events queued locally",
    stamp: "38 days overdue", href: "/devices",
    community: "Maralal Central", device: "TAB-SMB-C-010", audience: "MIL",
  },
  {
    id: "ops-sync-c004-package", category: "sync", severity: "warning",
    title: "TAB-SMB-C-004 sync lag — interrupted package download",
    detail: "Suguta Marmar · custodian FAC-004 (approved leave) · GRP-SGTM-PBW-01 support tablet · v1.1.0 package download interrupted 18 Dec · last successful sync 18 Dec 2026",
    stamp: "10 days since last sync", href: "/devices",
    community: "Suguta Marmar", device: "TAB-SMB-C-004", facilitator: "FAC-004", audience: "PBW",
  },
  {
    id: "ops-sync-h009-return", category: "sync", severity: "warning",
    title: "TAB-SMB-H-009 rotation return overdue — 35 days",
    detail: "Angata Nanyukie · GRP-ANGN-PBW-02 rotation tablet · offline since 23 Nov, battery critical at last report · arrange return check with FAC-006",
    stamp: "35 days since last sync", href: "/devices",
    community: "Angata Nanyukie", device: "TAB-SMB-H-009", facilitator: "FAC-006", audience: "PBW",
  },
  {
    id: "ops-sync-h010-never", category: "sync", severity: "warning",
    title: "TAB-SMB-H-010 has never connected",
    detail: "Angata Nanyukie · GRP-ANGN-PBW-02 rotation tablet · registered 22 Dec, deployed to household, no sync attempt received · visit to verify provisioning",
    stamp: "Never synced", href: "/devices",
    community: "Angata Nanyukie", device: "TAB-SMB-H-010", facilitator: "FAC-006", audience: "PBW",
  },
  {
    id: "ops-content-h004", category: "content", severity: "warning",
    title: "Content package out of date — PBW05 on TAB-SMB-H-004",
    detail: "Maralal Central · GRP-SMBC-PBW-03 rotation tablet · installed v1.1.0 · assigned v1.2.0 · activation pending next successful sync",
    stamp: "1 version behind", href: "/content",
    community: "Maralal Central", device: "TAB-SMB-H-004", facilitator: "FAC-001", module: "PBW05", audience: "PBW",
  },
  {
    id: "ops-content-h007", category: "content", severity: "warning",
    title: "Content package out of date — PBW04 on TAB-SMB-H-007",
    detail: "Suguta Marmar · GRP-SGTM-PBW-01 rotation tablet · installed v1.0.0 · assigned v1.2.0 · checksum verified on last sync, activation pending",
    stamp: "2 versions behind", href: "/content",
    community: "Suguta Marmar", device: "TAB-SMB-H-007", facilitator: "FAC-009", module: "PBW04", audience: "PBW",
  },
  {
    id: "ops-ivr-invalid", category: "ivr", severity: "warning",
    title: "3 invalid numbers on consented IVR records",
    detail: "GRP-SMBC-MIL-01-P09, GRP-ARCP-MIL-01-P07, GRP-SGTM-MIL-01-P06 · msisdn masked +254 7XX XXX XXX · dispatch on hold pending corrected contact records",
    stamp: "Held since 24 Dec 2026", href: "/ivr",
    audience: "MIL",
  },
  {
    id: "ops-ivr-retries", category: "ivr", severity: "warning",
    title: "IVR retries due — 6 codes across live campaigns",
    detail: "Retry window elapsed 28 Dec 2026 · includes GRP-SMBC-MIL-01-P03, held while campaign IVR-MIL04-SAM-01 is paused (consent still valid)",
    stamp: "6 retries due", href: "/ivr",
    audience: "MIL",
  },
  {
    id: "ops-ivr-callback", category: "ivr", severity: "info",
    title: "Provider outcome unknown — 6 dispatches without callbacks",
    detail: "Dispatches confirmed by provider, outcome callbacks missing · GRP-SMBC-MIL-01-P04/P07, GRP-ARCP-MIL-01-P04, GRP-SGTM-MIL-01-P09, GRP-BARG-MIL-01-P06 · reconciling with provider log",
    stamp: "Under review", href: "/ivr",
    audience: "MIL",
  },
  {
    id: "ops-imports-roster", category: "imports", severity: "warning",
    title: "Roster import rejected — unknown group code",
    detail: "Batch IMP-2026-1227 · row 10: group code not in the cohort registry · 0 rows imported, awaiting corrected file",
    stamp: "Rejected 27 Dec 2026", href: "/participants",
  },
];

/* -------------------------------------------------------- assembled data */

/** "2026-12-27T16:20:00+03:00" → "27 Dec 2026, 16:20". */
function fmtSyncNote(iso: string): string {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${Number(d)} ${months[Number(m) - 1]} ${y}, ${iso.slice(11, 16)}`;
}

/** Latest fleet sync (registry DEVICES): TAB-SMB-H-003, 27 Dec 16:20 EAT. */
const latestSync = DEVICES.reduce((best, d) =>
  d.last_successful_sync && (!best || Date.parse(d.last_successful_sync) > Date.parse(best.last_successful_sync!))
    ? d
    : best,
).last_successful_sync!;

export const DASHBOARD_DEMO: DashboardDemoData = {
  period: {
    label: "28 Nov – 28 Dec 2026",
    weekLabels: {
      1: "W1 · 28 Nov–4 Dec",
      2: "W2 · 5–11 Dec",
      3: "W3 · 12–18 Dec",
      4: "W4 · 19–28 Dec",
    },
  },
  asOf: "28 Dec 2026, 18:00",
  lastSyncNote: `${fmtSyncNote(latestSync)} EAT · TAB-SMB-H-003 · Maralal Central`,
  moduleFacts: MODULE_FACTS,
  deviceFacts: DEVICE_FACTS,
  ivrFacts: IVR_FACTS,
  opsItems: OPS_ITEMS,
  catalog: {
    communities: COMMUNITIES,
    audienceLabels: AUDIENCE_LABELS,
    pathwayLabels: PATHWAY_LABELS,
    languageLabels: LANGUAGE_LABELS,
    modules: MODULES,
    facilitators: FACILITATORS,
    devices: DEVICES_LIST,
    contentVersions: CONTENT_VERSIONS,
    dateRanges: DATE_RANGES,
  },
};
