/**
 * Communities & groups — deterministic demo fixtures (admin brief §03).
 *
 * Rules encoded here:
 * - Stable identifiers (community_id, group_id, device_id) never change when
 *   display names or assignments change.
 * - Archive, never delete: entities with reporting history are archived and
 *   keep their historical assignments.
 * - No exact household GPS coordinates are stored anywhere in this model.
 * - Zero real personal data: phones are masked as "+254 7XX XXX XXX",
 *   facilitators are referenced by staff code, participants only as counts.
 * - Unknown / pending values are null and render as "—" with a hint.
 *
 * P0 coherence: communities, cohorts, devices and facilitators are the
 * canonical entities defined in registry.ts — this file derives its views
 * from the registry and adds only communities-feature presentation (support
 * contacts, register/detail view models, history narrative).
 */
import {
  APP_VERSION,
  COMMUNITIES as REGISTRY_COMMUNITIES,
  DEVICES as REGISTRY_DEVICES,
  FACILITATORS as REGISTRY_FACILITATORS,
  GROUPS as REGISTRY_GROUPS,
  type Community as RegistryCommunity,
  type Device as RegistryDevice,
  type Facilitator as RegistryFacilitator,
  type Group as RegistryGroup,
} from "@/lib/demo/registry";

/* ------------------------------------------------------------------ types */

export type Audience = "MIL" | "HUSBAND" | "PBW";
export type DeliveryMode = "facilitator-guided" | "self-guided";
export type CommunityStatus = "active" | "archived";
export type CohortStatus = "active" | "archived" | "planned";
export type DeviceType = "facilitator" | "household-rotation";
export type QueueStatus = "empty" | "pending" | "failed";

export const AUDIENCE_LABEL: Record<Audience, string> = {
  MIL: "Mothers-in-law",
  HUSBAND: "Husbands",
  PBW: "Pregnant & breastfeeding women",
};

export const DELIVERY_LABEL: Record<DeliveryMode, string> = {
  "facilitator-guided": "Facilitator-guided",
  "self-guided": "Household self-guided",
};

export const AUDIENCE_SHORT: Record<Audience, string> = {
  MIL: "MIL",
  HUSBAND: "HUSB",
  PBW: "PBW",
};

export interface DemoLanguage {
  language_id: string;
  display_name: string;
}

export interface DemoSupportContact {
  contact_id: string;
  role: string;
  scope: string;
  phone_masked: string; // masked — never a real number
  language_ids: string[];
  operating_hours: string;
  escalation_id: string | null;
  active: boolean;
}

export interface DemoFacilitator {
  facilitator_id: string; // staff reference — no personal names in demo data
  display_name: string;
  community_ids: string[]; // authorised communities
  language_ids: string[];
  status: "active" | "inactive";
  device_id: string | null; // primary facilitator tablet
}

export interface DemoCommunity {
  community_id: string; // stable — never changes on rename
  display_name: string;
  county: string;
  subcounty: string;
  ward: string;
  status: CommunityStatus;
  default_language: string;
  support_contact_id: string;
  notes: string; // operational notes only — no GPS, no personal data
  registered_on: string; // ISO date
  archived_on: string | null;
}

export interface DemoCohort {
  group_id: string; // stable — never changes on rename
  community_id: string;
  audience: Audience;
  delivery_mode: DeliveryMode;
  cohort_name: string;
  start_date: string; // ISO date
  target_module: string; // MIL01..06 | HUSB01..06 | PBW01..12
  facilitator_id: string | null; // null = to be confirmed
  meeting_schedule: string | null; // null = to be agreed with the community
  status: CohortStatus;
  roster_size: number | null; // null = awaiting roster import
  archived_on: string | null;
}

export interface DemoDevice {
  device_id: string; // TAB-SMB-C-001 (facilitator) | TAB-SMB-H-001 (household)
  asset_tag: string;
  tablet_type: DeviceType;
  group_id: string | null; // null = unassigned (spare)
  custodian_id: string | null; // facilitator_id of the custodian
  app_version: string;
  content_version: string;
  roster_version: string;
  last_sync: string | null; // ISO 8601 EAT — null = never received
  queue_status: QueueStatus;
  queue_note: string | null;
  location: string; // storage/meeting location for spares, no coordinates
}

