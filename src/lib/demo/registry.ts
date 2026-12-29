/**
 * Canonical programme registry — the single source of shared demo
 * dimensions (admin brief §03 implementation context).
 *
 * OWNERSHIP (P0 coherence rules):
 * - Communities & groups: the communities feature's original values are
 *   canonical (5 communities, 13 cohorts) and live HERE now. Feature files
 *   import them; none may redefine a community or group record.
 * - Devices: the devices feature owns device facts. The canonical fleet is
 *   10 facilitator tablets (TAB-SMB-C-001…010) + 10 household rotation
 *   tablets (TAB-SMB-H-001…010) = 20 devices. Custodians, assignments,
 *   versions and sync times live HERE; devices.ts layers sync telemetry
 *   (queue, battery, storage, package/checksum state, errors) on top.
 * - Facilitators: FAC-001…009 (roster from facilitators.ts) are canonical;
 *   their community, status and current group assignments live HERE.
 *   facilitators.ts layers the rich per-facilitator stories on top.
 *
 * Every other file under src/lib/demo imports IDs and dimension entities
 * from here. The registry itself imports nothing from other demo files.
 *
 * Programme facts (developer brief): 20 devices, 5 communities, 13 cohorts,
 * 9 facilitators, a 200-participant PBW household cohort denominator with
 * 144 reached and 112 completed in the demo period (28 Nov – 28 Dec 2026),
 * IVR 42 answered of 60 attempted, 17 of 20 devices synced in period.
 */

/* ------------------------------------------------------------------ types */

export type Audience = "MIL" | "HUSBAND" | "PBW";
export type DeliveryMode = "facilitator-guided" | "self-guided";
export type DeviceType = "facilitator" | "household";
export type GroupStatus = "active" | "archived" | "planned";
export type FacilitatorStatus = "active" | "on_leave" | "inactive";

export interface Community {
  community_id: string;
  display_name: string;
  county: string;
  subcounty: string;
  ward: string;
  status: "active" | "archived";
  default_language: string;
  support_contact_id: string;
  notes: string;
  registered_on: string;
  archived_on: string | null;
}

export interface Group {
  group_id: string;
  community_id: string;
  audience: Audience;
  delivery_mode: DeliveryMode;
  cohort_name: string;
  start_date: string;
  /** MIL01…06 | HUSB01…06 | PBW01…12 — module unlocked this cycle. */
  target_module: string;
  /** Current facilitating custodian ("rotation custodian" for self-guided). */
  facilitator_id: string | null;
  meeting_schedule: string | null;
  status: GroupStatus;
  roster_size: number | null;
  archived_on: string | null;
}

export interface DeviceAssignment {
  group_id: string;
  audience: Audience;
}

export interface Device {
  device_id: string;
  asset_tag: string;
  type: DeviceType;
  community_id: string;
  /** Groups served; empty for spares. A facilitator may cover two cohorts. */
  assignments: DeviceAssignment[];
  /** Facilitator or participant code — codes only, never names. */
  custodian_code: string | null;
  custodian_kind: "facilitator" | "participant" | null;
  registered_at: string;
  app_version: string | null;
  /** Content release actually installed (null until first sync). */
  content_installed: string | null;
  /** Content release assigned to the fleet (14 Dec 2026 package). */
  content_assigned: string;
  roster_version: string | null;
  /** Last reported local queue size — never live (brief §08). */
  last_reported_queue: number | null;
  /** Confirmed server receipt of a fully committed batch (null = never). */
  last_successful_sync: string | null;
  /** Last sync attempt reported by the device (null = never attempted). */
  last_attempt: string | null;
  /** Storage / hub location label — never coordinates. */
  location: string;
}

export interface Facilitator {
  facilitator_id: string;
  display_name: string;
  staff_reference: string;
  community_id: string;
  languages: string[];
  status: FacilitatorStatus;
  /** Primary facilitator tablet. */
  device_id: string | null;
  /** Current group assignments (historical transfers live in facilitators.ts). */
  group_ids: string[];
}

