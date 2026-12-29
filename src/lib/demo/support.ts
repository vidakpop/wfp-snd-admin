/**
 * Demo fixtures — Support contacts & escalation (ticket WFP-42, admin brief §05).
 *
 * Deterministic synthetic data for the tablet help directory and the admin
 * support queue until the FastAPI backend is connected (see src/lib/api.ts).
 * Phones are masked per programme privacy policy (+254 7XX XXX XXX); the
 * underlying numbers exist only as opaque msisdn_hash references. Zero real
 * personal data.
 */

/* ---------- Reference data (scoped to support contacts) ---------- */

export interface SupportCommunity {
  community_id: string;
  name: string;
}

/** Demo community roster — Samburu County (admin brief §03). */
/** Communities derive from the canonical registry (no redefined records). */
export const SUPPORT_COMMUNITIES: readonly SupportCommunity[] = COMMUNITIES.map((c) => ({
  community_id: c.community_id,
  name: c.display_name,
}));

/** Demo group roster with community and audience (admin brief §03). */
/** Help-directory scope sample — group ids, communities and audiences derive
 * from the canonical registry (no redefined group records). */
export const SUPPORT_GROUPS: readonly {
  group_id: string;
  community_id: string;
  audience: "MIL" | "HUSBAND" | "PBW";
}[] = GROUPS.filter((g) =>
  ["GRP-SMBC-MIL-01", "GRP-SMBC-HUSB-01", "GRP-SMBC-PBW-03"].includes(g.group_id),
).map((g) => ({
  group_id: g.group_id,
  community_id: g.community_id,
  audience: g.audience,
}));

/** Help-desk languages (admin brief §05). */
export const SUPPORT_LANGUAGES: readonly string[] = [
  "en",
  "sw",
  "samburu",
  "turkana",
  "maasai",
];

/** Synthetic staff references — incident owners (no real names, ever). */
export const INCIDENT_OWNERS: readonly string[] = [
  "OPS-01 · Field operations",
  "OPS-02 · Community liaison",
  "TEC-01 · Technical support",
];

/** Data as-of for this screen: last roster/config sync and incident intake. */
import { COMMUNITIES, GROUPS } from "./registry";

export const SUPPORT_AS_OF = "28 Dec 2026, 08:00";

/* ---------- Help directory ---------- */

export type SupportScopeType = "community" | "group" | "global";
export type SupportContactStatus = "active" | "inactive";

export interface SupportContact {
  /** Stable contact ID (SUP-001…); IDs are never reused. */
  contact_id: string;
  /** Role shown on the tablet help screen, e.g. "Field support". */
  role: string;
  scope_type: SupportScopeType;
  /** Community served (community/group scope only). */
  community_id: string | null;
  /** Group served (group scope only). */
  group_id: string | null;
  /** Masked display number; the stored MSISDN exists only as msisdn_hash. */
  phone_masked: string;
  /** Opaque hash reference for the stored number (never displayed). */
  msisdn_hash: string;
  /** Languages this contact answers in. */
  languages: string[];
  /** Operating hours (EAT). */
  operating_hours: string;
  /** Active from (inclusive, YYYY-MM-DD). */
  active_from: string;
  /** Active until (inclusive, YYYY-MM-DD); null = ongoing. */
  active_to: string | null;
  /** Escalation number shown when the contact is unavailable; null = none. */
  escalation_phone_masked: string | null;
  /** Tablet help-screen display order; 1 = listed first. */
  display_priority: number;
  status: SupportContactStatus;
}

/**
 * Demo help directory — 6 contacts across programme-wide, community and
 * group scopes, mirroring the walkthrough table (Field support / Technical
 * lead, masked phones, operating hours, active status).
 */