export interface DemoHistoryEntry {
  date: string; // ISO date
  community_id: string;
  type: "community" | "cohort" | "facilitator" | "device";
  summary: string;
}

/* --------------------------------------------------------- reference data */

export const COUNTY = "Samburu";
export const SUBCOUNTIES: readonly string[] = [
  "Samburu Central",
  "Samburu North",
  "Samburu East",
];

export const LANGUAGES: readonly DemoLanguage[] = [
  { language_id: "samburu", display_name: "Samburu" },
  { language_id: "sw", display_name: "Swahili" },
  { language_id: "en", display_name: "English" },
  { language_id: "turkana", display_name: "Turkana" },
  { language_id: "maasai", display_name: "Maa" },
];

export const languageName = (id: string): string =>
  LANGUAGES.find((l) => l.language_id === id)?.display_name ?? id;

/** Target/assigned module catalogues per audience (admin brief §06). */
export const TARGET_MODULES: Record<Audience, readonly string[]> = {
  MIL: ["MIL01", "MIL02", "MIL03", "MIL04", "MIL05", "MIL06"],
  HUSBAND: ["HUSB01", "HUSB02", "HUSB03", "HUSB04", "HUSB05", "HUSB06"],
  PBW: [
    "PBW01", "PBW02", "PBW03", "PBW04", "PBW05", "PBW06",
    "PBW07", "PBW08", "PBW09", "PBW10", "PBW11", "PBW12",
  ],
};

/** Sync cadence: weekly expected (§13). Devices received since this EAT time
 *  count towards "received this period". */
export const PERIOD_START = "2026-12-21T00:00:00+03:00";
export const AS_OF = "28 Dec 2026, 16:00 EAT";

/** Planned deployment: 10 facilitator tablets + 10 household rotation tablets
 *  (admin brief deployment assumption — validated before procurement). */
export const FLEET_PLANNED: Readonly<Record<DeviceType, number>> = {
  facilitator: 10,
  "household-rotation": 10,
};

/* ------------------------------------------------------------ communities */

export const COMMUNITIES: readonly DemoCommunity[] = REGISTRY_COMMUNITIES.map(
  (c: RegistryCommunity): DemoCommunity => ({ ...c }),
);

/* ----------------------------------------------------------------- cohorts */

/**
 * Canonical cohorts (registry set: 13 groups). The four active PBW household
 * rotations carry the 200-participant cohort denominator (80 + 50 + 40 + 30).
 */
export const COHORTS: readonly DemoCohort[] = REGISTRY_GROUPS.map(
  (g: RegistryGroup): DemoCohort => ({ ...g }),
);

/* ----------------------------------------------------------------- devices */

/** Display notes for devices with a queue story (presentation only). */
const QUEUE_NOTES: Record<string, string> = {
  "TAB-SMB-C-003": "14 events queued after network outage — batch awaiting acknowledgement",
  "TAB-SMB-C-004": "36 events queued; package download interrupted — retrying with backoff",
  "TAB-SMB-C-010": "128 events queued; last batch failed the server commit — retry scheduled",
  "TAB-SMB-H-006": "23 events queued — overdue for weekly sync cadence; facilitator notified",
  "TAB-SMB-H-009": "64 events queued; battery critical at last report — rotation overdue",
};

/** Canonical fleet derived from the registry (20 devices). */
export const DEVICES: readonly DemoDevice[] = REGISTRY_DEVICES.map(
  (d: RegistryDevice): DemoDevice => {
    const queue = d.last_reported_queue;
    const queueStatus: QueueStatus =
      queue === null ? "empty" : d.last_successful_sync === null ? "failed" : queue > 0 ? "pending" : "empty";
    return {
      device_id: d.device_id,
      asset_tag: d.asset_tag,
      tablet_type: d.type === "household" ? "household-rotation" : "facilitator",
      group_id: d.assignments[0]?.group_id ?? null,
      custodian_id: d.custodian_code,
      app_version: d.app_version ?? APP_VERSION,
      content_version: d.content_installed ?? "—",
      roster_version: d.roster_version ?? "—",
      last_sync: d.last_successful_sync,
      queue_status: queueStatus,
      queue_note: queue && queue > 0 ? QUEUE_NOTES[d.device_id] ?? `${queue} events queued — batch awaiting acknowledgement` : null,
      location: d.location,
    };
  },
);