/* -------------------------------------------------------------- constants */

export const DEMO_AS_OF_ISO = "2026-12-28T18:00:00+03:00";
const AS_OF_MS = Date.parse(DEMO_AS_OF_ISO);
const DAY_MS = 86_400_000;

/** Content release assigned to every device on 14 Dec 2026. */
export const ASSIGNED_CONTENT_RELEASE = "v1.2.0";
export const CURRENT_ROSTER_VERSION = "v3";
export const APP_VERSION = "v1.0.0";

/** Fleet size per device type (deployment assumption, validated pre-procurement). */
export const FLEET_PLANNED: Readonly<Record<DeviceType, number>> = {
  facilitator: 10,
  household: 10,
};

/** PBW household cohort denominator the dashboard reach KPI uses. */
export const HOUSEHOLD_COHORT_TOTAL = 200;


/** ISO timestamp (EAT) `daysBefore` the as-of moment at wall-clock `time`. */
function at(daysBefore: number, time: string): string {
  const d = new Date(AS_OF_MS - daysBefore * DAY_MS + 3 * 3_600_000);
  return `${d.toISOString().slice(0, 10)}T${time}:00+03:00`;
}

export function daysSinceSync(iso: string | null): number | null {
  if (iso === null) return null;
  return Math.floor((AS_OF_MS - Date.parse(iso)) / DAY_MS);
}

/* ------------------------------------------------------------ communities */

export const COMMUNITIES: readonly Community[] = [
  {
    community_id: "COM-SMBC",
    display_name: "Maralal Central",
    county: "Samburu",
    subcounty: "Samburu Central",
    ward: "Maralal",
    status: "active",
    default_language: "samburu",
    support_contact_id: "SUP-001",
    notes:
      "Sessions at the church compound next to the market. Reliable network coverage at the market square; weekly sync visits on Tuesdays.",
    registered_on: "2026-08-10",
    archived_on: null,
  },
  {
    community_id: "COM-SGTM",
    display_name: "Suguta Marmar",
    county: "Samburu",
    subcounty: "Samburu Central",
    ward: "Suguta Marmar",
    status: "active",
    default_language: "samburu",
    support_contact_id: "SUP-002",
    notes:
      "Meetings at the dispensary hall. Facilitator brings devices to the Maralal office for sync every fortnight.",
    registered_on: "2026-09-08",
    archived_on: null,
  },
  {
    community_id: "COM-ANGN",
    display_name: "Angata Nanyukie",
    county: "Samburu",
    subcounty: "Samburu North",
    ward: "Angata Nanyukie",
    status: "active",
    default_language: "samburu",
    support_contact_id: "SUP-003",
    notes:
      "Accessed via the Baragoi road. Attendance drops on market days, so group sessions are scheduled on Fridays.",
    registered_on: "2026-09-22",
    archived_on: null,
  },
  {
    community_id: "COM-BARG",
    display_name: "Baragoi",
    county: "Samburu",
    subcounty: "Samburu North",
    ward: "Baragoi",
    status: "active",
    default_language: "samburu",
    support_contact_id: "SUP-004",
    notes:
      "Two facilitator-guided cohorts share the MOH meeting hall; morning slots alternate to avoid overlap.",
    registered_on: "2026-10-27",
    archived_on: null,
  },
  {
    community_id: "COM-ARCP",
    display_name: "Archer's Post",
    county: "Samburu",
    subcounty: "Samburu East",
    ward: "Waso",
    status: "active",
    default_language: "samburu",
    support_contact_id: "SUP-005",
    notes:
      "Household rotation tablets pending delivery; the PBW household cohort temporarily shares the facilitator tablet.",
    registered_on: "2026-11-06",
    archived_on: null,
  },
];

/* ----------------------------------------------------------------- groups */
/* The 13 canonical cohorts (set preserved from communities.ts). The four   */
/* active PBW household rotations carry the 200-participant cohort           */
/* denominator (80 + 50 + 40 + 30) used by the dashboard reach KPI.         */

