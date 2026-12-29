/**
 * Device & sync demo fixtures — ticket WFP-40 (admin brief §03 Device /
 * Rotation record, §08 Device & sync).
 *
 * Deterministic synthetic data pinned to the demo as-of moment
 * (28 Dec 2026, 18:00 EAT — same clock as the app shell). Zero real PII:
 * custodians are facilitator or participant codes only, never names.
 *
 * Sync model follows brief §08: every batch separates confirmed server
 * receipt (received_at) from device-reported state (client timestamps,
 * queue size, battery, storage). A device that resends an
 * unacknowledged batch is deduplicated server-side by event_id — counts
 * below are committed counts, never double-counted.
 */
import { syncBand, type SyncBand } from "@/lib/api";
import {
  APP_VERSION,
  ASSIGNED_CONTENT_RELEASE,
  DEVICES as REGISTRY_DEVICES,
  communityName,
  type Device as RegistryDevice,
} from "@/lib/demo/registry";

/* ------------------------------------------------------------------ */
/* Clock helpers (EAT, UTC+3 — fixed offset, no DST)                   */
/* ------------------------------------------------------------------ */

export const DEMO_AS_OF = "2026-12-28T18:00:00+03:00";
const AS_OF_MS = Date.parse(DEMO_AS_OF);
const DAY_MS = 86_400_000;

/** EAT calendar date (YYYY-MM-DD) for a moment `daysBefore` the as-of time. */
function eatDate(daysBefore: number): string {
  return new Date(AS_OF_MS - daysBefore * DAY_MS + 3 * 3_600_000)
    .toISOString()
    .slice(0, 10);
}

/** ISO timestamp (EAT) at `daysBefore` and wall-clock `time` ("HH:MM"). */
function at(daysBefore: number, time: string): string {
  return `${eatDate(daysBefore)}T${time}:00+03:00`;
}

/** Whole days between the as-of moment and an ISO timestamp. */
export function daysAgo(iso: string): number {
  return Math.floor((AS_OF_MS - Date.parse(iso)) / DAY_MS);
}

const DATE_FMT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Nairobi",
});
const DATETIME_FMT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Africa/Nairobi",
});

export const eatDateLabel = (iso: string): string => DATE_FMT.format(Date.parse(iso));
export const eatDateTimeLabel = (iso: string): string =>
  DATETIME_FMT.format(Date.parse(iso));

/** Signed lag text between a device client timestamp and server receipt. */
export function lagText(clientIso: string, receivedIso: string): string {
  const ms = Date.parse(receivedIso) - Date.parse(clientIso);
  const abs = Math.abs(ms);
  const m = Math.floor(abs / 60_000);
  const s = Math.floor((abs % 60_000) / 1000);
  const core = m > 0 ? `${m} m ${String(s).padStart(2, "0")} s` : `${s} s`;
  return ms < 0 ? `−${core}` : core;
}

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type DeviceType = "facilitator" | "household";

/** Sync band plus the "never connected" case syncBand() cannot express. */
export type DeviceSyncBand = SyncBand | "never";

export type PackageDownloadState =
  | "complete"
  | "pending"
  | "interrupted"
  | "not-started";

export type ChecksumResult = "verified" | "failed" | "pending" | "not-reported";

export interface DeviceAssignment {
  group_id: string;
  audience: "MIL" | "HUSBAND" | "PBW";
}

export interface Device {
  device_id: string;
  asset_tag: string;
  /** Facilitator tablet or household rotation tablet. */
  type: DeviceType;
  community: string;
  assignments: DeviceAssignment[];
  /** Facilitator or participant code — codes only, never names. "—" = spare. */
  custodian_code: string;
  custodian_kind: "facilitator" | "participant" | "none";
  registered_at: string;
  app_version: string | null;
  content_installed: string | null;
  content_assigned: string;
  roster_version: string | null;
  /** Confirmed server receipt of a fully committed batch (null = never). */
  last_successful_sync: string | null;
  /** Last sync attempt reported by the device in its latest status payload. */
  last_attempt: string | null;
  /** Last reported local queue size — never live (brief §08). */
  last_reported_queue: number | null;
  battery_pct: number | null;
  storage_free_gb: number | null;
  package_download: PackageDownloadState;
  content_checksum: ChecksumResult;
  last_error_code: string | null;
  last_error_at: string | null;
}

export type BatchResult = "ok" | "partial" | "failed";