/* ------------------------------------------------------------- facilitators */

/** Canonical facilitator roster derived from the registry (FAC-001…009). */
export const FACILITATORS: readonly DemoFacilitator[] = REGISTRY_FACILITATORS.map(
  (f: RegistryFacilitator): DemoFacilitator => ({
    facilitator_id: f.facilitator_id,
    display_name: f.display_name,
    community_ids: [f.community_id],
    language_ids: f.languages,
    status: f.status === "on_leave" ? "inactive" : f.status,
    device_id: f.device_id,
  }),
);

/* ---------------------------------------------------------- support contacts */

export const SUPPORT_CONTACTS: readonly DemoSupportContact[] = [
  {
    contact_id: "SUP-000",
    role: "Programme officer · escalation",
    scope: "Global — all communities",
    phone_masked: "+254 7XX XXX XXX",
    language_ids: ["en", "sw"],
    operating_hours: "Mon–Fri 08:00–17:00 EAT",
    escalation_id: null,
    active: true,
  },
  {
    contact_id: "SUP-001",
    role: "Community health assistant · Maralal",
    scope: "Maralal Central",
    phone_masked: "+254 7XX XXX XXX",
    language_ids: ["samburu", "sw"],
    operating_hours: "Mon–Sat 08:00–17:00 EAT",
    escalation_id: "SUP-000",
    active: true,
  },
  {
    contact_id: "SUP-002",
    role: "Dispensary focal person · Suguta Marmar",
    scope: "Suguta Marmar",
    phone_masked: "+254 7XX XXX XXX",
    language_ids: ["sw", "samburu"],
    operating_hours: "Mon–Fri 08:00–16:00 EAT",
    escalation_id: "SUP-000",
    active: true,
  },
  {
    contact_id: "SUP-003",
    role: "Community mobiliser · Angata Nanyukie",
    scope: "Angata Nanyukie",
    phone_masked: "+254 7XX XXX XXX",
    language_ids: ["samburu"],
    operating_hours: "Tue–Sat 09:00–17:00 EAT",
    escalation_id: "SUP-000",
    active: true,
  },
  {
    contact_id: "SUP-004",
    role: "MOH focal person · Baragoi",
    scope: "Baragoi",
    phone_masked: "+254 7XX XXX XXX",
    language_ids: ["sw", "en", "samburu"],
    operating_hours: "Mon–Fri 08:30–17:00 EAT",
    escalation_id: "SUP-000",
    active: true,
  },
  {
    contact_id: "SUP-005",
    role: "Community officer · Archer's Post",
    scope: "Archer's Post",
    phone_masked: "+254 7XX XXX XXX",
    language_ids: ["samburu", "sw"],
    operating_hours: "Mon–Sat 08:00–18:00 EAT",
    escalation_id: "SUP-000",
    active: true,
  },
];

/* ---------------------------------------------------------------- history */