export const GROUPS: readonly Group[] = [
  {
    group_id: "GRP-SMBC-PBW-01",
    community_id: "COM-SMBC",
    audience: "PBW",
    delivery_mode: "self-guided",
    cohort_name: "PBW household rotation 1",
    start_date: "2026-08-24",
    target_module: "PBW12",
    facilitator_id: "FAC-003",
    meeting_schedule: "Weekly rotation · devices collected at the Tuesday market",
    status: "archived",
    roster_size: 20,
    archived_on: "2026-10-15",
  },
  {
    group_id: "GRP-SMBC-MIL-01",
    community_id: "COM-SMBC",
    audience: "MIL",
    delivery_mode: "facilitator-guided",
    cohort_name: "Mothers-in-law group 1",
    start_date: "2026-09-14",
    target_module: "MIL03",
    facilitator_id: "FAC-001",
    meeting_schedule: "Thursdays 10:00 · church hall",
    status: "active",
    roster_size: 18,
    archived_on: null,
  },
  {
    group_id: "GRP-SMBC-HUSB-01",
    community_id: "COM-SMBC",
    audience: "HUSBAND",
    delivery_mode: "facilitator-guided",
    cohort_name: "Husbands group 1",
    start_date: "2026-09-17",
    target_module: "HUSB02",
    facilitator_id: "FAC-002",
    meeting_schedule: "Saturdays 14:00 · church hall",
    status: "active",
    roster_size: 17,
    archived_on: null,
  },
  {
    group_id: "GRP-SMBC-PBW-03",
    community_id: "COM-SMBC",
    audience: "PBW",
    delivery_mode: "self-guided",
    cohort_name: "PBW household rotation 3",
    start_date: "2026-10-05",
    target_module: "PBW05",
    facilitator_id: "FAC-001",
    meeting_schedule: "Weekly rotation · devices collected at the Tuesday market",
    status: "active",
    roster_size: 80,
    archived_on: null,
  },
  {
    group_id: "GRP-SGTM-MIL-01",
    community_id: "COM-SGTM",
    audience: "MIL",
    delivery_mode: "facilitator-guided",
    cohort_name: "Mothers-in-law group 1",
    start_date: "2026-09-14",
    target_module: "MIL04",
    facilitator_id: "FAC-003",
    meeting_schedule: "Mondays 15:00 · dispensary hall",
    status: "active",
    roster_size: 16,
    archived_on: null,
  },
  {
    group_id: "GRP-SGTM-PBW-01",
    community_id: "COM-SGTM",
    audience: "PBW",
    delivery_mode: "self-guided",
    cohort_name: "PBW household rotation 1",
    start_date: "2026-09-28",
    target_module: "PBW04",
    facilitator_id: "FAC-009",
    meeting_schedule: "Fortnightly rotation · dispensary hand-over point",
    status: "active",
    roster_size: 50,
    archived_on: null,
  },
  {
    group_id: "GRP-ANGN-HUSB-01",
    community_id: "COM-ANGN",
    audience: "HUSBAND",
    delivery_mode: "facilitator-guided",
    cohort_name: "Husbands group 1",
    start_date: "2026-10-02",
    target_module: "HUSB01",
    facilitator_id: "FAC-005",
    meeting_schedule: "Fridays 11:00 · school compound",
    status: "active",
    roster_size: 15,
    archived_on: null,
  },
  {
    group_id: "GRP-ANGN-PBW-02",
    community_id: "COM-ANGN",
    audience: "PBW",
    delivery_mode: "self-guided",
    cohort_name: "PBW household rotation 2",
    start_date: "2026-10-16",
    target_module: "PBW03",
    facilitator_id: "FAC-006",
    meeting_schedule: "Weekly rotation · Friday session hand-over",
    status: "active",
    roster_size: 40,
    archived_on: null,
  },
  {
    group_id: "GRP-BARG-MIL-01",
    community_id: "COM-BARG",
    audience: "MIL",
    delivery_mode: "facilitator-guided",
    cohort_name: "Mothers-in-law group 1",
    start_date: "2026-11-02",
    target_module: "MIL01",
    facilitator_id: "FAC-007",
    meeting_schedule: "Tuesdays 09:00 · MOH meeting hall",
    status: "active",
    roster_size: 19,
    archived_on: null,
  },
  {
    group_id: "GRP-BARG-HUSB-01",
    community_id: "COM-BARG",
    audience: "HUSBAND",
    delivery_mode: "facilitator-guided",
    cohort_name: "Husbands group 1",
    start_date: "2026-11-05",
    target_module: "HUSB01",
    facilitator_id: "FAC-007",
    meeting_schedule: "Thursdays 09:00 · MOH meeting hall",
    status: "active",
    roster_size: 14,
    archived_on: null,
  },
  {
    group_id: "GRP-ARCP-MIL-01",
    community_id: "COM-ARCP",
    audience: "MIL",
    delivery_mode: "facilitator-guided",
    cohort_name: "Mothers-in-law group 1",
    start_date: "2026-11-09",
    target_module: "MIL02",
    facilitator_id: "FAC-008",
    meeting_schedule: "Wednesdays 10:00 · community hall",
    status: "active",
    roster_size: 13,
    archived_on: null,
  },
  {
    group_id: "GRP-ARCP-PBW-01",
    community_id: "COM-ARCP",
    audience: "PBW",
    delivery_mode: "self-guided",
    cohort_name: "PBW household rotation 1",
    start_date: "2026-11-16",
    target_module: "PBW02",
    facilitator_id: "FAC-008",
    meeting_schedule: "Weekly rotation · market hand-over point",
    status: "active",
    roster_size: 30,
    archived_on: null,
  },
  {
    group_id: "GRP-ARCP-HUSB-01",
    community_id: "COM-ARCP",
    audience: "HUSBAND",
    delivery_mode: "facilitator-guided",
    cohort_name: "Husbands group 1",
    start_date: "2027-01-11",
    target_module: "HUSB01",
    facilitator_id: null,
    meeting_schedule: null,
    status: "planned",
    roster_size: null,
    archived_on: null,
  },
];

