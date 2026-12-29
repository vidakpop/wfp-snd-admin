/**
 * Administration demo fixtures (ticket WFP-50 · admin brief §14).
 * Deterministic synthetic data for the roles & permissions matrix, staff
 * accounts, audit trail and settings sections.
 *
 * ZERO real personal data: staff names are synthetic, e-mail addresses use
 * the reserved .example.org domain, participant references are codes only
 * and no phone number is ever present in this module.
 */

/** As-of stamp for the data freshness note (EAT). */
export const ADMIN_AS_OF = "28 Dec 2026, 18:00";

/* ------------------------------------------------------------------ */
/* Roles & permissions matrix — admin brief §14, wording followed       */
/* exactly. Never only hidden navigation: scopes are enforced by the   */
/* FastAPI backend on every request.                                   */
/* ------------------------------------------------------------------ */

export interface RoleMatrixRow {
  key: string;
  role: string;
  /** Where the role operates (surface) — from the walkthrough screen. */
  surface: string;
  /** §14 "Allowed capabilities (proposed)" — exact. */
  coreRights: string[];
  /** §14 restrictions plus the walkthrough screen restrictions. */
  restrictions: string[];
}

export const ROLE_MATRIX: RoleMatrixRow[] = [
  {
    key: "system-administrator",
    role: "System administrator",
    surface: "Full portal — staff, devices, settings, security, audit, backup",
    coreRights: [
      "Manage staff access, device provisioning, settings, security, audit and backup",
    ],
    restrictions: ["No unrestricted routine PII export by default"],
  },
  {
    key: "programme-manager",
    role: "Programme manager",
    surface: "Portal — assigned communities and groups",
    coreRights: [
      "Community / group assignments",
      "Authorised roster management",
      "Device monitoring",
      "Approved metrics and reports",
      "Incident follow-up",
    ],
    restrictions: ["Approved roster only"],
  },
  {
    key: "content-editor-reviewer-publisher",
    role: "Content editor / reviewer / publisher",
    surface: "Content workspace only",
    coreRights: [
      "Draft, upload and review assets",
      "Designated publisher releases approved packages",
    ],
    restrictions: ["No participant phone lists", "No unrelated PII"],
  },
  {
    key: "monitoring-evaluation",
    role: "Monitoring & evaluation",
    surface: "Analytics and exports — pseudonymous IDs only",
    coreRights: [
      "Pseudonymous data analysis",
      "Export of authorised reports",
      "Data quality review",
    ],
    restrictions: ["No phone access by default", "No phone or PIN in exports"],
  },
  {
    key: "facilitator",
    role: "Facilitator",
    surface: "Tablet-first; optional portal access per assignment",
    coreRights: [
      "Tablet-only scoped roster and sessions",
      "Optional portal access only if approved, limited to assigned groups",
    ],
    restrictions: ["No global dashboard"],
  },
];

/** Walkthrough "Separation" notes shown under the role matrix. */
export const SEPARATION_NOTES = [
  "Server-side least privilege, named accounts, MFA and account revocation.",
  "Content staff do not access phones; analysts use pseudonymous IDs.",
];

/* ------------------------------------------------------------------ */
/* Staff accounts — named users, MFA required, revocation, session     */
/* timeout. All data synthetic.                                        */
/* ------------------------------------------------------------------ */

export type StaffRoleName =
  | "System administrator"
  | "Programme manager"
  | "Content editor"
  | "Content reviewer"
  | "Content publisher"
  | "Monitoring & evaluation"
  | "Facilitator";

export type MfaStatus = "Enforced" | "Enrollment pending";
export type AccountStatus = "Active" | "Revoked";

export interface StaffAccount {
  id: string;
  name: string;
  email: string;
  role: StaffRoleName;
  /** Server-enforced data scope for this account. */
  scope: string;
  scopeNote?: string;
  mfa: MfaStatus;
  /** "—" when the account has never signed in (hint explains why). */
  lastLogin: string;
  lastLoginHint?: string;
  status: AccountStatus;
  statusNote?: string;
}

