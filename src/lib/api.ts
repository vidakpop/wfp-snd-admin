/**
 * Data layer contract — the portal renders from the FastAPI backend when
 * NEXT_PUBLIC_API_BASE_URL is set; otherwise it serves the deterministic
 * demo fixtures so the UI is fully reviewable before the backend ships.
 * Feature pages must import typed data from here, never invent shapes.
 */
export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export const DEMO_MODE = process.env.NEXT_PUBLIC_API_BASE_URL === undefined;

/** Common dimensions every synced record carries (admin brief §09). */
export interface EventDimensions {
  event_id: string;
  client_timestamp: string;
  received_at: string;
  device_id: string;
  actor_id: string;
  actor_type: "participant" | "facilitator" | "admin";
  session_id: string | null;
  community_id: string;
  group_id: string;
  audience: "MIL" | "HUSBAND" | "PBW";
  delivery_mode: "facilitator-guided" | "self-guided";
  pathway_id: string;
  module_id: string;
  content_version: string;
  language_id: string;
  event_type: string;
  event_schema_version: string;
  sequence_number: number;
  payload: Record<string, unknown>;
}

/** Sync staleness bands (mobile spec §2 / admin brief §08). */
export type SyncBand = "active" | "expected" | "stale";
export const syncBand = (lastSyncDaysAgo: number): SyncBand =>
  lastSyncDaysAgo <= 7 ? "active" : lastSyncDaysAgo <= 28 ? "expected" : "stale";

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "X-Contract-Version": "1.0.0" },
  });
  if (!res.ok) throw new Error(`GET ${path} → ${res.status}`);
  return (await res.json()) as T;
}