export const SUPPORT_CONTACTS: readonly SupportContact[] = [
  {
    contact_id: "SUP-001",
    role: "Technical lead",
    scope_type: "global",
    community_id: null,
    group_id: null,
    phone_masked: "+254 7XX XXX XXX",
    msisdn_hash: "sha256:sup-001",
    languages: ["en", "sw"],
    operating_hours: "Mon–Fri 08:00–17:00",
    active_from: "2026-09-01",
    active_to: null,
    escalation_phone_masked: null,
    display_priority: 10,
    status: "active",
  },
  {
    contact_id: "SUP-002",
    role: "Field support",
    scope_type: "community",
    community_id: "COM-SMBC",
    group_id: null,
    phone_masked: "+254 7XX XXX XXX",
    msisdn_hash: "sha256:sup-002",
    languages: ["sw", "samburu"],
    operating_hours: "Mon–Sat 08:00–17:00",
    active_from: "2026-09-01",
    active_to: null,
    escalation_phone_masked: "+254 7XX XXX XXX",
    display_priority: 1,
    status: "active",
  },
  {
    contact_id: "SUP-003",
    role: "Field support",
    scope_type: "community",
    community_id: "COM-SGTM",
    group_id: null,
    phone_masked: "+254 7XX XXX XXX",
    msisdn_hash: "sha256:sup-003",
    languages: ["samburu", "sw"],
    operating_hours: "Mon–Sat 08:00–17:00",
    active_from: "2026-09-15",
    active_to: null,
    escalation_phone_masked: "+254 7XX XXX XXX",
    display_priority: 2,
    status: "active",
  },
  {
    contact_id: "SUP-004",
    role: "Field support",
    scope_type: "community",
    community_id: "COM-ANGN",
    group_id: null,
    phone_masked: "+254 7XX XXX XXX",
    msisdn_hash: "sha256:sup-004",
    languages: ["samburu", "turkana", "sw"],
    operating_hours: "Mon–Sat 08:00–17:00",
    active_from: "2026-10-01",
    active_to: null,
    escalation_phone_masked: "+254 7XX XXX XXX",
    display_priority: 3,
    status: "active",
  },
  {
    contact_id: "SUP-005",
    role: "Household rotation helpdesk",
    scope_type: "group",
    community_id: "COM-SMBC",
    group_id: "GRP-SMBC-PBW-03",
    phone_masked: "+254 7XX XXX XXX",
    msisdn_hash: "sha256:sup-005",
    languages: ["sw", "samburu"],
    operating_hours: "Mon–Fri 09:00–16:00",
    active_from: "2026-10-15",
    active_to: null,
    escalation_phone_masked: "+254 7XX XXX XXX",
    display_priority: 4,
    status: "active",
  },
  {
    contact_id: "SUP-006",
    role: "Field support",
    scope_type: "community",
    community_id: "COM-BARG",
    group_id: null,
    phone_masked: "+254 7XX XXX XXX",
    msisdn_hash: "sha256:sup-006",
    languages: ["samburu", "turkana"],
    operating_hours: "Mon–Fri 08:00–17:00",
    active_from: "2026-09-01",
    active_to: "2026-11-30",
    escalation_phone_masked: "+254 7XX XXX XXX",
    display_priority: 5,
    status: "inactive",
  },
];

/* ---------- Admin support queue ---------- */

export type IncidentStatus = "open" | "acknowledged" | "resolved";

/** Incident status flow (admin brief §05): open → acknowledged → resolved. */
export const INCIDENT_STATUS_FLOW: readonly IncidentStatus[] = [
  "open",
  "acknowledged",
  "resolved",
];

export type IncidentSeverity = "low" | "medium" | "high" | "critical";

export type IncidentIssueType =
  | "hardware"
  | "battery"
  | "sync"
  | "app"
  | "content"
  | "roster"
  | "help_contact"
  | "other";

export const INCIDENT_ISSUE_LABELS: Record<IncidentIssueType, string> = {
  hardware: "Hardware damage",
  battery: "Battery / charging",
  sync: "Sync failure",
  app: "App crash",
  content: "Content playback",
  roster: "Roster / assignment",
  help_contact: "Help contact",
  other: "Other",
};

export type IncidentReferenceType = "device" | "participant" | "facilitator";

export interface SupportIncident {
  ticket_id: string;
  reference_type: IncidentReferenceType;
  /** Device or pseudonymous user reference (codes only, never names). */
  reference_id: string;
  community_id: string;
  issue_type: IncidentIssueType;
  /** Short operational summary — no personal narratives (admin brief §05). */
  summary: string;
  severity: IncidentSeverity;
  /** Staff reference; null = unassigned. */
  owner: string | null;
  status: IncidentStatus;
  /** EAT timestamps (ISO 8601, +03:00 offset). */
  opened_at: string;
  acknowledged_at: string | null;
  resolved_at: string | null;
  /** Recorded on resolve; factual and operational only. */
  resolution: string | null;
}