export const STAFF_ACCOUNTS: StaffAccount[] = [
  {
    id: "STF-001",
    name: "Alice Wanjiru",
    email: "alice.wanjiru@snd.example.org",
    role: "System administrator",
    scope: "All communities · devices · settings",
    mfa: "Enforced",
    lastLogin: "28 Dec 2026, 08:58 EAT",
    status: "Active",
  },
  {
    id: "STF-002",
    name: "Brian Kipchumba",
    email: "brian.kipchumba@snd.example.org",
    role: "Programme manager",
    scope: "Maralal Central · Suguta Marmar",
    mfa: "Enforced",
    lastLogin: "27 Dec 2026, 17:22 EAT",
    status: "Active",
  },
  {
    id: "STF-003",
    name: "Caroline Nasimiyu",
    email: "caroline.nasimiyu@snd.example.org",
    role: "Programme manager",
    scope: "Baragoi · Angata Nanyukie · Archer's Post",
    mfa: "Enforced",
    lastLogin: "28 Dec 2026, 07:46 EAT",
    status: "Active",
  },
  {
    id: "STF-004",
    name: "Daniel Sironka",
    email: "daniel.sironka@snd.example.org",
    role: "Content editor",
    scope: "Module drafts & assets only",
    scopeNote: "No roster or contact access",
    mfa: "Enforced",
    lastLogin: "28 Dec 2026, 10:05 EAT",
    status: "Active",
  },
  {
    id: "STF-005",
    name: "Esther Lemayian",
    email: "esther.lemayian@snd.example.org",
    role: "Content reviewer",
    scope: "Review queue only",
    scopeNote: "Cannot publish or release packages",
    mfa: "Enforced",
    lastLogin: "27 Dec 2026, 15:31 EAT",
    status: "Active",
  },
  {
    id: "STF-006",
    name: "Felix Barasa",
    email: "felix.barasa@snd.example.org",
    role: "Content publisher",
    scope: "Designated publisher — approved packages only",
    mfa: "Enforced",
    lastLogin: "27 Dec 2026, 17:40 EAT",
    status: "Active",
  },
  {
    id: "STF-007",
    name: "Grace Parantai",
    email: "grace.parantai@snd.example.org",
    role: "Monitoring & evaluation",
    scope: "Pseudonymous analysis · authorised exports",
    scopeNote: "No phone access by default",
    mfa: "Enforced",
    lastLogin: "28 Dec 2026, 11:18 EAT",
    status: "Active",
  },
  {
    id: "STF-008",
    name: "Grace Naserian",
    email: "grace.naserian@snd.example.org",
    role: "Facilitator",
    scope: "GRP-SMBC-MIL-01 · GRP-SMBC-PBW-03 · tablet TAB-SMB-C-001",
    scopeNote: "Optional limited portal access per assignment — no global dashboard",
    mfa: "Enforced",
    lastLogin: "25 Dec 2026, 14:26 EAT",
    status: "Active",
  },
  {
    id: "STF-009",
    name: "Peter Lemoi",
    email: "peter.lemoi@snd.example.org",
    role: "Facilitator",
    scope: "GRP-SMBC-HUSB-01 · tablet TAB-SMB-C-002",
    scopeNote: "Optional limited portal access per assignment — no global dashboard",
    mfa: "Enrollment pending",
    lastLogin: "—",
    lastLoginHint: "Invited 27 Dec 2026 · MFA enrollment due within 72 hours",
    status: "Active",
  },
  {
    id: "STF-010",
    name: "Isaac Kipkorir",
    email: "isaac.kipkorir@snd.example.org",
    role: "Content editor",
    scope: "—",
    mfa: "Enforced",
    lastLogin: "11 Dec 2026, 09:20 EAT",
    status: "Revoked",
    statusNote: "Revoked 12 Dec 2026 (offboarding) · sessions terminated",
  },
];

/** Session & MFA policy note rendered under the staff accounts table. */
export const SESSION_POLICY =
  "Idle portal sessions expire after 30 minutes; privileged actions (staff changes, settings, exports) require a fresh MFA challenge. MFA enrollment is required within 72 hours of invitation — accounts without MFA cannot export data.";

/* ------------------------------------------------------------------ */
/* Audit log — timestamp, actor, action type, target entity, detail.  */
/* Import history included. Sorted newest first (deterministic).       */
/* ------------------------------------------------------------------ */

export type AuditActionType =
  | "import"
  | "edit"
  | "consent change"
  | "publish"
  | "export"
  | "login"
  | "privileged access";

export interface AuditEvent {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: StaffRoleName | "System";
  actionType: AuditActionType;
  target: string;
  detail: string;
}