export const HISTORY: readonly DemoHistoryEntry[] = [
  {
    date: "2026-08-10",
    community_id: "COM-SMBC",
    type: "community",
    summary:
      "Community registered (COM-SMBC) with default language Samburu; support contact SUP-001 designated.",
  },
  {
    date: "2026-08-24",
    community_id: "COM-SMBC",
    type: "cohort",
    summary:
      "Cohort GRP-SMBC-PBW-01 added (PBW · household self-guided, 20 participants); devices TAB-SMB-H-001…004 allocated.",
  },
  {
    date: "2026-09-14",
    community_id: "COM-SMBC",
    type: "cohort",
    summary:
      "Cohorts GRP-SMBC-MIL-01 (Mothers-in-law) and GRP-SMBC-HUSB-01 (Husbands) added with FAC-001 and FAC-002 assigned.",
  },
  {
    date: "2026-10-05",
    community_id: "COM-SMBC",
    type: "cohort",
    summary:
      "Cohort GRP-SMBC-PBW-03 added (PBW · household self-guided, target module PBW05); devices TAB-SMB-H-001…004 allocated.",
  },
  {
    date: "2026-10-12",
    community_id: "COM-SMBC",
    type: "facilitator",
    summary:
      "FAC-003 relocated to Suguta Marmar (GRP-SGTM-MIL-01); custodianship of the GRP-SMBC-PBW-03 household rotation passed to FAC-001.",
  },
  {
    date: "2026-10-15",
    community_id: "COM-SMBC",
    type: "cohort",
    summary:
      "GRP-SMBC-PBW-01 archived after final module PBW12 — roster and event history retained; devices TAB-SMB-H-001…004 reassigned to GRP-SMBC-PBW-03.",
  },
  {
    date: "2026-09-08",
    community_id: "COM-SGTM",
    type: "community",
    summary:
      "Community registered (COM-SGTM); support contact SUP-002 designated.",
  },
  {
    date: "2026-09-14",
    community_id: "COM-SGTM",
    type: "cohort",
    summary:
      "Cohort GRP-SGTM-MIL-01 added (Mothers-in-law) with FAC-004 assigned.",
  },
  {
    date: "2026-09-28",
    community_id: "COM-SGTM",
    type: "cohort",
    summary:
      "Cohort GRP-SGTM-PBW-01 added (PBW · household self-guided); devices TAB-SMB-H-005…007 allocated with FAC-009 as rotation custodian.",
  },
  {
    date: "2026-12-23",
    community_id: "COM-SGTM",
    type: "device",
    summary:
      "TAB-SMB-C-003 synced with 14 events still queued after a network outage — batch pending acknowledgement.",
  },
  {
    date: "2026-12-28",
    community_id: "COM-SGTM",
    type: "device",
    summary:
      "TAB-SMB-H-006 overdue for the weekly sync cadence (last sync 6 Dec) — facilitator notified; treat data as incomplete, not missing.",
  },
  {
    date: "2026-09-22",
    community_id: "COM-ANGN",
    type: "community",
    summary:
      "Community registered (COM-ANGN); support contact SUP-003 designated.",
  },
  {
    date: "2026-10-02",
    community_id: "COM-ANGN",
    type: "cohort",
    summary:
      "Cohort GRP-ANGN-HUSB-01 added (Husbands) with FAC-005 assigned.",
  },
  {
    date: "2026-10-16",
    community_id: "COM-ANGN",
    type: "cohort",
    summary:
      "Cohort GRP-ANGN-PBW-02 added (PBW · household self-guided, target module PBW03); devices TAB-SMB-H-008…010 allocated with FAC-006 as rotation custodian.",
  },
  {
    date: "2026-12-20",
    community_id: "COM-ANGN",
    type: "device",
    summary:
      "TAB-SMB-H-009 last successful sync; a 6-event batch failed checksum — retry scheduled at next sync.",
  },
  {
    date: "2026-10-27",
    community_id: "COM-BARG",
    type: "community",
    summary:
      "Community registered (COM-BARG); support contact SUP-004 designated.",
  },
  {
    date: "2026-11-02",
    community_id: "COM-BARG",
    type: "cohort",
    summary:
      "Cohort GRP-BARG-MIL-01 added (Mothers-in-law) with FAC-007 assigned; device TAB-SMB-C-005 allocated.",
  },
  {
    date: "2026-11-05",
    community_id: "COM-BARG",
    type: "facilitator",
    summary:
      "Cohort GRP-BARG-HUSB-01 added; FAC-007 leads both Baragoi cohorts per the approved multi-group rule — prior assignment retained.",
  },
  {
    date: "2026-11-06",
    community_id: "COM-ARCP",
    type: "community",
    summary:
      "Community registered (COM-ARCP); support contact SUP-005 designated.",
  },
  {
    date: "2026-11-09",
    community_id: "COM-ARCP",
    type: "cohort",
    summary:
      "Cohort GRP-ARCP-MIL-01 added (Mothers-in-law) with FAC-008 assigned.",
  },
  {
    date: "2026-11-16",
    community_id: "COM-ARCP",
    type: "cohort",
    summary:
      "Cohort GRP-ARCP-PBW-01 added (PBW · household self-guided) — household rotation tablets pending delivery.",
  },
  {
    date: "2026-12-18",
    community_id: "COM-ARCP",
    type: "cohort",
    summary:
      "GRP-ARCP-HUSB-01 drafted as planned cohort (start 11 Jan 2027) — facilitator to be confirmed before activation.",
  },
];

