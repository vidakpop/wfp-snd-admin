/**
 * Demo fixtures — Reports & exports (admin brief §12, walkthrough pp. 32–33).
 * Deterministic synthetic data only.
 *
 * Privacy rules baked into every fixture:
 * - Participants appear as pseudonymous codes only — no phone, PIN or name.
 * - Staff names (Davis N., Diana W.) are programme staff, which is allowed.
 * - IVR export carries no contact numbers; answered calls are delivery proxies.
 * - WFP-facing previews demonstrate small-cell suppression (cells with fewer
 *   than 5 individuals are masked as "n<5").
 */

/* ------------------------------------------------------------------ */
/* Shared cut-off constants (one snapshot for the whole demo portal)    */
/* ------------------------------------------------------------------ */

export const DATA_AS_OF = "28 Dec 2026, 16:00";
export const DEVICES_RECEIVED = "17 / 20";
export const DEVICES_PENDING = "TAB-SMB-C-010, TAB-SMB-H-009, TAB-SMB-H-010";
export const SNAPSHOT_VERSION = "v1";
export const SNAPSHOT_ID = "SNAP-2026-12-28-1600";
export const REPORT_PERIOD = "28 Nov – 28 Dec 2026";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

/** Who may receive the report (privacy gate, admin brief §12). */
export type ReportScope = "wfp" | "internal";

export interface PreviewColumn {
  key: string;
  label: string;
}

/** Display-ready cell values ("17 / 20", "68%", "—", "n<5"). */
export type PreviewRow = Record<string, string>;

export interface PreviewSheet {
  name: string;
  columns: PreviewColumn[];
  rows: PreviewRow[];
}

/** Filter summary shown on the preview page; exports inherit these. */
export interface ReportFilterSummary {
  period: string;
  community: string;
  audience: string;
  module: string;
  language: string;
  version: string;
}

export interface ReportDef {
  id: string;
  title: string;
  scope: ReportScope;
  /** Chip label, e.g. "WFP-facing aggregate" / "Internal — restricted". */
  scopeLabel: string;
  description: string;
  /** Preview of selected export columns, one table per sheet. */
  sheets: PreviewSheet[];
  filters: ReportFilterSummary;
  /** Caveats and safeguards rendered under the preview. */
  notes: string[];
  /** Demo file names surfaced by the export buttons. */
  fileNameXlsx: string;
  fileNameCsv: string;
}

export type ExportStatus = "Reviewed" | "Delivered" | "Internal only" | "Superseded";

export interface ExportHistoryEntry {
  id: string;
  reportId: string;
  fileType: "XLSX" | "CSV";
  exportedBy: string;
  role: string;
  /** EAT display string. */
  exportedAt: string;
  /** Cut-off the export was generated from. */
  cutOff: string;
  snapshotVersion: string;
  /** Human-readable filter summary recorded in the audit trail. */
  filtersUsed: string;
  purpose: string;
  status: ExportStatus;
  /** Optional explanation (e.g. why superseded). */
  statusNote?: string;
  /** Demo file name for the simulated download. */
  file: string;
}

/* ------------------------------------------------------------------ */
/* Filter summaries                                                    */
/* ------------------------------------------------------------------ */

const ALL_COMMUNITIES: ReportFilterSummary = {
  period: `${REPORT_PERIOD} (event date)`,
  community: "All communities",
  audience: "All audiences",
  module: "All modules",
  language: "All languages",
  version: "All content versions",
};

const PBW_FILTERS: ReportFilterSummary = {
  period: `${REPORT_PERIOD} (event date)`,
  community: "All communities",
  audience: "PBW",
  module: "PBW01–PBW12",
  language: "All languages",
  version: "v1.0.0",
};

const IVR_CAMPAIGN_FILTERS: ReportFilterSummary = {
  period: `${REPORT_PERIOD} (event date)`,
  community: "All communities",
  audience: "MIL",
  module: "MIL01–MIL02",
  language: "samburu, sw",
  version: "v1.0.0",
};