export type BatchRetryState =
  /** Committed durably, acknowledgement delivered to the device. */
  | "committed-acked"
  /** Device resent a batch whose ack was lost — deduplicated by event_id. */
  | "resend-deduplicated"
  /** Server received the batch, commit failed; device retrying with backoff. */
  | "awaiting-retry"
  /** Committed except events pulled aside for review. */
  | "partial-commit";

export interface SyncBatch {
  batch_id: string;
  device_id: string;
  /** Confirmed server receipt time. */
  received_at: string;
  /** Device-reported client clock range covered by the batch. */
  client_range_start: string;
  client_range_end: string;
  event_count: number;
  /** Committed new events. */
  accepted: number;
  /** Resend of event_ids the server had already committed — not re-counted. */
  duplicates: number;
  /** Same event_id with conflicting payload, or unsupported schema. */
  quarantined: number;
  error_codes: string[];
  result: BatchResult;
  retry_state: BatchRetryState;
  action: string;
}

export interface SyncedEvent {
  event_id: string;
  event_type: string;
  module_id: string | null;
  /** Device clock at occurrence (may drift; out-of-order arrival expected). */
  client_timestamp: string;
  /** Confirmed server receipt / commit time. */
  received_at: string;
  sequence_number: number;
  schema_version: string;
  status: "accepted" | "duplicate" | "quarantined";
  note: string | null;
}

export type RotationStatus = "recorded" | "planned" | "exception";

export type ReturnCondition =
  | "good"
  | "minor-wear"
  | "damaged"
  | "not-returned"
  | "unknown";

export interface RotationRecord {
  record_id: string;
  device_id: string;
  /** Custody code the tablet moved from (null for the first hand-out). */
  outgoing_code: string | null;
  incoming_code: string;
  /** Actual transfer date/time, or the planned slot for planned rotations. */
  transferred_at: string;
  condition: ReturnCondition;
  /** Charging and care instructions confirmed by the incoming custodian. */
  charging_confirmed: boolean | null;
  status: RotationStatus;
  exception_note: string | null;
  follow_up_owner: string | null;
  recorded_via: "tablet" | "facilitator-register" | "portal";
}

export interface CustodySummaryRow {
  device: Device;
  current_code: string | null;
  since: string | null;
  recorded_via: RotationRecord["recorded_via"] | null;
  open_exception: RotationRecord | null;
  next_planned: RotationRecord | null;
}

/* ------------------------------------------------------------------ */
/* Programme reference data (canonical entities live in registry.ts — */
/* devices.ts owns only device sync/telemetry stories on top)          */
/* ------------------------------------------------------------------ */

/** Content release assigned to every device on 14 Dec 2026 (registry). */
const ASSIGNED_RELEASE = ASSIGNED_CONTENT_RELEASE;

/* ------------------------------------------------------------------ */
/* Device inventory — canonical 20-device fleet from the registry      */
/* (10 facilitator TAB-SMB-C-001…010 + 10 household TAB-SMB-H-001…010) */
/* enriched with device-owned sync telemetry (queue, battery, storage, */
/* package download, checksum, error codes).                           */
/* ------------------------------------------------------------------ */

interface DeviceTelemetry {
  /** Last reported local queue size; omitted → not reported. */
  queue?: number;
  battery?: number;
  storageGb?: number;
  pkg?: PackageDownloadState;
  checksum?: ChecksumResult;
  errorCode?: string;
  /** Days before as-of when the error was last reported. */
  errorDays?: number;
}