/* --------------------------------------------------------------- formatting */

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

/** "2026-09-14" → "14 Sep 2026" (no Date parsing — deterministic). */
export const formatDate = (isoDate: string): string => {
  const [y, m, d] = isoDate.split("-").map((n) => Number.parseInt(n, 10));
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

/** "2026-12-27T10:12:00+03:00" → "27 Dec 2026, 10:12 EAT". */
export const formatSync = (iso: string): string => {
  const time = iso.slice(11, 16);
  return `${formatDate(iso.slice(0, 10))}, ${time} EAT`;
};

/** Devices received since the reporting period start (lexicographic ISO compare). */
export const receivedThisPeriod = (device: DemoDevice): boolean =>
  device.last_sync !== null && device.last_sync >= PERIOD_START;

/* ----------------------------------------------------------------- lookups */

export const getCommunity = (id: string): DemoCommunity | undefined =>
  COMMUNITIES.find((c) => c.community_id === id);

export const getCohort = (id: string): DemoCohort | undefined =>
  COHORTS.find((c) => c.group_id === id);

export const getFacilitator = (id: string): DemoFacilitator | undefined =>
  FACILITATORS.find((f) => f.facilitator_id === id);

export const getSupportContact = (id: string): DemoSupportContact | undefined =>
  SUPPORT_CONTACTS.find((s) => s.contact_id === id);

export const devicesForCohort = (groupId: string): DemoDevice[] =>
  DEVICES.filter((d) => d.group_id === groupId);

export const devicesForCommunity = (communityId: string): DemoDevice[] => {
  const groupIds = new Set(
    COHORTS.filter((c) => c.community_id === communityId).map((c) => c.group_id),
  );
  return DEVICES.filter((d) => d.group_id !== null && groupIds.has(d.group_id));
};

export const unassignedDevices = (): DemoDevice[] =>
  DEVICES.filter((d) => d.group_id === null);

/* -------------------------------------------------- register view models */

export interface CommunityRegisterRow {
  community: DemoCommunity;
  supportContact: DemoSupportContact | undefined;
  groupCount: number;
  activeGroupCount: number;
  archivedGroupCount: number;
  plannedGroupCount: number;
  deviceCount: number;
  devicesReceived: number;
  facilitatorCount: number;
}

export const buildRegisterRow = (community: DemoCommunity): CommunityRegisterRow => {
  const cohorts = COHORTS.filter((c) => c.community_id === community.community_id);
  const devices = devicesForCommunity(community.community_id);
  const facilitatorIds = new Set(
    cohorts
      .map((c) => c.facilitator_id)
      .filter((id): id is string => id !== null),
  );
  return {
    community,
    supportContact: getSupportContact(community.support_contact_id),
    groupCount: cohorts.length,
    activeGroupCount: cohorts.filter((c) => c.status === "active").length,
    archivedGroupCount: cohorts.filter((c) => c.status === "archived").length,
    plannedGroupCount: cohorts.filter((c) => c.status === "planned").length,
    deviceCount: devices.length,
    devicesReceived: devices.filter(receivedThisPeriod).length,
    facilitatorCount: facilitatorIds.size,
  };
};

export const getRegisterRows = (): CommunityRegisterRow[] =>
  COMMUNITIES.map(buildRegisterRow);

export interface RegisterStats {
  communities: number;
  cohorts: number;
  activeCohorts: number;
  plannedCohorts: number;
  archivedCohorts: number;
  audienceCounts: Record<Audience, number>;
  devicesAssigned: number;
  devicesTotal: number;
  devicesUnassigned: number;
  devicesReceived: number;
}

export const getRegisterStats = (): RegisterStats => {
  const assigned = DEVICES.filter((d) => d.group_id !== null);
  const audienceCounts: Record<Audience, number> = { MIL: 0, HUSBAND: 0, PBW: 0 };
  for (const cohort of COHORTS) {
    if (cohort.status !== "archived") audienceCounts[cohort.audience] += 1;
  }
  return {
    communities: COMMUNITIES.length,
    cohorts: COHORTS.length,
    activeCohorts: COHORTS.filter((c) => c.status === "active").length,
    plannedCohorts: COHORTS.filter((c) => c.status === "planned").length,
    archivedCohorts: COHORTS.filter((c) => c.status === "archived").length,
    audienceCounts,
    devicesAssigned: assigned.length,
    devicesTotal: DEVICES.length,
    devicesUnassigned: DEVICES.length - assigned.length,
    devicesReceived: assigned.filter(receivedThisPeriod).length,
  };
};

/* -------------------------------------------------- detail view models */

export interface CohortView {
  cohort: DemoCohort;
  facilitator: DemoFacilitator | null;
  devices: DemoDevice[];
}

export interface CohortIssue {
  cohortId: string;
  issue: string;
}

export interface CommunityDetail {
  community: DemoCommunity;
  supportContact: DemoSupportContact | undefined;
  escalation: DemoSupportContact | undefined;
  cohortViews: CohortView[];
  devices: DemoDevice[];
  receivedInPeriod: number;
  facilitators: DemoFacilitator[];
  cohortIssues: CohortIssue[];
  history: DemoHistoryEntry[];
  rosterTotal: number;
}

export const getCommunityDetail = (id: string): CommunityDetail | null => {
  const community = getCommunity(id);
  if (!community) return null;

  const cohorts = COHORTS.filter((c) => c.community_id === id);
  const cohortViews: CohortView[] = cohorts.map((cohort) => ({
    cohort,
    facilitator: cohort.facilitator_id ? getFacilitator(cohort.facilitator_id) ?? null : null,
    devices: devicesForCohort(cohort.group_id),
  }));

  const devices = devicesForCommunity(id);
  const facilitatorIds = new Set(
    cohorts
      .map((c) => c.facilitator_id)
      .filter((fid): fid is string => fid !== null),
  );

  const cohortIssues: CohortIssue[] = cohortViews
    .filter((v) => v.cohort.status !== "archived")
    .flatMap((v) => {
      const issues: CohortIssue[] = [];
      if (!v.facilitator) {
        issues.push({
          cohortId: v.cohort.group_id,
          issue: "No facilitator assigned — confirm before the start date.",
        });
      }
      if (v.devices.length === 0) {
        issues.push({
          cohortId: v.cohort.group_id,
          issue: `No devices allocated${
            v.cohort.delivery_mode === "self-guided"
              ? " — household rotation tablets required"
              : ""
          }.`,
        });
      }
      return issues;
    });

  const supportContact = getSupportContact(community.support_contact_id);

  return {
    community,
    supportContact,
    escalation: supportContact?.escalation_id
      ? getSupportContact(supportContact.escalation_id)
      : undefined,
    cohortViews,
    devices,
    receivedInPeriod: devices.filter(receivedThisPeriod).length,
    facilitators: [...facilitatorIds]
      .map((fid) => getFacilitator(fid))
      .filter((f): f is DemoFacilitator => f !== undefined),
    cohortIssues,
    history: HISTORY.filter((h) => h.community_id === id).sort((a, b) =>
      b.date.localeCompare(a.date),
    ),
    rosterTotal: cohorts.reduce((sum, c) => sum + (c.roster_size ?? 0), 0),
  };
};