/** Demo support queue — 5 incidents linked to facilitator tablets (registry fleet). */
export const SUPPORT_INCIDENTS: readonly SupportIncident[] = [
  {
    ticket_id: "INC-2026-007",
    reference_type: "device",
    reference_id: "TAB-SMB-C-001",
    community_id: "COM-SMBC",
    issue_type: "hardware",
    summary:
      "Tablet will not power on after overnight charge; charging cable and adapter swapped with no change.",
    severity: "critical",
    owner: "TEC-01 · Technical support",
    status: "resolved",
    opened_at: "2026-12-05T09:15+03:00",
    acknowledged_at: "2026-12-05T09:40+03:00",
    resolved_at: "2026-12-09T14:20+03:00",
    resolution:
      "Charging cable and adapter swapped from the hub spare kit (TAB-SMB-C-010); the tablet itself tested healthy and stayed with custodian FAC-001 — no device swap needed. Faulty cable collected at the Maralal office.",
  },
  {
    ticket_id: "INC-2026-014",
    reference_type: "device",
    reference_id: "TAB-SMB-C-003",
    community_id: "COM-SGTM",
    issue_type: "sync",
    summary:
      "Repeated sync_batch_error since 21 Dec; queue replayed successfully on the 24 Dec sync with 1 event still retained locally (schema mismatch under review).",
    severity: "high",
    owner: "OPS-01 · Field operations",
    status: "acknowledged",
    opened_at: "2026-12-22T08:30+03:00",
    acknowledged_at: "2026-12-22T11:05+03:00",
    resolved_at: null,
    resolution: null,
  },
  {
    ticket_id: "INC-2026-018",
    reference_type: "device",
    reference_id: "TAB-SMB-C-007",
    community_id: "COM-BARG",
    issue_type: "content",
    summary:
      "Module video stalls on the installed content version; audio narration and questions play normally.",
    severity: "medium",
    owner: "OPS-02 · Community liaison",
    status: "open",
    opened_at: "2026-12-26T16:45+03:00",
    acknowledged_at: null,
    resolved_at: null,
    resolution: null,
  },
  {
    ticket_id: "INC-2026-021",
    reference_type: "device",
    reference_id: "TAB-SMB-C-009",
    community_id: "COM-SGTM",
    issue_type: "help_contact",
    summary:
      "Help screen shows a superseded field-support number after the latest roster sync; cached contact list is stale.",
    severity: "low",
    owner: null,
    status: "open",
    opened_at: "2026-12-27T10:10+03:00",
    acknowledged_at: null,
    resolved_at: null,
    resolution: null,
  },
  {
    ticket_id: "INC-2026-023",
    reference_type: "device",
    reference_id: "TAB-SMB-C-010",
    community_id: "COM-SMBC",
    issue_type: "sync",
    summary:
      "Batch B-0902 (44 events) failed the server-side commit on 20 Nov (E-SRV-UNAVAILABLE); device retrying with exponential backoff and not yet re-received. 128 events retained locally.",
    severity: "high",
    owner: "OPS-01 · Field operations",
    status: "acknowledged",
    opened_at: "2026-11-20T18:10+03:00",
    acknowledged_at: "2026-11-21T09:05+03:00",
    resolved_at: null,
    resolution: null,
  },
];

/* ---------- Helpers ---------- */

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/** "2026-09-01" or "2026-12-22T08:30+03:00" → "01 Sep 2026" (EAT wall clock). */
export function formatDateEAT(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d} ${MONTHS[Number(m) - 1]} ${y}`;
}

/** "2026-12-22T08:30+03:00" → "22 Dec 2026, 08:30 EAT". */
export function formatDateTimeEAT(iso: string): string {
  return `${formatDateEAT(iso)}, ${iso.slice(11, 16)} EAT`;
}

/** Current EAT wall clock as an ISO 8601 timestamp (stamps demo actions). */
export function nowEatTimestamp(): string {
  return `${new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString().slice(0, 16)}+03:00`;
}

/** Community display name, or null when the scope is programme-wide. */
export function supportCommunityName(communityId: string | null): string | null {
  return (
    SUPPORT_COMMUNITIES.find((c) => c.community_id === communityId)?.name ?? null
  );
}

/** Human scope label: community name, group ID + community, or "Programme-wide". */
export function scopeLabel(contact: SupportContact): string {
  if (contact.scope_type === "global") return "Programme-wide";
  if (contact.scope_type === "group") {
    const community = supportCommunityName(contact.community_id);
    return community ? `${contact.group_id} · ${community}` : (contact.group_id ?? "—");
  }
  return supportCommunityName(contact.community_id) ?? "—";
}

/** Next free contact ID after the existing set (SUP-007, SUP-008, …). */
export function nextContactId(existing: readonly SupportContact[]): string {
  const max = existing.reduce((acc, c) => {
    const n = Number(c.contact_id.slice(4));
    return Number.isFinite(n) ? Math.max(acc, n) : acc;
  }, 0);
  return `SUP-${String(max + 1).padStart(3, "0")}`;
}

/**
 * Demo-mode phone handling: whatever the operator enters, the portal stores
 * and displays the masked form only — full numbers are never persisted,
 * displayed or exported. Returns null for empty input.
 */
export function maskPhoneInput(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (raw.trim() === "" || digits.length === 0) return null;
  return "+254 7XX XXX XXX";
}