/* ------------------------------------------------------------------ */
/* Report catalogue (admin brief §12 export table)                     */
/* ------------------------------------------------------------------ */

export const REPORTS: ReportDef[] = [
  {
    id: "executive-summary",
    title: "Executive summary",
    scope: "wfp",
    scopeLabel: "WFP-facing aggregate",
    description:
      "Reporting period headline: as-of sync, expected vs received devices, participants assigned/reached, module completion, group delivery, first-attempt accuracy, skips/replays, IVR reach and stated limitations.",
    sheets: [
      {
        name: "Executive summary",
        columns: [
          { key: "metric", label: "Metric" },
          { key: "value", label: "Value" },
          { key: "denominator", label: "Denominator" },
          { key: "definition", label: "Definition" },
        ],
        rows: [
          {
            metric: "PBW reach",
            value: "144",
            denominator: "200 assigned",
            definition: "Distinct active codes",
          },
          {
            metric: "PBW completion",
            value: "112",
            denominator: "144 started",
            definition: "Started-to-complete",
          },
          {
            metric: "First-attempt accuracy",
            value: "68%",
            denominator: "Scored first answers",
            definition: "Valid answers only",
          },
          {
            metric: "Group sessions delivered",
            value: "14",
            denominator: "25 planned",
            definition: "Session checklist — all facilitator-guided groups (analytics GROUP_SESSIONS)",
          },
          {
            metric: "IVR connected",
            value: "42",
            denominator: "60 attempted",
            definition: "Delivery proxy",
          },
          {
            metric: "Devices received",
            value: "17",
            denominator: "20 assigned",
            definition: "Synced at least once in period",
          },
          {
            metric: "Report limitations",
            value: "—",
            denominator: "—",
            definition:
              "3 devices pending sync; totals provisional until late events arrive",
          },
        ],
      },
      {
        name: "Metadata",
        columns: [
          { key: "field", label: "Field" },
          { key: "value", label: "Value" },
        ],
        rows: [
          { field: "Reporting period", value: `${REPORT_PERIOD} (event date)` },
          { field: "Data received through", value: `${DATA_AS_OF} EAT` },
          { field: "Devices received", value: `${DEVICES_RECEIVED} assigned` },
          { field: "Snapshot version", value: `${SNAPSHOT_ID} · ${SNAPSHOT_VERSION}` },
          { field: "Prepared by", value: "Programme staff (internal)" },
        ],
      },
    ],
    filters: ALL_COMMUNITIES,
    notes: [
      "Every metric shows its denominator; pending or unknown values are shown as “—”, never zero.",
      "WFP receives reviewed aggregate reports through agreed channels — no dashboard access.",
    ],
    fileNameXlsx: "WFP-SND_executive-summary_2026-12-28_v1.xlsx",
    fileNameCsv: "WFP-SND_executive-summary_2026-12-28_v1.csv",
  },
  {
    id: "community-cohort",
    title: "Community & cohort",
    scope: "wfp",
    scopeLabel: "WFP-facing aggregate",
    description:
      "Community/group code, audience, delivery mode, expected participants, unique reached, started, completed, attendance, sync coverage and reporting completeness.",
    sheets: [
      {
        name: "Community & cohort",
        columns: [
          { key: "community", label: "Community" },
          { key: "group", label: "Group" },
          { key: "audience", label: "Audience" },
          { key: "delivery", label: "Delivery mode" },
          { key: "expected", label: "Expected participants" },
          { key: "reached", label: "Unique reached" },
          { key: "started", label: "Started" },
          { key: "completed", label: "Completed" },
          { key: "attendance", label: "Attendance" },
          { key: "sync", label: "Sync coverage" },
          { key: "completeness", label: "Reporting completeness" },
        ],
        rows: [
          {
            community: "Maralal Central",
            group: "GRP-SMBC-MIL-01",
            audience: "MIL",
            delivery: "Facilitator-guided",
            expected: "18",
            reached: "17",
            started: "16",
            completed: "14",
            attendance: "69 / 72",
            sync: "1 / 1 device",
            completeness: "Complete",
          },
          {
            community: "Maralal Central",
            group: "GRP-SMBC-HUSB-01",
            audience: "HUSBAND",
            delivery: "Facilitator-guided",
            expected: "17",
            reached: "16",
            started: "15",
            completed: "13",
            attendance: "27 / 32",
            sync: "1 / 1 device",
            completeness: "Complete",
          },
          {
            community: "Suguta Marmar",
            group: "GRP-SGTM-MIL-01",
            audience: "MIL",
            delivery: "Facilitator-guided",
            expected: "16",
            reached: "15",
            started: "14",
            completed: "12",
            attendance: "14 / 16",
            sync: "1 / 1 device",
            completeness: "Complete",
          },
          {
            community: "Maralal Central",
            group: "GRP-SMBC-PBW-03",
            audience: "PBW",
            delivery: "Self-guided",
            expected: "80",
            reached: "70",
            started: "66",
            completed: "51",
            attendance: "—",
            sync: "4 / 4 devices",
            completeness: "Complete",
          },
          {
            community: "Angata Nanyukie",
            group: "GRP-ANGN-PBW-02",
            audience: "PBW",
            delivery: "Self-guided",
            expected: "40",
            reached: "36",
            started: "32",
            completed: "25",
            attendance: "—",
            sync: "1 / 3 devices",
            completeness: "Partial — 2 devices pending",
          },
          {
            community: "Archer's Post",
            group: "GRP-ARCP-PBW-01",
            audience: "PBW",
            delivery: "Self-guided",
            expected: "30",
            reached: "9",
            started: "n<5",
            completed: "n<5",
            attendance: "—",
            sync: "0 household devices — shares facilitator tablet",
            completeness: "Partial — household tablets pending delivery",
          },
        ],
      },
    ],
    filters: ALL_COMMUNITIES,
    notes: [
      "Attendance is recorded for facilitator-guided sessions only; self-guided cohorts show “—”.",
      "Archer's Post PBW cells are masked (n<5) in the WFP-facing export per the approved small-cell suppression policy.",
    ],
    fileNameXlsx: "WFP-SND_community-cohort_2026-12-28_v1.xlsx",
    fileNameCsv: "WFP-SND_community-cohort_2026-12-28_v1.csv",
  },
  {
    id: "participant-usage",
    title: "Participant usage",
    scope: "internal",
    scopeLabel: "Internal — restricted",
    description:
      "Pseudonymous code, cohort, pathway, login dates, modules started/completed, active duration, counts of answers/replays/skips and checkpoint status. No phone, PIN or name in any export.",
    sheets: [
      {
        name: "Participant usage",
        columns: [
          { key: "code", label: "Participant code" },
          { key: "group", label: "Group" },
          { key: "pathway", label: "Pathway" },
          { key: "firstLogin", label: "First login" },
          { key: "lastLogin", label: "Last login" },
          { key: "started", label: "Modules started" },
          { key: "completed", label: "Modules completed" },
          { key: "activeTime", label: "Active time" },
          { key: "answers", label: "Answers" },
          { key: "replays", label: "Replays" },
          { key: "skips", label: "Skips" },
          { key: "checkpoint", label: "Checkpoint status" },
        ],
        rows: [
          {
            code: "GRP-SMBC-PBW-03-P01",
            group: "GRP-SMBC-PBW-03",
            pathway: "PBW home",
            firstLogin: "25 Dec 2026",
            lastLogin: "27 Dec 2026",
            started: "3 / 12",
            completed: "2 / 12",
            activeTime: "40 min",
            answers: "9",
            replays: "2",
            skips: "0",
            checkpoint: "On track",
          },
          {
            code: "GRP-SMBC-PBW-03-P02",
            group: "GRP-SMBC-PBW-03",
            pathway: "PBW home",
            firstLogin: "05 Dec 2026",
            lastLogin: "18 Dec 2026",
            started: "5 / 12",
            completed: "4 / 12",
            activeTime: "29 min",
            answers: "6",
            replays: "0",
            skips: "1",
            checkpoint: "On track",
          },
          {
            code: "GRP-SMBC-PBW-03-P03",
            group: "GRP-SMBC-PBW-03",
            pathway: "PBW home",
            firstLogin: "08 Dec 2026",
            lastLogin: "22 Dec 2026",
            started: "5 / 12",
            completed: "4 / 12",
            activeTime: "34 min",
            answers: "7",
            replays: "1",
            skips: "0",
            checkpoint: "1 module behind",
          },
          {
            code: "GRP-SMBC-MIL-01-P05",
            group: "GRP-SMBC-MIL-01",
            pathway: "MIL group",
            firstLogin: "—",
            lastLogin: "—",
            started: "—",
            completed: "—",
            activeTime: "—",
            answers: "—",
            replays: "—",
            skips: "—",
            checkpoint: "Attendance-based cohort",
          },
          {
            code: "GRP-SMBC-HUSB-01-P02",
            group: "GRP-SMBC-HUSB-01",
            pathway: "HUSBAND group",
            firstLogin: "—",
            lastLogin: "—",
            started: "—",
            completed: "—",
            activeTime: "—",
            answers: "—",
            replays: "—",
            skips: "—",
            checkpoint: "Attendance-based cohort",
          },
          {
            code: "GRP-ARCP-PBW-01-P04",
            group: "GRP-ARCP-PBW-01",
            pathway: "PBW home",
            firstLogin: "—",
            lastLogin: "—",
            started: "—",
            completed: "—",
            activeTime: "—",
            answers: "—",
            replays: "—",
            skips: "—",
            checkpoint: "Awaiting tablet delivery",
          },
        ],
      },
    ],
    filters: PBW_FILTERS,
    notes: [
      "Restricted: pseudonymous codes only — phone, PIN and name columns do not exist in this export.",
      "Group-session cohorts (MIL, HUSBAND) attribute activity to the facilitator and group; attendance establishes presence, not individual quiz achievement — individual columns show “—”.",
      "GRP-ARCP-PBW-01-P04 has no received activity yet — the Archer's Post cohort shares the facilitator tablet (TAB-SMB-C-008) while household tablets are pending delivery; values are pending, not zero.",
    ],
    fileNameXlsx: "WFP-SND_participant-usage_2026-12-28_v1.xlsx",
    fileNameCsv: "WFP-SND_participant-usage_2026-12-28_v1.csv",
  },
  {
    id: "question-level",
    title: "Question-level detail",
    scope: "internal",
    scopeLabel: "Internal — restricted",
    description:
      "Pseudonymous actor/session, module/screen/question IDs, version, language, attempt index, correctness, active response time and skip status; no answer key or private identifiers unless explicitly authorised.",
    sheets: [
      {
        name: "Question-level detail",
        columns: [
          { key: "actor", label: "Actor (pseudonymous)" },
          { key: "session", label: "Session" },
          { key: "module", label: "Module" },
          { key: "question", label: "Question ID" },
          { key: "version", label: "Version" },
          { key: "language", label: "Language" },
          { key: "attempt", label: "Attempt" },
          { key: "result", label: "Result" },
          { key: "activeTime", label: "Active time" },
          { key: "skip", label: "Skip status" },
        ],
        rows: [
          {
            actor: "GRP-SMBC-PBW-03-P01",
            session: "SELF-0032",
            module: "PBW01",
            question: "PBW01-Q02",
            version: "v1.0.0",
            language: "samburu",
            attempt: "1",
            result: "Incorrect",
            activeTime: "15 s",
            skip: "—",
          },
          {
            actor: "GRP-SMBC-PBW-03-P01",
            session: "SELF-0032",
            module: "PBW01",
            question: "PBW01-Q02",
            version: "v1.0.0",
            language: "samburu",
            attempt: "2",
            result: "Correct",
            activeTime: "9 s",
            skip: "—",
          },
          {
            actor: "GRP-SMBC-PBW-03-P02",
            session: "SELF-0041",
            module: "PBW05",
            question: "PBW05-Q01",
            version: "v1.0.0",
            language: "samburu",
            attempt: "1",
            result: "Correct",
            activeTime: "10 s",
            skip: "—",
          },
          {
            actor: "GRP-SMBC-PBW-03-P02",
            session: "SELF-0121",
            module: "PBW05",
            question: "PBW05-Q05",
            version: "v1.0.0",
            language: "samburu",
            attempt: "1",
            result: "—",
            activeTime: "—",
            skip: "Skipped (explicit)",
          },
          {
            actor: "GRP-SMBC-PBW-03-P02",
            session: "SELF-0121",
            module: "PBW05",
            question: "PBW05-G02-R04",
            version: "v1.0.0",
            language: "samburu",
            attempt: "1",
            result: "Unscored (game reveal)",
            activeTime: "6 s",
            skip: "—",
          },
          {
            actor: "GRP-SMBC-PBW-03-P03",
            session: "SELF-0052",
            module: "PBW05",
            question: "PBW05-Q01",
            version: "v1.0.0",
            language: "samburu",
            attempt: "3",
            result: "Correct",
            activeTime: "7 s",
            skip: "—",
          },
        ],
      },
    ],
    filters: PBW_FILTERS,
    notes: [
      "Historical answers reference the exact content version actually viewed; results are never recalculated against a new answer key.",
      "Game reveals are unscored and never counted as correct responses; explicit skips and unanswered timeouts are tracked separately.",
      "Active time excludes background and idle periods; “—” means no signal received, not zero.",
    ],
    fileNameXlsx: "WFP-SND_question-level_2026-12-28_v1.xlsx",
    fileNameCsv: "WFP-SND_question-level_2026-12-28_v1.csv",
  },
  {
    id: "media-group-games",
    title: "Media & group games",
    scope: "internal",
    scopeLabel: "Internal only",
    description:
      "Media ID, module, play starts/replays/coverage; facilitator session ID, group, attendance count, game turns, aggregate scored results and checklist status.",
    sheets: [
      {
        name: "Media playback",
        columns: [
          { key: "media", label: "Media ID" },
          { key: "module", label: "Module" },
          { key: "language", label: "Language" },
          { key: "playStarts", label: "Play starts" },
          { key: "replays", label: "Replays" },
          { key: "coverage", label: "Median coverage" },
          { key: "completedPlays", label: "Completed plays" },
        ],
        rows: [
          {
            media: "PBW05-VID-MAIN",
            module: "PBW05",
            language: "samburu",
            playStarts: "38",
            replays: "9",
            coverage: "82%",
            completedPlays: "31",
          },
          {
            media: "PBW05-VID-MAIN",
            module: "PBW05",
            language: "sw",
            playStarts: "12",
            replays: "2",
            coverage: "76%",
            completedPlays: "9",
          },
          {
            media: "PBW05-NARR-Q03",
            module: "PBW05",
            language: "samburu",
            playStarts: "44",
            replays: "11",
            coverage: "91%",
            completedPlays: "40",
          },
          {
            media: "MIL03-VID-MAIN",
            module: "MIL03",
            language: "samburu",
            playStarts: "19",
            replays: "4",
            coverage: "88%",
            completedPlays: "16",
          },
          {
            media: "MIL02-JINGLE-SAM-v01",
            module: "MIL02",
            language: "samburu",
            playStarts: "22",
            replays: "6",
            coverage: "100%",
            completedPlays: "22",
          },
        ],
      },
      {
        name: "Group sessions & games",
        columns: [
          { key: "session", label: "Facilitator session" },
          { key: "group", label: "Group" },
          { key: "facilitator", label: "Facilitator" },
          { key: "attendance", label: "Attendance count" },
          { key: "gameTurns", label: "Game turns" },
          { key: "scored", label: "Aggregate scored result" },
          { key: "checklist", label: "Checklist status" },
        ],
        rows: [
          {
            session: "SES-102",
            group: "GRP-SMBC-MIL-01",
            facilitator: "FAC-001",
            attendance: "17 / 18",
            gameTurns: "26 turns",
            scored: "78% aggregate",
            checklist: "Participation complete",
          },
          {
            session: "SES-103",
            group: "GRP-SMBC-MIL-01",
            facilitator: "FAC-001",
            attendance: "16 / 18",
            gameTurns: "24 turns",
            scored: "79% aggregate",
            checklist: "Participation complete",
          },
          {
            session: "SES-111",
            group: "GRP-SMBC-HUSB-01",
            facilitator: "FAC-002",
            attendance: "14 / 16",
            gameTurns: "18 turns",
            scored: "78% aggregate",
            checklist: "Participation complete",
          },
          {
            session: "SES-112",
            group: "GRP-SMBC-HUSB-01",
            facilitator: "FAC-002",
            attendance: "13 / 16",
            gameTurns: "16 turns",
            scored: "75% aggregate",
            checklist: "Participation complete",
          },
        ],
      },
    ],
    filters: ALL_COMMUNITIES,
    notes: [
      "Repeatable pass-and-play attempts are saved independently; the only activity-completion control is the facilitator's “Participation complete”.",
      "Reveals are never counted as scored responses; an unknown participant on a pass-and-play turn remains unknown.",
      "Watched proportion is based on unique coverage excluding seek gaps; completed plays use the documented threshold.",
    ],
    fileNameXlsx: "WFP-SND_media-group-games_2026-12-28_v1.xlsx",
    fileNameCsv: "WFP-SND_media-group-games_2026-12-28_v1.csv",
  },
  {
    id: "ivr-report",
    title: "IVR report",
    scope: "wfp",
    scopeLabel: "WFP-facing aggregate",
    description:
      "Campaign/module/language, eligibility, attempts, connected, completed/listened where known, failures, retries and opt-outs; no contact numbers.",
    sheets: [
      {
        name: "IVR summary",
        columns: [
          { key: "campaign", label: "Campaign" },
          { key: "module", label: "Module" },
          { key: "language", label: "Language" },
          { key: "eligible", label: "Eligible" },
          { key: "attempted", label: "Attempted" },
          { key: "connected", label: "Connected" },
          { key: "listened", label: "Listened" },
          { key: "failed", label: "Failed" },
          { key: "retries", label: "Retries" },
          { key: "optouts", label: "Opt-outs" },
        ],
        rows: [
          {
            campaign: "IVR-MIL02-SAM-01",
            module: "MIL02",
            language: "samburu",
            eligible: "18",
            attempted: "17",
            connected: "13",
            listened: "11",
            failed: "2",
            retries: "1",
            optouts: "1",
          },
          {
            campaign: "IVR-MIL02-SW-01",
            module: "MIL02",
            language: "sw",
            eligible: "13",
            attempted: "12",
            connected: "8",
            listened: "6",
            failed: "2",
            retries: "1",
            optouts: "0",
          },
          {
            campaign: "IVR-MIL01-SAM-01",
            module: "MIL01",
            language: "samburu",
            eligible: "33",
            attempted: "31",
            connected: "21",
            listened: "16",
            failed: "3",
            retries: "3",
            optouts: "0",
          },
        ],
      },
    ],
    filters: IVR_CAMPAIGN_FILTERS,
    notes: [
      "No contact numbers appear in any export; consent and withdrawal are evaluated at dispatch time.",
      "A shared mobile phone may be answered by another household member — answered or listened calls are delivery proxies, not verified individual comprehension.",
      "The paused campaign IVR-MIL04-SAM-01 is excluded from this export; its held retry and pending consent records appear in the alerts queue.",
    ],
    fileNameXlsx: "WFP-SND_ivr-report_2026-12-28_v1.xlsx",
    fileNameCsv: "WFP-SND_ivr-report_2026-12-28_v1.csv",
  },
  {
    id: "data-quality",
    title: "Data quality & dictionary",
    scope: "wfp",
    scopeLabel: "WFP-facing aggregate",
    description:
      "Last synced at, stale devices, excluded records, late events, data revisions, denominators, formulas, field definitions and version.",
    sheets: [
      {
        name: "Data quality",
        columns: [
          { key: "metric", label: "Metric" },
          { key: "value", label: "Value" },
          { key: "notes", label: "Notes" },
        ],
        rows: [
          {
            metric: "Last synced at",
            value: `${DATA_AS_OF} EAT`,
            notes: "Most recent successful sync received across devices",
          },
          {
            metric: "Devices received",
            value: `${DEVICES_RECEIVED} assigned`,
            notes: `Pending: ${DEVICES_PENDING}`,
          },
          {
            metric: "Late events after cut-off",
            value: "14",
            notes: "Arrived after the previous cut-off; included in this revision",
          },
          {
            metric: "Quarantined event IDs",
            value: "2",
            notes: "Conflicting payload for the same event_id — under investigation",
          },
          {
            metric: "Excluded records",
            value: "5",
            notes: "Clock drift beyond tolerance at ingestion",
          },
          {
            metric: "Data revisions",
            value: "1",
            notes: "REP-001 superseded by REP-005 after late events arrived",
          },
        ],
      },
      {
        name: "Dictionary",
        columns: [
          { key: "field", label: "Field" },
          { key: "type", label: "Type" },
          { key: "definition", label: "Definition" },
          { key: "formula", label: "Denominator / formula" },
        ],
        rows: [
          {
            field: "first_attempt_accuracy",
            type: "Ratio",
            definition:
              "Correct first valid submissions / all first valid scored submissions",
            formula: "Excludes unscored, skipped and invalid attempts",
          },
          {
            field: "completion_rate",
            type: "Ratio",
            definition: "Distinct eligible participants who completed / assigned",
            formula: "Started-to-completed rate reported separately",
          },
          {
            field: "pbw_reach",
            type: "Count",
            definition: "Distinct participant codes with qualifying activity in period",
            formula: "Denominator: assigned codes",
          },
          {
            field: "active_learning_time",
            type: "Duration",
            definition: "Sum of foreground engagement intervals",
            formula: "Idle cut-off 90 s; excludes pause and background",
          },
          {
            field: "ivr_connected",
            type: "Count",
            definition: "Answered calls / eligible attempts",
            formula: "Delivery proxy only",
          },
          {
            field: "group_sessions_delivered",
            type: "Count",
            definition: "Completed facilitator checklists / planned sessions",
            formula: "Session checklist is the completion control",
          },
        ],
      },
    ],
    filters: ALL_COMMUNITIES,
    notes: [
      "The dictionary ships with every export so WFP can interpret denominators, formulas and exclusions without portal access.",
      "Reports are repeatable from the same cut-off; revised reports are versioned and distinguishable from originals.",
    ],
    fileNameXlsx: "WFP-SND_data-quality-dictionary_2026-12-28_v1.xlsx",
    fileNameCsv: "WFP-SND_data-quality-dictionary_2026-12-28_v1.csv",
  },
];