const TELEMETRY: Record<string, DeviceTelemetry> = {
  "TAB-SMB-C-001": { queue: 0, battery: 86, storageGb: 6.4 },
  "TAB-SMB-C-002": { queue: 2, battery: 91, storageGb: 7.1 },
  "TAB-SMB-C-003": { queue: 1, battery: 64, storageGb: 5.2 },
  // Walkthrough drill-down tablet: package v1.2 download interrupted.
  "TAB-SMB-C-004": { battery: 54, storageGb: 3.1,
    pkg: "interrupted", checksum: "pending",
    errorCode: "E-PKG-DL-INTERRUPTED", errorDays: 10,
  },
  "TAB-SMB-C-005": { queue: 0, battery: 78, storageGb: 8.0 },
  "TAB-SMB-C-006": { queue: 3, battery: 72, storageGb: 6.9 },
  "TAB-SMB-C-007": { queue: 5, battery: 68, storageGb: 4.7 },
  "TAB-SMB-C-008": { queue: 0, battery: 83, storageGb: 7.4 },
  "TAB-SMB-C-009": { queue: 1, battery: 59, storageGb: 5.8 },
  // Hub spare: last batch failed the server-side commit; retrying with
  // backoff (the former TAB-SMB-C-011 story, re-pointed to the spare).
  "TAB-SMB-C-010": { battery: 23, storageGb: 2.6,
    pkg: "pending", errorCode: "E-SRV-UNAVAILABLE", errorDays: 38,
  },
  "TAB-SMB-H-001": { queue: 2, battery: 82, storageGb: 6.8 },
  "TAB-SMB-H-002": { queue: 1, battery: 77, storageGb: 7.0 },
  // Damaged in rotation — see the exception in the custody register.
  // Synced 27 Dec 16:20, after the damaged transfer was recorded on the tablet.
  "TAB-SMB-H-003": { queue: 8, battery: 43, storageGb: 4.4 },
  "TAB-SMB-H-004": { queue: 14, battery: 71, storageGb: 5.9, pkg: "pending" },
  // Charging cable not returned — exception with follow-up owner.
  "TAB-SMB-H-005": { queue: 5, battery: 38, storageGb: 3.4 },
  "TAB-SMB-H-006": { queue: 22, battery: 55, storageGb: 2.9, pkg: "pending" },
  // Checksum of the v1.1 package failed — retained last good version.
  "TAB-SMB-H-007": { queue: 41, battery: 49, storageGb: 2.2, pkg: "pending", checksum: "failed" },
  "TAB-SMB-H-008": { queue: 0, battery: 90, storageGb: 8.3 },
  // Overdue return, offline since 23 Nov — battery critical at last report.
  "TAB-SMB-H-009": { battery: 12, storageGb: 0.4,
    pkg: "pending", errorCode: "E-BATT-CRITICAL", errorDays: 35,
  },
  // Registered 22 Dec, deployed to household, has never connected.
  "TAB-SMB-H-010": { pkg: "not-started", checksum: "not-reported" },
};

function buildDevice(d: RegistryDevice): Device {
  const t = TELEMETRY[d.device_id] ?? {};
  const sync = d.last_successful_sync;
  return {
    device_id: d.device_id,
    asset_tag: d.asset_tag,
    type: d.type,
    community: communityName(d.community_id),
    assignments: [...d.assignments],
    custodian_code: d.custodian_code ?? "—",
    custodian_kind: d.custodian_kind ?? "none",
    registered_at: d.registered_at,
    app_version: d.app_version ?? APP_VERSION,
    content_installed: sync ? d.content_installed : null,
    content_assigned: ASSIGNED_RELEASE,
    roster_version: sync ? d.roster_version : null,
    last_successful_sync: sync,
    last_attempt: d.last_attempt,
    last_reported_queue: d.last_reported_queue,
    battery_pct: t.battery ?? null,
    storage_free_gb: t.storageGb ?? null,
    package_download: t.pkg ?? "complete",
    content_checksum: t.checksum ?? "verified",
    last_error_code: t.errorCode ?? null,
    last_error_at:
      t.errorCode && t.errorDays !== undefined
        ? at(t.errorDays, sync?.slice(11, 16) ?? "12:00")
        : null,
  };
}

/**
 * Fleet snapshot, 28 Dec 2026 (EAT): the canonical 20 devices from the
 * registry. Sync ages deliberately span all three bands, including the
 * never-connected TAB-SMB-H-010 and the stale hub spare TAB-SMB-C-010.
 */
const DEVICES: Device[] = REGISTRY_DEVICES.map(buildDevice);

/* ------------------------------------------------------------------ */
/* Hand-authored sync history (drill-down devices with a story)       */
/* ------------------------------------------------------------------ */