/* ---------------------------------------------------------------- devices */
/* Canonical fleet: TAB-SMB-C-001…010 (facilitator) + TAB-SMB-H-001…010.    */
/* Custodian N = FAC-00N for the nine deployed facilitator tablets; C-010   */
/* is the hub spare. Household tablets serve the PBW household rotations:   */
/* H-001…004 → GRP-SMBC-PBW-03, H-005…007 → GRP-SGTM-PBW-01,                */
/* H-008…010 → GRP-ANGN-PBW-02 (Archer's Post awaits delivery).             */

interface DeviceSpec {
  id: string;
  assetTag: string;
  type: DeviceType;
  communityId: string;
  assignments: DeviceAssignment[];
  custodian: string | null;
  custodianKind: Device["custodian_kind"];
  /** Days before as-of of the last successful sync; null → never synced. */
  syncDays?: number;
  syncTime?: string;
  /** Days before as-of of the last attempt when it differs from the sync. */
  attemptDays?: number;
  attemptTime?: string;
  registered?: string;
  installed?: string;
  roster?: string;
  location?: string;
  /** Last reported local queue size. */
  queue?: number;
}

const DEVICE_SPECS: DeviceSpec[] = [
  // --- Facilitator tablets (one per facilitator; C-007/C-008 cover two cohorts) ---
  { id: "TAB-SMB-C-001", assetTag: "WFP-SND-0001", type: "facilitator", communityId: "COM-SMBC",
    assignments: [
      { group_id: "GRP-SMBC-MIL-01", audience: "MIL" },
      { group_id: "GRP-SMBC-PBW-03", audience: "PBW" },
    ],
    custodian: "FAC-001", custodianKind: "facilitator", syncDays: 1, syncTime: "08:42",
    location: "Maralal Central",
    queue: 0 },
  { id: "TAB-SMB-C-002", assetTag: "WFP-SND-0002", type: "facilitator", communityId: "COM-SMBC",
    assignments: [{ group_id: "GRP-SMBC-HUSB-01", audience: "HUSBAND" }],
    custodian: "FAC-002", custodianKind: "facilitator", syncDays: 2, syncTime: "17:05",
    location: "Maralal Central",
    queue: 2 },
  { id: "TAB-SMB-C-003", assetTag: "WFP-SND-0003", type: "facilitator", communityId: "COM-SGTM",
    assignments: [{ group_id: "GRP-SGTM-MIL-01", audience: "MIL" }],
    custodian: "FAC-003", custodianKind: "facilitator", syncDays: 4, syncTime: "11:20",
    location: "Suguta Marmar",
    queue: 1 },
  // Walkthrough drill-down device: overdue, v1.1.0 package download interrupted.
  { id: "TAB-SMB-C-004", assetTag: "WFP-SND-0004", type: "facilitator", communityId: "COM-SGTM",
    assignments: [{ group_id: "GRP-SGTM-PBW-01", audience: "PBW" }],
    custodian: "FAC-004", custodianKind: "facilitator", syncDays: 10, syncTime: "09:47",
    installed: "v1.1.0", roster: "v2", location: "Suguta Marmar",
    queue: 36 },
  { id: "TAB-SMB-C-005", assetTag: "WFP-SND-0005", type: "facilitator", communityId: "COM-ANGN",
    assignments: [{ group_id: "GRP-ANGN-HUSB-01", audience: "HUSBAND" }],
    custodian: "FAC-005", custodianKind: "facilitator", syncDays: 3, syncTime: "14:12",
    location: "Angata Nanyukie",
    queue: 0 },
  { id: "TAB-SMB-C-006", assetTag: "WFP-SND-0006", type: "facilitator", communityId: "COM-ANGN",
    assignments: [{ group_id: "GRP-ANGN-PBW-02", audience: "PBW" }],
    custodian: "FAC-006", custodianKind: "facilitator", syncDays: 5, syncTime: "09:58",
    location: "Angata Nanyukie",
    queue: 3 },
  // Facilitator covering two cohorts (allowed per §03 rules).
  { id: "TAB-SMB-C-007", assetTag: "WFP-SND-0007", type: "facilitator", communityId: "COM-BARG",
    assignments: [
      { group_id: "GRP-BARG-MIL-01", audience: "MIL" },
      { group_id: "GRP-BARG-HUSB-01", audience: "HUSBAND" },
    ],
    custodian: "FAC-007", custodianKind: "facilitator", syncDays: 9, syncTime: "16:33",
    location: "Baragoi",
    queue: 5 },
  { id: "TAB-SMB-C-008", assetTag: "WFP-SND-0008", type: "facilitator", communityId: "COM-ARCP",
    assignments: [
      { group_id: "GRP-ARCP-MIL-01", audience: "MIL" },
      { group_id: "GRP-ARCP-PBW-01", audience: "PBW" },
    ],
    custodian: "FAC-008", custodianKind: "facilitator", syncDays: 2, syncTime: "10:26",
    location: "Archer's Post",
    queue: 0 },
  { id: "TAB-SMB-C-009", assetTag: "WFP-SND-0009", type: "facilitator", communityId: "COM-SGTM",
    assignments: [{ group_id: "GRP-SGTM-PBW-01", audience: "PBW" }],
    custodian: "FAC-009", custodianKind: "facilitator", syncDays: 6, syncTime: "13:04",
    location: "Suguta Marmar",
    queue: 1 },
  // Hub spare: last batch failed the server-side commit; retrying with backoff.
  { id: "TAB-SMB-C-010", assetTag: "WFP-SND-0010", type: "facilitator", communityId: "COM-SMBC",
    assignments: [],
    custodian: null, custodianKind: null,
    syncDays: 38, syncTime: "17:30", attemptDays: 38, attemptTime: "18:02",
    registered: "2026-10-02", installed: "v1.1.0", roster: "v2",
    location: "Maralal office · spare",
    queue: 128 },

  // --- Household rotation tablets (GRP-SMBC-PBW-03 · Maralal Central) ---
  { id: "TAB-SMB-H-001", assetTag: "WFP-SND-0021", type: "household", communityId: "COM-SMBC",
    assignments: [{ group_id: "GRP-SMBC-PBW-03", audience: "PBW" }],
    custodian: "GRP-SMBC-PBW-03-P02", custodianKind: "participant",
    syncDays: 3, syncTime: "09:40", location: "Maralal Central",
    queue: 2 },
  { id: "TAB-SMB-H-002", assetTag: "WFP-SND-0022", type: "household", communityId: "COM-SMBC",
    assignments: [{ group_id: "GRP-SMBC-PBW-03", audience: "PBW" }],
    custodian: "GRP-SMBC-PBW-03-P05", custodianKind: "participant",
    syncDays: 2, syncTime: "08:55", location: "Maralal Central",
    queue: 1 },
  // Damaged in rotation — see the exception in the custody register.
  { id: "TAB-SMB-H-003", assetTag: "WFP-SND-0023", type: "household", communityId: "COM-SMBC",
    assignments: [{ group_id: "GRP-SMBC-PBW-03", audience: "PBW" }],
    custodian: "GRP-SMBC-PBW-03-P07", custodianKind: "participant",
    syncDays: 1, syncTime: "16:20", location: "Maralal Central",
    queue: 8 },
  { id: "TAB-SMB-H-004", assetTag: "WFP-SND-0024", type: "household", communityId: "COM-SMBC",
    assignments: [{ group_id: "GRP-SMBC-PBW-03", audience: "PBW" }],
    custodian: "GRP-SMBC-PBW-03-P08", custodianKind: "participant",
    syncDays: 8, syncTime: "12:10", installed: "v1.1.0", location: "Maralal Central",
    queue: 14 },
  // --- Household rotation tablets (GRP-SGTM-PBW-01 · Suguta Marmar) ---
  // Charging cable not returned — exception with follow-up owner.
  { id: "TAB-SMB-H-005", assetTag: "WFP-SND-0025", type: "household", communityId: "COM-SGTM",
    assignments: [{ group_id: "GRP-SGTM-PBW-01", audience: "PBW" }],
    custodian: "GRP-SGTM-PBW-01-P10", custodianKind: "participant",
    syncDays: 4, syncTime: "10:25", location: "Suguta Marmar",
    queue: 5 },
  { id: "TAB-SMB-H-006", assetTag: "WFP-SND-0026", type: "household", communityId: "COM-SGTM",
    assignments: [{ group_id: "GRP-SGTM-PBW-01", audience: "PBW" }],
    custodian: "GRP-SGTM-PBW-01-P11", custodianKind: "participant",
    syncDays: 13, syncTime: "16:40", installed: "v1.1.0", location: "Suguta Marmar",
    queue: 22 },
  // Checksum of the v1.1 package failed — retained last good version.
  { id: "TAB-SMB-H-007", assetTag: "WFP-SND-0027", type: "household", communityId: "COM-SGTM",
    assignments: [{ group_id: "GRP-SGTM-PBW-01", audience: "PBW" }],
    custodian: "GRP-SGTM-PBW-01-P12", custodianKind: "participant",
    syncDays: 13, syncTime: "09:30", installed: "v1.0.0", location: "Suguta Marmar",
    queue: 41 },
  // --- Household rotation tablets (GRP-ANGN-PBW-02 · Angata Nanyukie) ---
  { id: "TAB-SMB-H-008", assetTag: "WFP-SND-0028", type: "household", communityId: "COM-ANGN",
    assignments: [{ group_id: "GRP-ANGN-PBW-02", audience: "PBW" }],
    custodian: "GRP-ANGN-PBW-02-P13", custodianKind: "participant",
    syncDays: 1, syncTime: "11:15", location: "Angata Nanyukie",
    queue: 0 },
  // Overdue return, offline since 23 Nov — battery critical at last report.
  { id: "TAB-SMB-H-009", assetTag: "WFP-SND-0029", type: "household", communityId: "COM-ANGN",
    assignments: [{ group_id: "GRP-ANGN-PBW-02", audience: "PBW" }],
    custodian: "GRP-ANGN-PBW-02-P16", custodianKind: "participant",
    syncDays: 35, syncTime: "17:12", installed: "v1.1.0", roster: "v2",
    location: "Angata Nanyukie",
    queue: 64 },
  // Registered 22 Dec, deployed to household, has never connected.
  { id: "TAB-SMB-H-010", assetTag: "WFP-SND-0030", type: "household", communityId: "COM-ANGN",
    assignments: [{ group_id: "GRP-ANGN-PBW-02", audience: "PBW" }],
    custodian: "GRP-ANGN-PBW-02-P17", custodianKind: "participant",
    registered: "2026-12-22", location: "Angata Nanyukie" },
];