export const AUDIT_EVENTS: AuditEvent[] = [
  {
    id: "AUD-2026-0450",
    timestamp: "28 Dec 2026, 11:18 EAT",
    actor: "Grace Parantai",
    actorRole: "Monitoring & evaluation",
    actionType: "export",
    target: "ExportAudit EXP-2026-0142",
    detail:
      "Approved aggregate report generated (CSV · pseudonymous IDs · small cells suppressed).",
  },
  {
    id: "AUD-2026-0449",
    timestamp: "28 Dec 2026, 10:05 EAT",
    actor: "Daniel Sironka",
    actorRole: "Content editor",
    actionType: "edit",
    target: "ModuleVersion MIL03 · v1.0.0-draft",
    detail: "Content draft saved; 12 of 14 screens complete.",
  },
  {
    id: "AUD-2026-0448",
    timestamp: "28 Dec 2026, 09:40 EAT",
    actor: "Brian Kipchumba",
    actorRole: "Programme manager",
    actionType: "import",
    target: "RosterVersion GRP-SMBC-MIL-01 · v3",
    detail:
      "Roster imported: 18 rows accepted, 1 duplicate code flagged for review.",
  },
  {
    id: "AUD-2026-0447",
    timestamp: "28 Dec 2026, 08:58 EAT",
    actor: "Alice Wanjiru",
    actorRole: "System administrator",
    actionType: "login",
    target: "Session",
    detail: "MFA sign-in (TOTP) from admin workstation.",
  },
  {
    id: "AUD-2026-0446",
    timestamp: "28 Dec 2026, 08:10 EAT",
    actor: "Alice Wanjiru",
    actorRole: "System administrator",
    actionType: "privileged access",
    target: "Device TAB-SMB-C-004",
    detail:
      "Lost-ACK investigation: sync diagnostics reviewed; safe retry confirmed for the next connectivity window (see alert ALT-001). Device not revoked.",
  },
  {
    id: "AUD-2026-0445",
    timestamp: "28 Dec 2026, 07:32 EAT",
    actor: "Grace Parantai",
    actorRole: "Monitoring & evaluation",
    actionType: "login",
    target: "Session",
    detail: "MFA sign-in (TOTP).",
  },
  {
    id: "AUD-2026-0444",
    timestamp: "27 Dec 2026, 17:40 EAT",
    actor: "Felix Barasa",
    actorRole: "Content publisher",
    actionType: "publish",
    target: "ModuleVersion HUSB01 · v1.0.0",
    detail:
      "Approved package released to tablets; manifest checksum verified.",
  },
  {
    id: "AUD-2026-0443",
    timestamp: "27 Dec 2026, 16:22 EAT",
    actor: "Caroline Nasimiyu",
    actorRole: "Programme manager",
    actionType: "consent change",
    target: "Consent GRP-SMBC-PBW-03-P07",
    detail: "IVR consent withdrawn via call-back; further dispatch halted.",
  },
  {
    id: "AUD-2026-0442",
    timestamp: "27 Dec 2026, 15:31 EAT",
    actor: "Esther Lemayian",
    actorRole: "Content reviewer",
    actionType: "edit",
    target: "Screen HUSB01-S03",
    detail: "Read-aloud timing corrected in review; screen returned to editor.",
  },
  {
    id: "AUD-2026-0441",
    timestamp: "27 Dec 2026, 12:47 EAT",
    actor: "Alice Wanjiru",
    actorRole: "System administrator",
    actionType: "privileged access",
    target: "Staff account STF-009",
    detail:
      "Invitation issued: P. Lemoi (facilitator · GRP-SMBC-HUSB-01); MFA enrollment due within 72 hours.",
  },
  {
    id: "AUD-2026-0440",
    timestamp: "27 Dec 2026, 07:46 EAT",
    actor: "Caroline Nasimiyu",
    actorRole: "Programme manager",
    actionType: "login",
    target: "Session",
    detail: "MFA sign-in (TOTP).",
  },
  {
    id: "AUD-2026-0439",
    timestamp: "26 Dec 2026, 18:05 EAT",
    actor: "Alice Wanjiru",
    actorRole: "System administrator",
    actionType: "privileged access",
    target: "Settings",
    detail:
      "Session timeout policy confirmed with project governance (30 minutes idle).",
  },
  {
    id: "AUD-2026-0438",
    timestamp: "26 Dec 2026, 16:40 EAT",
    actor: "Grace Parantai",
    actorRole: "Monitoring & evaluation",
    actionType: "export",
    target: "ExportAudit EXP-2026-0139",
    detail:
      "Data-quality review export: attendance coverage by group (pseudonymous IDs).",
  },
  {
    id: "AUD-2026-0437",
    timestamp: "26 Dec 2026, 11:12 EAT",
    actor: "Daniel Sironka",
    actorRole: "Content editor",
    actionType: "edit",
    target: "Asset MIL04-AUDIO-SAM",
    detail: "Replacement narration uploaded (samburu); checksum recorded.",
  },
  {
    id: "AUD-2026-0436",
    timestamp: "26 Dec 2026, 09:26 EAT",
    actor: "Brian Kipchumba",
    actorRole: "Programme manager",
    actionType: "edit",
    target: "Assignment GRP-SMBC-PBW-03",
    detail:
      "Facilitator handover recorded: FAC-003 → FAC-001 (custodianship effective 12 Oct 2026; entry backfilled from the field register).",
  },
  {
    id: "AUD-2026-0435",
    timestamp: "25 Dec 2026, 14:26 EAT",
    actor: "Grace Naserian",
    actorRole: "Facilitator",
    actionType: "login",
    target: "Session",
    detail:
      "Limited portal sign-in: assigned group GRP-SMBC-MIL-01 only; no global dashboard.",
  },
  {
    id: "AUD-2026-0434",
    timestamp: "25 Dec 2026, 10:03 EAT",
    actor: "Felix Barasa",
    actorRole: "Content publisher",
    actionType: "publish",
    target: "Asset MIL02-JINGLE-SAM-v01",
    detail: "Jingle package released; version pinned for offline sync.",
  },
  {
    id: "AUD-2026-0433",
    timestamp: "24 Dec 2026, 17:55 EAT",
    actor: "Caroline Nasimiyu",
    actorRole: "Programme manager",
    actionType: "consent change",
    target: "Consent GRP-SMBC-MIL-01-P03",
    detail:
      "Registration consent recorded at group session (separate from IVR consent).",
  },
  {
    id: "AUD-2026-0432",
    timestamp: "24 Dec 2026, 09:31 EAT",
    actor: "Alice Wanjiru",
    actorRole: "System administrator",
    actionType: "privileged access",
    target: "Staff account STF-010",
    detail:
      "Staff account revoked: I. Kipkorir (content editor · offboarding); sessions terminated.",
  },
  {
    id: "AUD-2026-0431",
    timestamp: "23 Dec 2026, 15:08 EAT",
    actor: "Esther Lemayian",
    actorRole: "Content reviewer",
    actionType: "edit",
    target: "ModuleVersion PBW07 · v1.0.0-draft",
    detail: "Review notes added; approval withheld pending translation check.",
  },
  {
    id: "AUD-2026-0430",
    timestamp: "23 Dec 2026, 11:36 EAT",
    actor: "Alice Wanjiru",
    actorRole: "System administrator",
    actionType: "privileged access",
    target: "Backup",
    detail: "Manual backup verified; restore test completed (RPO 24 h · RTO 4 h).",
  },
  {
    id: "AUD-2026-0429",
    timestamp: "22 Dec 2026, 16:44 EAT",
    actor: "Grace Parantai",
    actorRole: "Monitoring & evaluation",
    actionType: "export",
    target: "ExportAudit EXP-2026-0131",
    detail:
      "WFP-requested monthly aggregate generated for review (coded IDs only).",
  },
  {
    id: "AUD-2026-0428",
    timestamp: "22 Dec 2026, 13:19 EAT",
    actor: "Caroline Nasimiyu",
    actorRole: "Programme manager",
    actionType: "import",
    target: "RosterVersion GRP-SMBC-PBW-03 · v12",
    detail:
      "Roster import preview: 48 rows valid, 2 invalid rows rejected (not imported).",
  },
  {
    id: "AUD-2026-0427",
    timestamp: "22 Dec 2026, 10:14 EAT",
    actor: "Brian Kipchumba",
    actorRole: "Programme manager",
    actionType: "import",
    target: "RosterVersion GRP-SMBC-HUSB-01 · v5",
    detail: "Roster imported: 35 rows accepted; no duplicates flagged.",
  },
  {
    id: "AUD-2026-0426",
    timestamp: "22 Dec 2026, 08:52 EAT",
    actor: "Alice Wanjiru",
    actorRole: "System administrator",
    actionType: "login",
    target: "Session",
    detail:
      "Failed sign-in attempt (incorrect MFA code); retries locked for 15 minutes.",
  },
];