const HAND_BATCHES: Record<string, SyncBatch[]> = {
  /**
   * TAB-SMB-C-004 — overdue facilitator tablet (walkthrough drill-down):
   * quarantined schema-mismatch events, a lost acknowledgement and the
   * idempotent resend that followed.
   */
  "TAB-SMB-C-004": [
    {
      batch_id: "B-0018",
      device_id: "TAB-SMB-C-004",
      received_at: at(10, "09:47"),
      client_range_start: at(10, "09:31"),
      client_range_end: at(10, "09:46"),
      event_count: 80,
      accepted: 0,
      duplicates: 80,
      quarantined: 0,
      error_codes: [],
      result: "ok",
      retry_state: "resend-deduplicated",
      action: "Deduplicated by event_id — no double count; ack re-sent",
    },
    {
      batch_id: "B-0017",
      device_id: "TAB-SMB-C-004",
      received_at: at(10, "09:41"),
      client_range_start: at(10, "09:31"),
      client_range_end: at(10, "09:46"),
      event_count: 80,
      accepted: 80,
      duplicates: 0,
      quarantined: 0,
      error_codes: [],
      result: "ok",
      retry_state: "committed-acked",
      action: "Committed — acknowledgement lost in connection drop",
    },
    {
      batch_id: "B-0016",
      device_id: "TAB-SMB-C-004",
      received_at: at(13, "16:26"),
      client_range_start: at(13, "16:21"),
      client_range_end: at(13, "16:25"),
      event_count: 43,
      accepted: 41,
      duplicates: 0,
      quarantined: 2,
      error_codes: ["E-SCHEMA-UNSUPPORTED"],
      result: "partial",
      retry_state: "partial-commit",
      action: "Review 2 quarantined events (schema v2.1 vs server v2.0)",
    },
  ],
  /**
   * TAB-SMB-C-010 — hub spare, stale: the last batch was received but the
   * commit failed; the device was told to retry with exponential backoff and
   * has not been heard from since.
   */
  "TAB-SMB-C-010": [
    {
      batch_id: "B-0902",
      device_id: "TAB-SMB-C-010",
      received_at: at(38, "18:02"),
      client_range_start: at(38, "17:33"),
      client_range_end: at(38, "18:01"),
      event_count: 44,
      accepted: 0,
      duplicates: 0,
      quarantined: 0,
      error_codes: ["E-SRV-UNAVAILABLE"],
      result: "failed",
      retry_state: "awaiting-retry",
      action: "Device retrying with exponential backoff — not yet re-received",
    },
    {
      batch_id: "B-0901",
      device_id: "TAB-SMB-C-010",
      received_at: at(38, "17:30"),
      client_range_start: at(38, "17:19"),
      client_range_end: at(38, "17:29"),
      event_count: 37,
      accepted: 37,
      duplicates: 0,
      quarantined: 0,
      error_codes: [],
      result: "ok",
      retry_state: "committed-acked",
      action: "None — acknowledged",
    },
    {
      batch_id: "B-0890",
      device_id: "TAB-SMB-C-010",
      received_at: at(42, "16:58"),
      client_range_start: at(42, "16:40"),
      client_range_end: at(42, "16:56"),
      event_count: 52,
      accepted: 52,
      duplicates: 0,
      quarantined: 0,
      error_codes: [],
      result: "ok",
      retry_state: "committed-acked",
      action: "None — acknowledged",
    },
  ],
};

const HAND_EVENTS: Record<string, SyncedEvent[]> = {
  /** TAB-SMB-C-004 — clock drift, out-of-order arrival, quarantine, resend.
   * Custodian FAC-004 (approved leave) — module PBW04 of GRP-SGTM-PBW-01. */
  "TAB-SMB-C-004": [
    {
      event_id: "c95d8e3a-6a17-4b02-8d45-2c7f1e9b60d3",
      event_type: "attendance_recorded",
      module_id: null,
      client_timestamp: at(10, "09:31"),
      received_at: at(10, "09:41"),
      sequence_number: 1202,
      schema_version: "2.0",
      status: "accepted",
      note: "Re-received identically in B-0018 — deduplicated by event_id",
    },
    {
      event_id: "7b2e64d0-31f7-4c58-9a20-c8831f5d24ab",
      event_type: "answer_submitted",
      module_id: "PBW04",
      client_timestamp: at(10, "09:33"),
      received_at: at(10, "09:41"),
      sequence_number: 1203,
      schema_version: "2.0",
      status: "accepted",
      note: null,
    },
    {
      event_id: "3f8a1c52-9d44-4a71-b26e-0f14d2a41c01",
      event_type: "module_complete",
      module_id: "PBW04",
      client_timestamp: at(10, "09:36"),
      received_at: at(10, "09:41"),
      sequence_number: 1204,
      schema_version: "2.0",
      status: "accepted",
      note: null,
    },
    {
      event_id: "8c4b90ee-27a5-4f6d-a331-94e0f2b58c17",
      event_type: "question_shown",
      module_id: "PBW04",
      client_timestamp: at(13, "16:24"),
      received_at: at(13, "16:26"),
      sequence_number: 1117,
      schema_version: "2.0",
      status: "accepted",
      note: "Arrived out of order (after seq 1118) — committed by event_id",
    },
    {
      event_id: "e12f7a6b-5c39-4d8e-90a3-08d51c7f4b22",
      event_type: "media_start",
      module_id: "PBW04",
      client_timestamp: at(13, "16:22"),
      received_at: at(13, "16:26"),
      sequence_number: 1118,
      schema_version: "2.0",
      status: "accepted",
      note: null,
    },
    {
      event_id: "41d0b6f4-8822-4c30-9f7b-5e6a3d1c0a98",
      event_type: "question_shown",
      module_id: "PBW04",
      client_timestamp: at(13, "16:25"),
      received_at: at(13, "16:26"),
      sequence_number: 1121,
      schema_version: "2.1",
      status: "quarantined",
      note: "Schema v2.1 not yet accepted server-side — held for review",
    },
    {
      event_id: "b7a92e05-3d64-4f1e-8c52-90d3f1a47b6c",
      event_type: "media_end",
      module_id: "PBW04",
      client_timestamp: at(13, "16:31"),
      received_at: at(13, "16:26"),
      sequence_number: 1124,
      schema_version: "2.0",
      status: "accepted",
      note: "Client clock ~4 m ahead of server — drift handled, both timestamps stored",
    },
  ],
  /** TAB-SMB-C-010 — last committed events before the failed batch (previous deployment). */
  "TAB-SMB-C-010": [
    {
      event_id: "6f31c8a2-9b04-4e57-a21d-84c5e2f0d311",
      event_type: "session_start",
      module_id: null,
      client_timestamp: at(38, "17:21"),
      received_at: at(38, "17:30"),
      sequence_number: 842,
      schema_version: "2.0",
      status: "accepted",
      note: null,
    },
    {
      event_id: "0ad47e91-c238-4b66-9d10-71f2c5e8b304",
      event_type: "module_start",
      module_id: "PBW05",
      client_timestamp: at(38, "17:24"),
      received_at: at(38, "17:30"),
      sequence_number: 843,
      schema_version: "2.0",
      status: "accepted",
      note: null,
    },
    {
      event_id: "d5b80f26-1e97-4a4c-8b3f-26e91d0a7c52",
      event_type: "module_complete",
      module_id: "PBW05",
      client_timestamp: at(38, "17:28"),
      received_at: at(38, "17:30"),
      sequence_number: 844,
      schema_version: "2.0",
      status: "accepted",
      note: null,
    },
  ],
};