export function getReport(id: string): ReportDef | undefined {
  return REPORTS.find((r) => r.id === id);
}

/* ------------------------------------------------------------------ */
/* Download / export history (audit trail)                             */
/* ------------------------------------------------------------------ */

/** Newest first. Programme staff only — participants never appear here. */
export const EXPORT_HISTORY: ExportHistoryEntry[] = [
  {
    id: "REP-005",
    reportId: "executive-summary",
    fileType: "XLSX",
    exportedBy: "Davis N.",
    role: "Project manager",
    exportedAt: "28 Dec 2026, 16:05 EAT",
    cutOff: `${DATA_AS_OF} EAT`,
    snapshotVersion: SNAPSHOT_VERSION,
    filtersUsed: "All communities · all audiences · all modules · all languages",
    purpose: "WFP monthly report",
    status: "Reviewed",
    statusNote: "Ready for delivery to WFP via the agreed channel",
    file: "WFP-SND_executive-summary_2026-12-28_v1.xlsx",
  },
  {
    id: "REP-004",
    reportId: "community-cohort",
    fileType: "XLSX",
    exportedBy: "Diana W.",
    role: "M&E officer",
    exportedAt: "21 Dec 2026, 10:12 EAT",
    cutOff: "21 Dec 2026, 16:00 EAT",
    snapshotVersion: SNAPSHOT_VERSION,
    filtersUsed: "All communities · all audiences · small-cell suppression on",
    purpose: "WFP monthly report",
    status: "Delivered",
    file: "WFP-SND_community-cohort_2026-12-21_v1.xlsx",
  },
  {
    id: "REP-003",
    reportId: "ivr-report",
    fileType: "CSV",
    exportedBy: "Davis N.",
    role: "Project manager",
    exportedAt: "14 Dec 2026, 09:40 EAT",
    cutOff: "14 Dec 2026, 16:00 EAT",
    snapshotVersion: SNAPSHOT_VERSION,
    filtersUsed: "MIL · MIL01–MIL02 · samburu, sw",
    purpose: "IVR provider reconciliation",
    status: "Delivered",
    file: "WFP-SND_ivr-report_2026-12-14_v1.csv",
  },
  {
    id: "REP-002",
    reportId: "participant-usage",
    fileType: "XLSX",
    exportedBy: "Diana W.",
    role: "M&E officer",
    exportedAt: "11 Dec 2026, 15:22 EAT",
    cutOff: "11 Dec 2026, 16:00 EAT",
    snapshotVersion: SNAPSHOT_VERSION,
    filtersUsed: "PBW · all modules · pseudonymous codes only",
    purpose: "Internal programme review",
    status: "Internal only",
    statusNote: "Not for WFP delivery — restricted detail",
    file: "WFP-SND_participant-usage_2026-12-11_v1.xlsx",
  },
  {
    id: "REP-001",
    reportId: "executive-summary",
    fileType: "XLSX",
    exportedBy: "Davis N.",
    role: "Project manager",
    exportedAt: "30 Nov 2026, 17:00 EAT",
    cutOff: "30 Nov 2026, 16:00 EAT",
    snapshotVersion: SNAPSHOT_VERSION,
    filtersUsed: "All communities · all audiences",
    purpose: "WFP monthly report",
    status: "Superseded",
    statusNote: "Revised by REP-005 after late events arrived",
    file: "WFP-SND_executive-summary_2026-11-30_v1.xlsx",
  },
];

export function historyForReport(reportId: string): ExportHistoryEntry[] {
  return EXPORT_HISTORY.filter((e) => e.reportId === reportId);
}

/* ------------------------------------------------------------------ */
/* Generate-form option lists (walkthrough p. 32)                      */
/* ------------------------------------------------------------------ */

export const AUDIENCE_OPTIONS = [
  "WFP-facing aggregate",
  "Internal detailed (authorised staff)",
] as const;

export const COMMUNITY_OPTIONS = [
  "All / all pathways",
  "Maralal Central",
  "Suguta Marmar",
  "Angata Nanyukie",
  "Baragoi",
  "Archer's Post",
] as const;

export const PERIOD_OPTIONS = [
  "28 Nov – 28 Dec 2026",
  "1 – 28 Dec 2026",
  "22 – 28 Dec 2026",
] as const;

export const FORMAT_OPTIONS = [
  "Excel workbook (.xlsx)",
  "CSV extract (UTF-8)",
] as const;

export const PURPOSE_OPTIONS = [
  "WFP monthly report",
  "Internal programme review",
  "Data quality investigation",
  "Donor ad-hoc request",
] as const;