export const DEVICES: readonly Device[] = DEVICE_SPECS.map((s) => {
  const lastSync = s.syncDays !== undefined ? at(s.syncDays, s.syncTime ?? "12:00") : null;
  const synced = lastSync !== null;
  const lastAttempt = synced
    ? s.attemptDays !== undefined
      ? at(s.attemptDays, s.attemptTime ?? s.syncTime ?? "12:00")
      : lastSync
    : null;
  return {
    device_id: s.id,
    asset_tag: s.assetTag,
    type: s.type,
    community_id: s.communityId,
    assignments: s.assignments,
    custodian_code: s.custodian,
    custodian_kind: s.custodianKind,
    registered_at: s.registered ?? "2026-09-15",
    app_version: synced ? APP_VERSION : null,
    content_installed: synced ? (s.installed ?? ASSIGNED_CONTENT_RELEASE) : null,
    content_assigned: ASSIGNED_CONTENT_RELEASE,
    roster_version: synced ? (s.roster ?? CURRENT_ROSTER_VERSION) : null,
    last_reported_queue: s.queue ?? null,
    last_successful_sync: lastSync,
    last_attempt: lastAttempt,
    location: s.location ?? "",
  };
});

/* ------------------------------------------------------------ facilitators */
/* Canonical roster FAC-001…009 (names/staff refs from facilitators.ts).     */