/* ------------------------------------------------------------------ */
/* Deterministic generator for the rest of the fleet                   */
/* (mulberry32 seeded from the device_id — same output every render)  */
/* ------------------------------------------------------------------ */

function seedFrom(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function uuidFrom(rnd: () => number): string {
  const hex = (n: number) =>
    Math.floor(rnd() * 16 ** n)
      .toString(16)
      .padStart(n, "0");
  return `${hex(8)}-${hex(4)}-4${hex(3)}-a${hex(3)}-${hex(12)}`;
}

function shiftIso(iso: string, ms: number): string {
  const d = new Date(Date.parse(iso) + ms);
  const eat = new Date(d.getTime() + 3 * 3_600_000).toISOString();
  return `${eat.slice(0, 10)}T${eat.slice(11, 16)}:00+03:00`;
}

function generatedBatches(dev: Device): SyncBatch[] {
  if (!dev.last_successful_sync) return [];
  const rnd = mulberry32(seedFrom(dev.device_id));
  const received = dev.last_successful_sync;
  const base = 100 + Math.floor(rnd() * 700);
  const mk = (
    idOffset: number,
    receivedIso: string,
    counts: { accepted: number; duplicates: number; quarantined: number },
    retryState: BatchRetryState,
    action: string,
  ): SyncBatch => {
    const lead = 2 + Math.floor(rnd() * 6);
    const tail = 1 + Math.floor(rnd() * 2);
    return {
      batch_id: `B-${String(base + idOffset).padStart(4, "0")}`,
      device_id: dev.device_id,
      received_at: receivedIso,
      client_range_start: shiftIso(receivedIso, -lead * 60_000),
      client_range_end: shiftIso(receivedIso, -tail * 60_000),
      event_count: counts.accepted + counts.duplicates + counts.quarantined,
      accepted: counts.accepted,
      duplicates: counts.duplicates,
      quarantined: counts.quarantined,
      error_codes: [],
      result: "ok",
      retry_state: retryState,
      action,
    };
  };

  const older = 5 + Math.floor(rnd() * 4);
  const older2 = 11 + Math.floor(rnd() * 6);
  const events2 = 24 + Math.floor(rnd() * 55);
  const batches: SyncBatch[] = [
    mk(2, received, { accepted: 30 + Math.floor(rnd() * 60), duplicates: 0, quarantined: 0 },
      "committed-acked", "None — acknowledged"),
    mk(1, shiftIso(received, -older * DAY_MS),
      { accepted: events2, duplicates: 0, quarantined: 0 },
      "committed-acked", "None — acknowledged"),
    mk(0, shiftIso(received, -older2 * DAY_MS),
      seedFrom(dev.device_id) % 5 === 0
        ? { accepted: 0, duplicates: events2, quarantined: 0 }
        : { accepted: 20 + Math.floor(rnd() * 45), duplicates: 0, quarantined: 0 },
      seedFrom(dev.device_id) % 5 === 0 ? "resend-deduplicated" : "committed-acked",
      seedFrom(dev.device_id) % 5 === 0
        ? "Deduplicated by event_id — no double count"
        : "None — acknowledged"),
  ];
  return batches;
}

function generatedEvents(dev: Device): SyncedEvent[] {
  const batches = getBatches(dev.device_id);
  if (batches.length === 0) return [];
  const rnd = mulberry32(seedFrom(`${dev.device_id}:events`));
  const latest = batches[0];
  const audience = dev.assignments[0]?.audience ?? "PBW";
  const modulePrefix = audience === "MIL" ? "MIL" : audience === "HUSBAND" ? "HUSB" : "PBW";
  // Highest sequence first = most recent: reads as a session played forward.
  const types = [
    "module_complete",
    "media_end",
    "answer_submitted",
    "question_shown",
    "module_start",
    "session_start",
  ];
  const seq = 900 + Math.floor(rnd() * 2500);
  return Array.from({ length: 5 }, (_, i) => {
    const lag = 20 + Math.floor(rnd() * 280); // seconds
    return {
      event_id: uuidFrom(rnd),
      event_type: types[i % types.length],
      module_id:
        modulePrefix +
        String(1 + Math.floor(rnd() * (modulePrefix === "PBW" ? 12 : 6))).padStart(2, "0"),
      client_timestamp: shiftIso(latest.received_at, -lag * 1000),
      received_at: latest.received_at,
      sequence_number: seq - i,
      schema_version: "2.0",
      status: "accepted" as const,
      note: null,
    };
  });
}

/* ------------------------------------------------------------------ */
/* Custody & rotation register (household tablets, brief §03)          */
/* ------------------------------------------------------------------ */

/* Participant codes per cohort (canonical groups from the registry). */
const P = {
  smbc: (n: number): string => `GRP-SMBC-PBW-03-P${String(n).padStart(2, "0")}`,
  sgtm: (n: number): string => `GRP-SGTM-PBW-01-P${String(n).padStart(2, "0")}`,
  angn: (n: number): string => `GRP-ANGN-PBW-02-P${String(n).padStart(2, "0")}`,
};

const ROTATIONS: RotationRecord[] = [
  // TAB-SMB-H-001 — GRP-SMBC-PBW-03 rotation (custodian FAC-001)
  { record_id: "ROT-0001", device_id: "TAB-SMB-H-001", outgoing_code: "FAC-001", incoming_code: P.smbc(1),
    transferred_at: at(8, "10:15"), condition: "good", charging_confirmed: true,
    status: "recorded", exception_note: null, follow_up_owner: null, recorded_via: "tablet" },
  { record_id: "ROT-0002", device_id: "TAB-SMB-H-001", outgoing_code: P.smbc(1), incoming_code: P.smbc(2),
    transferred_at: at(3, "09:12"), condition: "good", charging_confirmed: true,
    status: "recorded", exception_note: null, follow_up_owner: null, recorded_via: "tablet" },
  { record_id: "ROT-0003", device_id: "TAB-SMB-H-001", outgoing_code: P.smbc(2), incoming_code: P.smbc(3),
    transferred_at: at(-11, "10:00"), condition: "unknown", charging_confirmed: null,
    status: "planned", exception_note: "Next scheduled rotation in the PBW household cycle",
    follow_up_owner: null, recorded_via: "portal" },
  // TAB-SMB-H-002
  { record_id: "ROT-0004", device_id: "TAB-SMB-H-002", outgoing_code: "FAC-001", incoming_code: P.smbc(4),
    transferred_at: at(7, "11:20"), condition: "good", charging_confirmed: true,
    status: "recorded", exception_note: null, follow_up_owner: null, recorded_via: "tablet" },
  { record_id: "ROT-0005", device_id: "TAB-SMB-H-002", outgoing_code: P.smbc(4), incoming_code: P.smbc(5),
    transferred_at: at(2, "07:30"), condition: "good", charging_confirmed: true,
    status: "recorded", exception_note: null, follow_up_owner: null, recorded_via: "tablet" },
  // TAB-SMB-H-003 — damaged in rotation
  { record_id: "ROT-0006", device_id: "TAB-SMB-H-003", outgoing_code: "FAC-001", incoming_code: P.smbc(6),
    transferred_at: at(6, "13:50"), condition: "good", charging_confirmed: true,
    status: "recorded", exception_note: null, follow_up_owner: null, recorded_via: "tablet" },
  { record_id: "ROT-0007", device_id: "TAB-SMB-H-003", outgoing_code: P.smbc(6), incoming_code: P.smbc(7),
    transferred_at: at(1, "15:30"), condition: "damaged", charging_confirmed: true,
    status: "exception",
    exception_note: "Screen cracked in transit — replacement requested, tablet still usable",
    follow_up_owner: "FAC-001", recorded_via: "tablet" },
  // TAB-SMB-H-004
  { record_id: "ROT-0008", device_id: "TAB-SMB-H-004", outgoing_code: "FAC-001", incoming_code: P.smbc(8),
    transferred_at: at(8, "11:35"), condition: "good", charging_confirmed: true,
    status: "recorded", exception_note: null, follow_up_owner: null, recorded_via: "tablet" },
  // TAB-SMB-H-005 — GRP-SGTM-PBW-01 rotation (custodian FAC-009) — charging cable not returned
  { record_id: "ROT-0009", device_id: "TAB-SMB-H-005", outgoing_code: "FAC-009", incoming_code: P.sgtm(9),
    transferred_at: at(9, "13:45"), condition: "good", charging_confirmed: true,
    status: "recorded", exception_note: null, follow_up_owner: null, recorded_via: "tablet" },
  { record_id: "ROT-0010", device_id: "TAB-SMB-H-005", outgoing_code: P.sgtm(9), incoming_code: P.sgtm(10),
    transferred_at: at(4, "09:50"), condition: "minor-wear", charging_confirmed: false,
    status: "exception",
    exception_note: "Charging cable not returned — device charging at facilitator hub",
    follow_up_owner: "FAC-009", recorded_via: "tablet" },
  // TAB-SMB-H-006
  { record_id: "ROT-0011", device_id: "TAB-SMB-H-006", outgoing_code: "FAC-009", incoming_code: P.sgtm(11),
    transferred_at: at(13, "16:05"), condition: "good", charging_confirmed: true,
    status: "recorded", exception_note: null, follow_up_owner: null, recorded_via: "tablet" },
  // TAB-SMB-H-007
  { record_id: "ROT-0012", device_id: "TAB-SMB-H-007", outgoing_code: "FAC-009", incoming_code: P.sgtm(12),
    transferred_at: at(13, "09:05"), condition: "good", charging_confirmed: true,
    status: "recorded", exception_note: null, follow_up_owner: null, recorded_via: "tablet" },
  // TAB-SMB-H-008 — GRP-ANGN-PBW-02 rotation (custodian FAC-006)
  { record_id: "ROT-0013", device_id: "TAB-SMB-H-008", outgoing_code: "FAC-006", incoming_code: P.angn(13),
    transferred_at: at(4, "11:15"), condition: "good", charging_confirmed: true,
    status: "recorded", exception_note: null, follow_up_owner: null, recorded_via: "tablet" },
  { record_id: "ROT-0014", device_id: "TAB-SMB-H-008", outgoing_code: P.angn(13), incoming_code: P.angn(14),
    transferred_at: at(-8, "11:00"), condition: "unknown", charging_confirmed: null,
    status: "planned", exception_note: "Next scheduled rotation in the PBW household cycle",
    follow_up_owner: null, recorded_via: "portal" },
  // TAB-SMB-H-009 — overdue return, tablet offline
  { record_id: "ROT-0015", device_id: "TAB-SMB-H-009", outgoing_code: "FAC-006", incoming_code: P.angn(15),
    transferred_at: at(35, "17:10"), condition: "good", charging_confirmed: true,
    status: "recorded", exception_note: null, follow_up_owner: null, recorded_via: "tablet" },
  { record_id: "ROT-0016", device_id: "TAB-SMB-H-009", outgoing_code: P.angn(15), incoming_code: P.angn(16),
    transferred_at: at(7, "10:00"), condition: "not-returned", charging_confirmed: false,
    status: "exception",
    exception_note:
      "Rotation overdue since 21 Dec — tablet offline since 23 Nov; no live location assumption",
    follow_up_owner: "FAC-006", recorded_via: "facilitator-register" },
  // TAB-SMB-H-010 — custody logged on the facilitator register; never connected
  { record_id: "ROT-0017", device_id: "TAB-SMB-H-010", outgoing_code: "FAC-006", incoming_code: P.angn(17),
    transferred_at: at(6, "12:40"), condition: "good", charging_confirmed: true,
    status: "recorded",
    exception_note: "Recorded in the facilitator register — device has never connected",
    follow_up_owner: null, recorded_via: "facilitator-register" },
];

/* ------------------------------------------------------------------ */
/* Selectors                                                           */
/* ------------------------------------------------------------------ */

export function listDevices(): Device[] {
  return DEVICES;
}

export function listHouseholdDevices(): Device[] {
  return DEVICES.filter((d) => d.type === "household");
}

export function getDevice(id: string): Device | undefined {
  return DEVICES.find((d) => d.device_id === id);
}

/** Sync band of a device, with "never" for tablets that never connected. */
export function deviceBand(dev: Device): DeviceSyncBand {
  if (!dev.last_successful_sync) return "never";
  return syncBand(daysAgo(dev.last_successful_sync));
}

export function bandLabel(band: DeviceSyncBand): string {
  switch (band) {
    case "active":
      return "Active";
    case "expected":
      return "Expected";
    case "stale":
      return "Stale";
    case "never":
      return "Never synced";
  }
}

export function getBatches(deviceId: string): SyncBatch[] {
  const dev = getDevice(deviceId);
  if (!dev) return [];
  const batches = HAND_BATCHES[deviceId] ?? generatedBatches(dev);
  return [...batches].sort((a, b) => Date.parse(b.received_at) - Date.parse(a.received_at));
}

export function getEvents(deviceId: string): SyncedEvent[] {
  const dev = getDevice(deviceId);
  if (!dev) return [];
  const events = HAND_EVENTS[deviceId] ?? generatedEvents(dev);
  return [...events].sort(
    (a, b) => Date.parse(b.received_at) - Date.parse(a.received_at) || b.sequence_number - a.sequence_number,
  );
}

export function getRotationRecords(): RotationRecord[] {
  // Chronological: completed transfers newest first, then upcoming planned.
  const done = ROTATIONS.filter((r) => r.status !== "planned").sort(
    (a, b) => Date.parse(b.transferred_at) - Date.parse(a.transferred_at),
  );
  const planned = ROTATIONS.filter((r) => r.status === "planned").sort(
    (a, b) => Date.parse(a.transferred_at) - Date.parse(b.transferred_at),
  );
  return [...done, ...planned];
}

/** Current custody per household tablet — last reported, never live. */
export function getCustodySummary(): CustodySummaryRow[] {
  return listHouseholdDevices().map((device) => {
    const rows = ROTATIONS.filter(
      (r) => r.device_id === device.device_id && r.status !== "planned",
    ).sort((a, b) => Date.parse(b.transferred_at) - Date.parse(a.transferred_at));
    const latest = rows[0] ?? null;
    const openException =
      rows.find((r) => r.status === "exception" && r.follow_up_owner) ?? null;
    const nextPlanned =
      ROTATIONS.filter((r) => r.device_id === device.device_id && r.status === "planned")
        .sort((a, b) => Date.parse(a.transferred_at) - Date.parse(b.transferred_at))[0] ?? null;
    return {
      device,
      current_code: latest?.incoming_code ?? null,
      since: latest?.transferred_at ?? null,
      recorded_via: latest?.recorded_via ?? null,
      open_exception: openException,
      next_planned: nextPlanned,
    };
  });
}

export interface FleetStats {
  total: number;
  active: number;
  expected: number;
  stale: number;
  never: number;
  outdatedContent: number;
}

export function fleetStats(): FleetStats {
  const stats: FleetStats = {
    total: DEVICES.length,
    active: 0,
    expected: 0,
    stale: 0,
    never: 0,
    outdatedContent: 0,
  };
  for (const d of DEVICES) {
    switch (deviceBand(d)) {
      case "active":
        stats.active++;
        break;
      case "expected":
        stats.expected++;
        break;
      case "stale":
        stats.stale++;
        break;
      case "never":
        stats.never++;
        break;
    }
    if (d.content_installed === null || d.content_installed !== d.content_assigned) {
      stats.outdatedContent++;
    }
  }
  return stats;
}

export interface RotationStats {
  tablets: number;
  transfers: number;
  completed: number;
  planned: number;
  exceptions: number;
}

export function rotationStats(): RotationStats {
  return {
    tablets: listHouseholdDevices().length,
    transfers: ROTATIONS.length,
    completed: ROTATIONS.filter((r) => r.status !== "planned").length,
    planned: ROTATIONS.filter((r) => r.status === "planned").length,
    exceptions: ROTATIONS.filter((r) => r.status === "exception").length,
  };
}