/** Walkthrough audit note — what the trail records. */
export const AUDIT_RETENTION_NOTE =
  "Append-only audit trail, retained for 24 months. Imports, edits, consent changes, publishes, exports, logins and privileged access are recorded with actor, action, target entity and detail.";

/* ------------------------------------------------------------------ */
/* Settings — retention, backup and data governance (§14 safeguards).  */
/* ------------------------------------------------------------------ */

export interface SettingRow {
  label: string;
  value: string;
  note: string;
}

export const RETENTION_SETTINGS: SettingRow[] = [
  {
    label: "Engagement events (Session · Attendance · Event)",
    value: "24 months, then de-identified aggregates only",
    note: "Proposed — pending governance sign-off",
  },
  {
    label: "Rosters & consent (RosterVersion · Consent · Contact)",
    value: "Project duration + 6 months",
    note: "Deletion within 30 days of a verified request",
  },
  {
    label: "IVR call detail (IVRAttempt)",
    value: "12 months",
    note: "Consent flags retained for suppression lists",
  },
  {
    label: "Audit trail (admin actions · ExportAudit)",
    value: "24 months, append-only",
    note: "Reviewed quarterly by the system administrator",
  },
];

export const BACKUP_SETTINGS: SettingRow[] = [
  {
    label: "Automated backups",
    value: "Nightly · encrypted at rest (AES-256)",
    note: "Last verified 27 Dec 2026, 23:00 EAT",
  },
  {
    label: "Restore tests",
    value: "Monthly",
    note: "Last test 27 Dec 2026 · RPO 24 h · RTO 4 h",
  },
  {
    label: "Backup retention",
    value: "35 days",
    note: "Off-site copy held in a secondary region",
  },
  {
    label: "Lost device revocation",
    value: "Queued wipe on next sync",
    note: "Takes effect when the device next comes online",
  },
];