export const FACILITATORS: readonly Facilitator[] = [
  {
    facilitator_id: "FAC-001",
    display_name: "Grace Naserian",
    staff_reference: "OLM-SMB-101",
    community_id: "COM-SMBC",
    languages: ["samburu", "sw"],
    status: "active",
    device_id: "TAB-SMB-C-001",
    group_ids: ["GRP-SMBC-MIL-01", "GRP-SMBC-PBW-03"],
  },
  {
    facilitator_id: "FAC-002",
    display_name: "Peter Lemoi",
    staff_reference: "OLM-SMB-102",
    community_id: "COM-SMBC",
    languages: ["samburu", "sw", "en"],
    status: "active",
    device_id: "TAB-SMB-C-002",
    group_ids: ["GRP-SMBC-HUSB-01"],
  },
  {
    facilitator_id: "FAC-003",
    display_name: "Joyce Lenkolae",
    staff_reference: "OLM-SMB-103",
    community_id: "COM-SGTM",
    languages: ["samburu", "turkana"],
    status: "active",
    device_id: "TAB-SMB-C-003",
    group_ids: ["GRP-SGTM-MIL-01"],
  },
  {
    facilitator_id: "FAC-004",
    display_name: "Samuel Letipila",
    staff_reference: "OLM-SMB-104",
    community_id: "COM-SGTM",
    languages: ["samburu"],
    status: "on_leave",
    device_id: "TAB-SMB-C-004",
    group_ids: [],
  },
  {
    facilitator_id: "FAC-005",
    display_name: "Agnes Nasieku",
    staff_reference: "OLM-SMB-105",
    community_id: "COM-ANGN",
    languages: ["samburu", "sw"],
    status: "active",
    device_id: "TAB-SMB-C-005",
    group_ids: ["GRP-ANGN-HUSB-01"],
  },
  {
    facilitator_id: "FAC-006",
    display_name: "Michael Parsaloi",
    staff_reference: "OLM-SMB-106",
    community_id: "COM-ANGN",
    languages: ["samburu", "en"],
    status: "active",
    device_id: "TAB-SMB-C-006",
    group_ids: ["GRP-ANGN-PBW-02"],
  },
  {
    facilitator_id: "FAC-007",
    display_name: "Diana Lelei",
    staff_reference: "OLM-SMB-107",
    community_id: "COM-BARG",
    languages: ["samburu", "turkana"],
    status: "active",
    device_id: "TAB-SMB-C-007",
    group_ids: ["GRP-BARG-MIL-01", "GRP-BARG-HUSB-01"],
  },
  {
    facilitator_id: "FAC-008",
    display_name: "Joseph Parsantoi",
    staff_reference: "OLM-SMB-108",
    community_id: "COM-ARCP",
    languages: ["samburu", "sw", "en"],
    status: "active",
    device_id: "TAB-SMB-C-008",
    group_ids: ["GRP-ARCP-MIL-01", "GRP-ARCP-PBW-01"],
  },
  {
    facilitator_id: "FAC-009",
    display_name: "Naomi Lekenyai",
    staff_reference: "OLM-SMB-109",
    community_id: "COM-SGTM",
    languages: ["samburu", "turkana"],
    status: "active",
    device_id: "TAB-SMB-C-009",
    group_ids: ["GRP-SGTM-PBW-01"],
  },
];

/* ---------------------------------------------------------------- helpers */

export const communityById = (id: string): Community | undefined =>
  COMMUNITIES.find((c) => c.community_id === id);

export const communityName = (id: string): string =>
  communityById(id)?.display_name ?? id;

export const groupById = (id: string): Group | undefined =>
  GROUPS.find((g) => g.group_id === id);

export const groupsByCommunity = (communityId: string): Group[] =>
  GROUPS.filter((g) => g.community_id === communityId);

export const groupsByFacilitator = (facilitatorId: string): Group[] =>
  GROUPS.filter((g) => g.facilitator_id === facilitatorId);

export const facilitatorById = (id: string): Facilitator | undefined =>
  FACILITATORS.find((f) => f.facilitator_id === id);

export const facilitatorName = (id: string): string =>
  facilitatorById(id)?.display_name ?? id;

export const deviceById = (id: string): Device | undefined =>
  DEVICES.find((d) => d.device_id === id);

export const devicesByGroup = (groupId: string): Device[] =>
  DEVICES.filter((d) => d.assignments.some((a) => a.group_id === groupId));

export const devicesByCommunity = (communityId: string): Device[] =>
  DEVICES.filter((d) => d.community_id === communityId);

export const devicesByFacilitator = (facilitatorId: string): Device[] =>
  DEVICES.filter((d) => d.custodian_code === facilitatorId);

export const facilitatorOfGroup = (groupId: string): Facilitator | null =>
  groupById(groupId)?.facilitator_id
    ? (facilitatorById(groupById(groupId)!.facilitator_id!) ?? null)
    : null;

/** Facilitator codes referenced anywhere in the programme (for filters). */
export const FACILITATOR_IDS: readonly string[] = FACILITATORS.map((f) => f.facilitator_id);

/** All canonical device ids (filter options, C-001…010 + H-001…010). */
export const DEVICE_IDS: readonly string[] = DEVICES.map((d) => d.device_id);

/** Community display names in canonical order. */
export const COMMUNITY_NAMES: readonly string[] = COMMUNITIES.map((c) => c.display_name);