export const GOVERNANCE_SETTINGS: SettingRow[] = [
  {
    label: "Data ownership & processing",
    value: "Agreements defined with project governance",
    note: "WFP · MSC · OLM — required before production records",
  },
  {
    label: "Contact & consent separation",
    value:
      "Identifiable contact records and consent kept separate from event logs and analytics",
    note: "Analysts work with pseudonymous IDs only",
  },
  {
    label: "Security & privacy review",
    value: "Required before accepting production participant records",
    note: "Admin brief §15 security acceptance",
  },
  {
    label: "Regulatory alignment",
    value: "Kenya Data Protection Act (2019)",
    note: "Data minimisation, lawful basis, subject requests",
  },
];

/** Proposed-value caveat shown with the settings section. */
export const SETTINGS_SCOPE_NOTE =
  "Retention, deletion and backup windows are proposed values — confirmed with project governance before production use (admin brief §14).";

/** §15 security acceptance — authorisation is a server concern. */
export const SECURITY_ACCEPTANCE = {
  headline:
    "No WFP dashboard access; authorisation is enforced server-side (FastAPI) on every request — never only hidden navigation.",
  detail:
    "A security and privacy review must be conducted before production participant records are accepted. Role-based least privilege, named staff accounts, MFA, revocation and session timeout are enforced server-side; PINs and phone linkage are encrypted at rest; transport and device authentication are secure.",
};

/* ------------------------------------------------------------------ */
/* Security posture — walkthrough "Status … Enabled" chips.           */
/* ------------------------------------------------------------------ */

export interface PostureItem {
  label: string;
  value: string;
}

export const SECURITY_POSTURE: PostureItem[] = [
  { label: "Audit", value: "Enabled" },
  { label: "Role enforcement", value: "Enabled" },
  { label: "Separation of duties", value: "Enabled" },
  { label: "Alerts", value: "Enabled" },
  { label: "Retention & backup", value: "Enabled" },
  { label: "WFP dashboard access", value: "None by default" },
];

export const SECURITY_POSTURE_NOTES = [
  "Server-side least privilege, named accounts, MFA and account revocation.",
  "Internal staff only. No WFP role or access by default; WFP receives reviewed exports only.",
];
