/**
 * Data layer contract, the portal renders from the FastAPI backend when
 * NEXT_PUBLIC_API_BASE_URL is set; otherwise it serves the deterministic
 * demo fixtures so the UI is fully reviewable before the backend ships.
 * Feature pages must import typed data from here, never invent shapes.
 *
 * Live contract (READ-ONLY reference: wfp-snd-backend/app/schemas/
 * admin_programme.py). Every admin endpoint lives under /api/v1 and
 * requires `Authorization: Bearer <JWT>` (issued by POST /api/v1/auth/
 * login). A 401 clears the stored token and redirects to /sign-in.
 */
import { clearToken, getToken, hasApiBase } from "@/lib/auth/token";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

/** Demo registry is served only when no API base is configured. */
export const DEMO_MODE = !hasApiBase();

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

/* ------------------------------------------------------------- errors ----- */

/** Typed fetch failure, status 0 means the API was unreachable. */
export class ApiError extends Error {
  readonly status: number;
  /** Server `detail` field when the response carried one (e.g. 404 body). */
  readonly detail: string | null;

  constructor(message: string, status: number, detail: string | null = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  get isUnreachable(): boolean {
    return this.status === 0;
  }
}

/** Full-page redirect to the sign-in screen (browser only). */
function redirectToSignIn(): void {
  if (typeof window !== "undefined") {
    // A hard navigation is deliberate here: an expired session must purge
    // every client cache and render the sign-in screen from scratch. This
    // module is a plain lib (no React event handler), so useRouter is not
    // available, and a soft route change would keep stale authenticated
    // UI in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/sign-in");
  }
}

/** Best-effort extraction of FastAPI's `{"detail": …}` error body. */
async function readErrorDetail(res: Response): Promise<string | null> {
  try {
    const body: unknown = await res.json();
    if (
      typeof body === "object" &&
      body !== null &&
      "detail" in body &&
      typeof (body as { detail: unknown }).detail === "string"
    ) {
      return (body as { detail: string }).detail;
    }
  } catch {
    // non-JSON body, ignore
  }
  return null;
}

/* -------------------------------------------------------------- cache ----- */

/**
 * Stale-while-revalidate cache for live GETs (navigation speed work).
 * Browser-only: entries are keyed by the full request path (query string
 * included, so per-filter fetches never share a key) and live in this
 * tab. A GET within TTL resolves from memory, instant repeat
 * navigation; a stale entry paints immediately while a background
 * request refreshes it and pokes subscribers via
 * subscribeApiRevalidation(). Every successful mutation clears the
 * whole cache (admin writes are low-frequency, correctness first),
 * and mutations notify so mounted hooks re-read without a skeleton.
 */
const GET_TTL_MS = 15_000;
const responseCache = new Map<string, { data: unknown; at: number }>();
const inflightGets = new Map<string, Promise<unknown>>();

type RevalidationListener = () => void;
const revalidationListeners = new Set<RevalidationListener>();

/** Subscribe to cache refreshes, useLiveResource re-reads on poke. */
export function subscribeApiRevalidation(
  listener: RevalidationListener,
): () => void {
  revalidationListeners.add(listener);
  return () => {
    revalidationListeners.delete(listener);
  };
}

/** Drop every cached GET, called after each successful mutation. */
export function invalidateApiCache(): void {
  responseCache.clear();
}

function pokeRevalidation(): void {
  for (const listener of revalidationListeners) listener();
}

/* -------------------------------------------------------------- fetch ----- */

/**
 * Authed GET against the live API. Bearer token comes from getToken();
 * a 401 clears the token and redirects to /sign-in. All other failures
 * (unreachable host, 4xx/5xx) throw a typed ApiError for the caller's
 * error/retry state, pages then fall back to the demo registry.
 *
 * Reads go through the stale-while-revalidate cache above: fresh
 * entries resolve from memory, stale entries paint immediately and
 * refresh in the background, and concurrent GETs for the same path
 * share one request. Errors are never cached.
 */
export function apiGet<T>(path: string): Promise<T> {
  if (typeof window !== "undefined") {
    const cached = responseCache.get(path);
    if (cached) {
      if (Date.now() - cached.at < GET_TTL_MS) {
        return Promise.resolve(cached.data as T);
      }
      // Stale: paint the cached value now, refresh behind the scenes.
      void liveGet<T>(path)
        .then(pokeRevalidation)
        .catch(() => {
          /* background refresh failed, keep the last good render */
        });
      return Promise.resolve(cached.data as T);
    }
  }
  return liveGet<T>(path);
}

/** Shared network GET with in-flight dedup; caches successes only. */
function liveGet<T>(path: string): Promise<T> {
  if (typeof window !== "undefined") {
    const inflight = inflightGets.get(path);
    if (inflight) return inflight as Promise<T>;
  }
  const request = networkGet<T>(path)
    .then((data) => {
      if (typeof window !== "undefined") {
        responseCache.set(path, { data, at: Date.now() });
      }
      return data;
    })
    .finally(() => {
      if (typeof window !== "undefined") inflightGets.delete(path);
    });
  if (typeof window !== "undefined") inflightGets.set(path, request);
  return request;
}

/** The raw authed fetch, token header, 401 handling, typed errors. */
async function networkGet<T>(path: string): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Contract-Version": "1.0.0",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/v1${path}`, {
      headers,
      cache: "no-store",
    });
  } catch (cause) {
    throw new ApiError(
      `Cannot reach the API at ${API_BASE} (${(cause as Error).message})`,
      0,
    );
  }

  if (res.status === 401) {
    clearToken();
    redirectToSignIn();
    throw new ApiError("Session expired, redirecting to sign-in", 401);
  }

  if (!res.ok) {
    const detail = await readErrorDetail(res);
    throw new ApiError(`GET ${path} failed (${res.status})`, res.status, detail);
  }

  return (await res.json()) as T;
}

/**
 * Authed POST against the live API, the write twin of apiGet: same
 * token header, same 401 handling (clear + redirect), same typed
 * ApiError surface for the caller's inline feedback.
 */
export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
    "X-Contract-Version": "1.0.0",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/v1${path}`, {
      method: "POST",
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch (cause) {
    throw new ApiError(
      `Cannot reach the API at ${API_BASE} (${(cause as Error).message})`,
      0,
    );
  }

  if (res.status === 401) {
    clearToken();
    redirectToSignIn();
    throw new ApiError("Session expired, redirecting to sign-in", 401);
  }

  if (!res.ok) {
    const detail = await readErrorDetail(res);
    throw new ApiError(`POST ${path} failed (${res.status})`, res.status, detail);
  }

  const data = (await res.json()) as T;
  // A successful write changes what every cached GET would return: drop
  // the cache and let mounted hooks re-read (no skeleton flash).
  invalidateApiCache();
  pokeRevalidation();
  return data;
}

/**
 * Authed PATCH against the live API, partial edits. Same contract as
 * apiGet/apiPost (token, 401 handling, typed ApiError).
 */
export async function apiPatch<T>(path: string, body: unknown): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
    "X-Contract-Version": "1.0.0",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/v1${path}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch (cause) {
    throw new ApiError(
      `Cannot reach the API at ${API_BASE} (${(cause as Error).message})`,
      0,
    );
  }

  if (res.status === 401) {
    clearToken();
    redirectToSignIn();
    throw new ApiError("Session expired, redirecting to sign-in", 401);
  }

  if (!res.ok) {
    const detail = await readErrorDetail(res);
    throw new ApiError(`PATCH ${path} failed (${res.status})`, res.status, detail);
  }

  const data = (await res.json()) as T;
  invalidateApiCache();
  pokeRevalidation();
  return data;
}

/**
 * Authed DELETE against the live API, the guarded-delete twin of
 * apiPost: same token header, same 401 handling (clear + redirect),
 * same typed ApiError surface. A 422 carries the server's interlink
 * guard detail verbatim (entity + counts + blocker codes, nothing
 * cascades), which callers surface to the admin instead of guessing.
 */
export async function apiDelete<T>(path: string): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Contract-Version": "1.0.0",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/v1${path}`, {
      method: "DELETE",
      headers,
      cache: "no-store",
    });
  } catch (cause) {
    throw new ApiError(
      `Cannot reach the API at ${API_BASE} (${(cause as Error).message})`,
      0,
    );
  }

  if (res.status === 401) {
    clearToken();
    redirectToSignIn();
    throw new ApiError("Session expired, redirecting to sign-in", 401);
  }

  if (!res.ok) {
    const detail = await readErrorDetail(res);
    throw new ApiError(
      `DELETE ${path} failed (${res.status})`,
      res.status,
      detail,
    );
  }

  const data = (await res.json()) as T;
  // A successful delete changes what every cached GET would return:
  // drop the cache and let mounted hooks re-read (no skeleton flash).
  invalidateApiCache();
  pokeRevalidation();
  return data;
}

/* --------------------------------------------------------------- auth ----- */

export interface AdminLoginSuccess {
  token: string;
  email: string;
  role: string;
  mfa_enabled: boolean;
}

export interface AdminLoginMfaChallenge {
  mfa_required: true;
  challenge_token: string;
}

export type AdminLoginResult = AdminLoginSuccess | AdminLoginMfaChallenge;

/** POST /auth/login, password login (MFA challenge returned when enabled). */
export async function authLogin(
  email: string,
  password: string,
): Promise<AdminLoginResult> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });
  } catch (cause) {
    throw new ApiError(
      `Cannot reach the API at ${API_BASE} (${(cause as Error).message})`,
      0,
    );
  }
  if (!res.ok) {
    const detail = await readErrorDetail(res);
    throw new ApiError(`Login failed (${res.status})`, res.status, detail);
  }
  return (await res.json()) as AdminLoginResult;
}

/* ------------------------------------------- live payload types ---------- */
/* Mirrors of app/schemas/admin_programme.py, the read API's response
 * models. Field mapping demo ↔ live is documented at each live view. */

export interface DeviceBands {
  active: number;
  expected: number;
  stale: number;
}

export interface DevicesOverview {
  total: number;
  synced_30d: number;
  by_band: DeviceBands;
}

export interface CommunitiesOverview {
  total: number;
  active: number;
}

export interface CohortsOverview {
  total: number;
  by_audience: Record<string, number>;
}

export interface ParticipantsOverview {
  total: number;
  active: number;
  ivr_opted_in: number;
}

export interface AlertsOverview {
  open: number;
  acknowledged: number;
  resolved: number;
  critical_open: number;
}

export interface ProgrammeOverview {
  devices: DevicesOverview;
  communities: CommunitiesOverview;
  cohorts: CohortsOverview;
  participants: ParticipantsOverview;
  alerts: AlertsOverview;
}

export interface CommunityOut {
  community_code: string;
  display_name: string;
  county: string | null;
  subcounty: string | null;
  ward: string | null;
  default_language: string;
  active: boolean;
  notes: string | null;
  created_at_utc: string;
}

/** GET /admin/communities row = CommunityOut + per-community counts. */
export interface CommunityListItem extends CommunityOut {
  cohort_count: number;
  device_count: number;
}

/** Facilitator-assignment history row (replacement/transfer kept, §03). */
export interface AssignmentOut {
  facilitator_code: string;
  facilitator_name: string;
  cohort_code: string;
  valid_from: string;
  valid_to: string | null;
  is_current: boolean;
  note: string | null;
}

export interface CohortOut {
  group_code: string;
  cohort_name: string;
  audience: string;
  roster_size: number;
  participant_count: number;
  active: boolean;
  start_date: string | null;
  target_module: string | null;
  meeting_schedule: string | null;
  assignments: AssignmentOut[];
}

export interface CommunityDetail {
  community: CommunityOut;
  cohorts: CohortOut[];
  devices: DeviceOut[];
}

export interface CohortListItem {
  group_code: string;
  cohort_name: string;
  audience: string;
  community_code: string | null;
  community_name: string | null;
  roster_size: number;
  participant_count: number;
  active: boolean;
  start_date: string | null;
  target_module: string | null;
  meeting_schedule: string | null;
  facilitator_code: string | null;
  facilitator_name: string | null;
}

export interface DeviceOut {
  tablet_device_id: string;
  device_profile: "FACILITATOR" | "HOUSEHOLD";
  asset_tag: string | null;
  community_code: string | null;
  community_name: string | null;
  custodian_code: string | null;
  group_cohort_id: string | null;
  apk_version: string | null;
  active_package_version: string | null;
  roster_version: string | null;
  last_sync_at_utc: string | null;
  last_seen_at_utc: string | null;
  days_since_sync: number | null;
  sync_band: SyncBand;
  last_queue_rows: number | null;
  battery_pct: number | null;
  storage_free_gb: number | null;
  provisioned_at_utc: string;
  revoked: boolean;
}

/** Coded participant, the wire stays minimal (§04 privacy). The
 * RESTRICTED master-roster name is server-side only: it never reaches
 * the device roster manifest and never enters the WFP/M&E exports. */
export interface ParticipantOut {
  participant_code: string;
  cohort_code: string;
  /** Master-roster name (PRV-02), null for coded-only rows. */
  display_name: string | null;
  preferred_language: string;
  active: boolean;
  ivr_opt_in: boolean;
  ivr_consent_at_utc: string | null;
  /** OPTIONAL register PIN (walkthrough 04); null = not provisioned, the
   * tablet register hides the PIN affordance for this participant. */
  pin_display: string | null;
}

export interface CohortRef {
  group_code: string;
  cohort_name: string;
  audience: string;
}

export interface CommunityRef {
  community_code: string;
  display_name: string;
}

export interface ParticipantDetail {
  participant: ParticipantOut;
  cohort: CohortRef;
  community: CommunityRef | null;
}

export interface FacilitatorListItem {
  facilitator_code: string;
  display_name: string;
  status: string;
  languages: string[];
  device_id: string | null;
  /** The tablet keypad code the facilitator types to sign in (walkthrough
   * 03). null = not provisioned, they cannot sign in until the admin sets
   * one. Shown in the portal so staff can hand it over at training. */
  login_code: string | null;
  /** Derived from the facilitator's tablet (schema has no community column). */
  community_code: string | null;
  community_name: string | null;
  cohort_codes: string[];
}

export interface FacilitatorDetail {
  facilitator: FacilitatorListItem;
  assignments: AssignmentOut[];
  device: DeviceOut | null;
}

export interface AlertOut {
  alert_code: string;
  severity: "warning" | "critical";
  alert_type: string;
  title: string;
  affected_kind: string;
  affected_ref: string;
  recommended_action: string | null;
  status: "open" | "acknowledged" | "resolved";
  owner: string | null;
  occurrences: number;
  first_occurred_at_utc: string;
  latest_occurred_at_utc: string;
  resolution_note: string | null;
}

/* --------------------------------------------------- endpoint helpers ----- */

const withQuery = (path: string, params: Record<string, string>): string => {
  const qs = new URLSearchParams(params).toString();
  return qs ? `${path}?${qs}` : path;
};

export const getProgrammeOverview = (): Promise<ProgrammeOverview> =>
  apiGet<ProgrammeOverview>("/admin/overview");

export const getCommunities = (
  active?: boolean,
): Promise<CommunityListItem[]> =>
  apiGet<CommunityListItem[]>(
    withQuery("/admin/communities", active === undefined ? {} : { active: String(active) }),
  );

export const getCommunityDetail = (
  communityCode: string,
): Promise<CommunityDetail> =>
  apiGet<CommunityDetail>(
    `/admin/communities/${encodeURIComponent(communityCode)}`,
  );

export const getCohorts = (): Promise<CohortListItem[]> =>
  apiGet<CohortListItem[]>("/admin/cohorts");

/** KPI-02 session roll-up for one group, honest zeros; the rate is
 * null when the enrolled size is unknown (never a fake denominator). */
export interface CohortSessionStats {
  sessions_total: number;
  sessions_completed: number;
  last_session_date_local: string | null;
  last_session_module_id: string | null;
  registered_total: number;
  guests_total: number;
  attendance_rate_pct: number | null;
}

/** GET /admin/cohorts/{code}, the delivery-spine hub read model. */
export interface CohortDetail {
  cohort: CohortOut;
  community: CommunityRef | null;
  participants: ParticipantOut[];
  participants_total: number;
  devices: DeviceOut[];
  sessions: CohortSessionStats;
}

export const getCohortDetail = (groupCode: string): Promise<CohortDetail> =>
  apiGet<CohortDetail>(`/admin/cohorts/${encodeURIComponent(groupCode)}`);

/** One synced session (typed projection row), the delivery read side. */
export interface SessionListItem {
  session_uuid: string;
  tablet_device_id: string | null;
  device_profile: string | null;
  delivery_mode: string | null;
  audience_track: string | null;
  module_id: string | null;
  facilitator_code: string | null;
  group_cohort_id: string | null;
  session_date_local: string | null;
  started_at_local: string | null;
  ended_at_local: string | null;
  completion_status: string | null;
  attendees_registered_count: number | null;
  attendees_guest_count: number | null;
  active_duration_sec: number | null;
  quiz_score_pct: number | null;
  /** Register roll-call truth: attendance rows marked present. */
  present_count: number;
}

/** One register roll-call row for a session (codes only, §04). */
export interface AttendanceRowOut {
  attendance_uuid: string;
  session_uuid: string;
  group_cohort_id: string | null;
  participant_code: string | null;
  display_label: string | null;
  present: boolean | null;
  pin_display: string | null;
  ivr_linked: boolean | null;
  ivr_mobile_masked: string | null;
  ivr_link_consent: boolean | null;
  recorded_at_local: string | null;
}

export interface SessionDetail {
  session: SessionListItem;
  attendance: AttendanceRowOut[];
}

export interface SessionQuery {
  groupCode?: string;
  facilitatorCode?: string;
  tabletDeviceId?: string;
  completionStatus?: string;
  dateFrom?: string;
  dateTo?: string;
  limit: number;
  offset: number;
}

/** GET /admin/sessions, delivery history, newest first. */
export const getSessionsPage = (
  query: SessionQuery,
): Promise<SessionListItem[]> => {
  const params: Record<string, string> = {
    limit: String(query.limit),
    offset: String(query.offset),
  };
  if (query.groupCode !== undefined) params.group_code = query.groupCode;
  if (query.facilitatorCode !== undefined)
    params.facilitator_code = query.facilitatorCode;
  if (query.tabletDeviceId !== undefined)
    params.tablet_device_id = query.tabletDeviceId;
  if (query.completionStatus !== undefined)
    params.completion_status = query.completionStatus;
  if (query.dateFrom !== undefined) params.date_from = query.dateFrom;
  if (query.dateTo !== undefined) params.date_to = query.dateTo;
  return apiGet<SessionListItem[]>(withQuery("/admin/sessions", params));
};

export const getSessionDetail = (
  sessionUuid: string,
): Promise<SessionDetail> =>
  apiGet<SessionDetail>(`/admin/sessions/${encodeURIComponent(sessionUuid)}`);

/** PATCH /admin/participants/{code}, master-roster fields (name,
 * language, status). Explicit null clears the name (KDPA minimisation);
 * consent and PIN keep their own dedicated endpoints. */
export const patchParticipant = (
  participantCode: string,
  input: {
    display_name?: string | null;
    preferred_language?: "samburu" | "sw";
    status?: "active" | "inactive";
  },
): Promise<ParticipantOut> =>
  apiPatch<ParticipantOut>(
    `/admin/participants/${encodeURIComponent(participantCode)}`,
    input,
  );

/** GET /admin/devices ignores limit params, always returns the full fleet. */
export const getDevices = (): Promise<DeviceOut[]> =>
  apiGet<DeviceOut[]>("/admin/devices");

/** A tablet that asked to join and is waiting for an admin. */
export interface DeviceEnrolment {
  install_id: string;
  /** Also shown on the tablet, to match the two. */
  code: string;
  hardware_id: string | null;
  manufacturer: string | null;
  model: string | null;
  os_version: string | null;
  apk_version: string | null;
  requested_at_utc: string;
  last_contact_at_utc: string;
  /** False for a request left by an app that was since removed or closed. */
  connected: boolean;
  /** The id this tablet had before, when it is recognised. */
  known_device_id: string | null;
}

/** Never cached: someone is standing at the tablet waiting for this list. */
export const getDeviceEnrolments = (): Promise<DeviceEnrolment[]> =>
  networkGet<DeviceEnrolment[]>("/admin/device-enrolments");

export const approveDeviceEnrolment = (
  installId: string,
  body: {
    facilitator_code: string;
    tablet_device_id?: string | null;
    asset_tag?: string | null;
  },
): Promise<DeviceOut> =>
  apiPost<DeviceOut>(
    `/admin/device-enrolments/${encodeURIComponent(installId)}/approve`,
    body,
  );

export const rejectDeviceEnrolment = (
  installId: string,
): Promise<{ status: string }> =>
  apiPost<{ status: string }>(
    `/admin/device-enrolments/${encodeURIComponent(installId)}/reject`,
  );

export const getDevice = (tabletDeviceId: string): Promise<DeviceOut> =>
  apiGet<DeviceOut>(`/admin/devices/${encodeURIComponent(tabletDeviceId)}`);

export interface ParticipantQuery {
  cohortCode?: string;
  active?: boolean;
  /** Case-insensitive search over the participant code AND the roster name. */
  q?: string;
  limit: number;
  offset: number;
}

/** One limit/offset page of the coded roster (server-side paging). */
export const getParticipantsPage = (
  query: ParticipantQuery,
): Promise<ParticipantOut[]> => {
  const params: Record<string, string> = {
    limit: String(query.limit),
    offset: String(query.offset),
  };
  if (query.cohortCode !== undefined) params.cohort_code = query.cohortCode;
  if (query.active !== undefined) params.active = String(query.active);
  if (query.q !== undefined) params.q = query.q;
  return apiGet<ParticipantOut[]>(withQuery("/admin/participants", params));
};

/** PATCH /admin/participants/{code}/ivr-consent. ADMIN only, audited.
 * Recording stamps ivr_consent_at_utc; withdrawing clears it. */
export const patchParticipantIvrConsent = (
  participantCode: string,
  input: { ivr_opt_in: boolean; consent_note?: string },
): Promise<ParticipantOut> =>
  apiPatch<ParticipantOut>(
    `/admin/participants/${encodeURIComponent(participantCode)}/ivr-consent`,
    input,
  );

export const getParticipant = (
  participantCode: string,
): Promise<ParticipantDetail> =>
  apiGet<ParticipantDetail>(
    `/admin/participants/${encodeURIComponent(participantCode)}`,
  );

export const getFacilitators = (): Promise<FacilitatorListItem[]> =>
  apiGet<FacilitatorListItem[]>("/admin/facilitators");

export const getFacilitatorDetail = (
  facilitatorCode: string,
): Promise<FacilitatorDetail> =>
  apiGet<FacilitatorDetail>(
    `/admin/facilitators/${encodeURIComponent(facilitatorCode)}`,
  );

export const getAlerts = (
  status?: "open" | "acknowledged" | "resolved",
): Promise<AlertOut[]> =>
  apiGet<AlertOut[]>(
    withQuery("/admin/alerts", status === undefined ? {} : { status }),
  );

export const getAlert = (alertCode: string): Promise<AlertOut> =>
  apiGet<AlertOut>(`/admin/alerts/${encodeURIComponent(alertCode)}`);

export interface AlertEventOut {
  id: string;
  action: "acknowledged" | "resolved";
  actor_email: string;
  note: string | null;
  created_at_utc: string;
}

/** Incident history, who acted on this alert, when, with what note. */
export const getAlertEvents = (alertCode: string): Promise<AlertEventOut[]> =>
  apiGet<AlertEventOut[]>(
    `/admin/alerts/${encodeURIComponent(alertCode)}/events`,
  );

/** Mark an open alert as acknowledged (idempotent; optional owner label). */
export const acknowledgeAlert = (
  alertCode: string,
  owner?: string,
): Promise<AlertOut> =>
  apiPost<AlertOut>(
    `/admin/alerts/${encodeURIComponent(alertCode)}/acknowledge`,
    owner ? { owner } : {},
  );

/** Resolve an alert (from open or acknowledged; optional closing note). */
export const resolveAlert = (
  alertCode: string,
  resolutionNote?: string,
): Promise<AlertOut> =>
  apiPost<AlertOut>(
    `/admin/alerts/${encodeURIComponent(alertCode)}/resolve`,
    resolutionNote ? { resolution_note: resolutionNote } : {},
  );

/** Revoke a lost/stolen tablet, locks the app at its next server contact. */
export const revokeDevice = (deviceId: string): Promise<DeviceOut> =>
  apiPost<DeviceOut>(`/admin/devices/${encodeURIComponent(deviceId)}/revoke`);

/** Undo a mistaken revocation before the tablet's next server contact. */
export const restoreDevice = (deviceId: string): Promise<DeviceOut> =>
  apiPost<DeviceOut>(`/admin/devices/${encodeURIComponent(deviceId)}/restore`);

/* ------------------------------------ staff accounts, audit, password ---- */

/**
 * One staff account. GET /admin/staff row and POST /admin/staff response
 * (StaffOut). Password material is never part of this shape: creation
 * takes an initial password the server hashes immediately, and no
 * endpoint ever echoes one back.
 */
export interface StaffAccount {
  id: string;
  email: string;
  role: "ADMIN" | "ME_READONLY";
  status: "active" | "suspended";
  mfa_enabled: boolean;
  created_at_utc: string;
}

/** POST /admin/staff body. ADMIN only (other roles get 403). */
export interface StaffCreateInput {
  email: string;
  role: "ADMIN" | "ME_READONLY";
  /** Must satisfy passwordMeetsPolicy, the server re-validates (422). */
  initial_password: string;
}

/** PATCH /admin/staff/{id} body, partial; self-edits are refused (422). */
export interface StaffPatchInput {
  role?: "ADMIN" | "ME_READONLY";
  /** false suspends the account (login refused); true reactivates it. */
  is_active?: boolean;
}

/** One audit trail row. GET /admin/audit (newest first; both admin roles). */
export interface AuditEntry {
  id: string;
  occurred_at_utc: string;
  actor_email: string;
  actor_role: string;
  /** Stable action code (LOGIN_SUCCESS, STAFF_CREATED, …). */
  action: string;
  target: string | null;
  detail: Record<string, unknown> | null;
}

/** GET /admin/staff, the staff roster (ADMIN role only; 403 otherwise). */
export const getStaff = (): Promise<StaffAccount[]> =>
  apiGet<StaffAccount[]>("/admin/staff");

/** POST /admin/staff, create a staff account (201; 409 duplicate email). */
export const createStaff = (input: StaffCreateInput): Promise<StaffAccount> =>
  apiPost<StaffAccount>("/admin/staff", input);

/** PATCH /admin/staff/{id}, change a role and/or suspend/reactivate. */
export const patchStaff = (
  id: string,
  input: StaffPatchInput,
): Promise<StaffAccount> =>
  apiPatch<StaffAccount>(`/admin/staff/${encodeURIComponent(id)}`, input);

/** GET /admin/audit, one page of the append-only trail, newest first. */
export const getAuditLog = (
  limit = 50,
  offset = 0,
): Promise<AuditEntry[]> =>
  apiGet<AuditEntry[]>(
    withQuery("/admin/audit", {
      limit: String(limit),
      offset: String(offset),
    }),
  );

/** POST /auth/me/password, the caller's own password (any admin role). */
export interface PasswordChangeResult {
  status: string;
}

/** Change the signed-in account's password (400 wrong current, 422 policy). */
export const changePassword = (
  currentPassword: string,
  newPassword: string,
): Promise<PasswordChangeResult> =>
  apiPost<PasswordChangeResult>("/auth/me/password", {
    current_password: currentPassword,
    new_password: newPassword,
  });

/**
 * Backend password policy (password_policy_error): at least 10 characters
 * with one uppercase letter, one lowercase letter and one digit, shared
 * by the self-service change and the staff-create initial password. The
 * forms use this for their live checklist; the server still enforces it.
 */
export function passwordMeetsPolicy(password: string): boolean {
  return (
    password.length >= 10 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password)
  );
}

/* ------------------------------------------------ roster write helpers --- */

export interface CreateFacilitatorRequest {
  facilitator_code: string;
  display_name: string;
  email?: string | null;
  languages?: string;
  status?: "active" | "on_leave";
  device_id?: string | null;
  /** Numeric tablet keypad code (4-8 digits). Null = not provisioned; the
   * facilitator cannot log in on a tablet until one is set. */
  login_code?: string | null;
}

export const createFacilitator = (
  body: CreateFacilitatorRequest,
): Promise<FacilitatorListItem> =>
  apiPost<FacilitatorListItem>("/admin/facilitators", body);

export interface CommunityOut {
  community_code: string;
  display_name: string;
  county: string | null;
  subcounty: string | null;
  ward: string | null;
  default_language: string;
  active: boolean;
  notes: string | null;
  created_at_utc: string;
}

export const createCommunity = (
  body: Partial<CommunityOut> & Pick<CommunityOut, "community_code" | "display_name">,
): Promise<CommunityOut> => apiPost<CommunityOut>("/admin/communities", body);

export interface AssignmentOut {
  facilitator_code: string;
  facilitator_name: string;
  cohort_code: string;
  valid_from: string;
  valid_to: string | null;
  is_current: boolean;
  note: string | null;
}

export interface CohortOut {
  group_code: string;
  cohort_name: string;
  audience: string;
  roster_size: number;
  participant_count: number;
  active: boolean;
  start_date: string | null;
  target_module: string | null;
  meeting_schedule: string | null;
  assignments: AssignmentOut[];
}

export interface CreateCohortRequest {
  group_code: string;
  audience: "MIL" | "HUSBAND" | "PBW";
  cohort_name: string;
  start_date?: string | null;
  target_module?: string | null;
  meeting_schedule?: string | null;
  roster_size?: number;
  active?: boolean;
  facilitator_code?: string | null;
  valid_from?: string | null;
}

export const createCohort = (
  communityCode: string,
  body: CreateCohortRequest,
): Promise<CohortOut> =>
  apiPost<CohortOut>(
    `/admin/communities/${encodeURIComponent(communityCode)}/cohorts`,
    body,
  );

export const assignFacilitator = (
  groupCode: string,
  body: {
    facilitator_code: string;
    valid_from: string;
    valid_to?: string | null;
    note?: string | null;
  },
): Promise<AssignmentOut> =>
  apiPost<AssignmentOut>(
    `/admin/cohorts/${encodeURIComponent(groupCode)}/facilitators`,
    body,
  );

export interface CreateParticipantRequest {
  /** Opaque stable code, 3-48 chars, uppercase letters/digits/hyphens. */
  participant_code: string;
  /** Existing cohort (group_code), it fixes the audience (§04). */
  group_code: string;
  /** RESTRICTED master-roster name (PRV-02), server-side only. */
  display_name?: string | null;
  preferred_language?: "samburu" | "sw";
  status?: "active" | "inactive";
  /** OPTIONAL register PIN (4-8 digits), the §04 "provisioned separately"
   * path: PINs never travel through bulk imports. Null = none; the tablet
   * register hides the PIN affordance for this participant. */
  pin?: string | null;
}

/** POST /admin/participants, create one coded participant (201; the
 * cohort determines the audience, consent is recorded separately). */
export const createParticipant = (
  body: CreateParticipantRequest,
): Promise<ParticipantOut> =>
  apiPost<ParticipantOut>("/admin/participants", body);

/** PATCH /admin/participants/{participant_code}/pin, provision, rotate, or
 * clear a participant's OPTIONAL register PIN (audited; the only path -
 * bulk imports reject pin columns by design, §04). Null clears it. */
export const patchParticipantPin = (
  participantCode: string,
  pin: string | null,
): Promise<ParticipantOut> =>
  apiPatch<ParticipantOut>(
    `/admin/participants/${encodeURIComponent(participantCode)}/pin`,
    { pin },
  );

/* ------------------------------------------- community edits + assignment -- */

export type CommunityPatch = Partial<{
  display_name: string;
  county: string | null;
  subcounty: string | null;
  ward: string | null;
  default_language: string;
  notes: string | null;
  active: boolean;
}>;

export const patchCommunity = (
  communityCode: string,
  body: CommunityPatch,
): Promise<CommunityOut> =>
  apiPatch<CommunityOut>(
    `/admin/communities/${encodeURIComponent(communityCode)}`,
    body,
  );

export const assignDevice = (
  deviceId: string,
  body: { community_code: string; group_code?: string | null },
): Promise<DeviceOut> =>
  apiPost<DeviceOut>(
    `/admin/devices/${encodeURIComponent(deviceId)}/assignment`,
    body,
  );

/** Cohort metadata edit, only non-key, non-linked fields (the server
 * rejects an empty patch with 422 "No editable fields supplied"). */
export type CohortPatch = Partial<{
  cohort_name: string;
  start_date: string | null;
  target_module: string | null;
  meeting_schedule: string | null;
  roster_size: number;
  active: boolean;
}>;

/** PATCH /admin/cohorts/{group_code}, partial cohort metadata edit;
 * group_code/audience/community are fixed and never move here. */
export const patchCohort = (
  groupCode: string,
  body: CohortPatch,
): Promise<CohortOut> =>
  apiPatch<CohortOut>(`/admin/cohorts/${encodeURIComponent(groupCode)}`, body);

/* ------------------------------------------------------ guarded deletes --- */

/** Confirmation for a guarded hard delete (the audit row is the ledger). */
export interface DeleteResult {
  entity: string;
  code: string;
  deleted: boolean;
}

/** DELETE /admin/communities/{community_code}, 422 names the blocking
 * cohorts and assigned tablet devices verbatim; nothing cascades. */
export const deleteCommunity = (
  communityCode: string,
): Promise<DeleteResult> =>
  apiDelete<DeleteResult>(
    `/admin/communities/${encodeURIComponent(communityCode)}`,
  );

/** DELETE /admin/cohorts/{group_code}, 422 while participants,
 * facilitator assignments or tablets still reference the cohort. */
export const deleteCohort = (groupCode: string): Promise<DeleteResult> =>
  apiDelete<DeleteResult>(`/admin/cohorts/${encodeURIComponent(groupCode)}`);

/** DELETE /admin/facilitators/{facilitator_code}, 422 while any
 * assignment row (current or historical) references the facilitator. */
export const deleteFacilitator = (
  facilitatorCode: string,
): Promise<DeleteResult> =>
  apiDelete<DeleteResult>(
    `/admin/facilitators/${encodeURIComponent(facilitatorCode)}`,
  );

/** Facilitator metadata edit, only non-key, non-linked fields (the
 * server rejects an empty patch with 422 "No editable fields supplied";
 * facilitator_code and the device link never move here). */
export type FacilitatorPatch = Partial<{
  display_name: string;
  email: string;
  languages: string;
  status: "active" | "on_leave";
  staff_reference: string;
  /** Provision / rotate the tablet keypad code (4-8 digits). */
  login_code: string;
}>;

/** PATCH /admin/facilitators/{facilitator_code}, partial metadata edit;
 * answers the roster item (FacilitatorListItem shape). */
export const patchFacilitator = (
  facilitatorCode: string,
  body: FacilitatorPatch,
): Promise<FacilitatorListItem> =>
  apiPatch<FacilitatorListItem>(
    `/admin/facilitators/${encodeURIComponent(facilitatorCode)}`,
    body,
  );

/** DELETE /admin/participants/{participant_code}, no other table
 * references a participant, so this removes exactly that roster row. */
export const deleteParticipant = (
  participantCode: string,
): Promise<DeleteResult> =>
  apiDelete<DeleteResult>(
    `/admin/participants/${encodeURIComponent(participantCode)}`,
  );

/* -------------------------------------------------------- bulk imports --- */

export interface BulkRowResult {
  row: number;
  status: "created" | "error";
  code: string | null;
  error: string | null;
}

export interface BulkImportResult {
  created_count: number;
  error_count: number;
  rows: BulkRowResult[];
}

export const bulkFacilitators = (
  csv: string,
): Promise<BulkImportResult> =>
  apiPost<BulkImportResult>("/admin/facilitators/bulk", { csv });

export const bulkParticipants = (csv: string): Promise<BulkImportResult> =>
  apiPost<BulkImportResult>("/admin/participants/bulk", { csv });

/** POST /admin/communities/bulk, create-only community CSV import
 * (per-row results; an existing code is a row error, never an overwrite). */
export const bulkCommunities = (csv: string): Promise<BulkImportResult> =>
  apiPost<BulkImportResult>("/admin/communities/bulk", { csv });

/* ------------------------------------------------ content registry ------ */

/*
 * Content registry admin API (WFP-EP-1 story 5), mirrors of
 * wfp-snd-backend/app/schemas/admin_content.py. Reads (list/detail/
 * languages) are open to both admin roles; every write (patch/publish)
 * is ADMIN only and audited server-side (MODULE_UPDATED,
 * MODULE_PUBLISHED). Governance is server-enforced and surfaces here
 * only as typed errors: PATCHing MIL06 publishable=true and POSTing its
 * publish both answer 422 "MIL06 stays locked until programme sign-off"
 *, the portal shows that detail verbatim, it never re-implements the
 * gate.
 */

/** Closed audience tracks (registry Literal; migration 0007 curriculum). */
export type AudienceTrack = "MIL" | "HUSBAND" | "PBW";

/** Closed module lifecycle (registry Literal). */
export type ModuleStatus = "draft" | "review" | "published" | "retired";

/** GET /admin/modules row, one registry module + its asset rollup. */
export interface ModuleListItem {
  module_code: string;
  audience_track: AudienceTrack;
  title: string;
  module_order: number;
  status: ModuleStatus;
  publishable: boolean;
  updated_at_utc: string;
  asset_count: number;
  languages: string[];
}

/** One registered module asset, an already-uploaded file pinned by sha256. */
export interface ModuleAsset {
  id: string;
  module_code: string;
  asset_key: string;
  asset_type: "audio" | "video" | "image" | "document";
  language: string;
  file_uri: string;
  sha256: string;
  duration_sec: number | null;
  size_bytes: number;
  updated_at_utc: string;
}

/** GET /admin/modules/{code}, module fields plus its assets. */
export interface ModuleDetail {
  module_code: string;
  audience_track: AudienceTrack;
  title: string;
  module_order: number;
  status: ModuleStatus;
  publishable: boolean;
  created_at_utc: string;
  updated_at_utc: string;
  assets: ModuleAsset[];
}

/* --------------------------------------------------------- screen map --- */

/** One language's live upload filling a slot (GET
 * /admin/modules/{code}/screens). Computed by the server on every read
 * against module_assets, coverage is never stored, so it can never go
 * stale. */
export interface SlotCoverage {
  language: string;
  asset_key: string;
  file_uri: string;
  updated_at_utc: string;
}

/** One slot a screen block consumes, in authoring order. Media slots
 * (audio/video) carry their LMS-style attachments as ordered children -
 * a transcript (and for video, WebVTT captions) bound to that exact
 * media file, never free-floating. game_ref slots have expected_key
 * null: they are filled by deck authoring, not uploads. */
export interface ScreenSlot {
  field: string;
  order: number;
  type: "audio" | "video" | "image" | "document" | "game_ref";
  required: boolean;
  label: string;
  expected_key: string | null;
  /** game_ref slots only: which of the module's mapped decks this
   *  screen runs. Null = unbound, the tablet runs its fixture deck
   *  for this screen. Absent on media slots. */
  game_code: GameCode | null;
  coverage: SlotCoverage[];
  children: ScreenSlot[];
}

/** One block of the module's session flow, in delivery order. */
export interface ModuleScreenBlock {
  block_id: string;
  block_order: number;
  block_type: string;
  label_en: string;
  slots: ScreenSlot[];
}

/** GET /admin/modules/{code}/screens, the module's session-flow blocks
 * in order, each slot with live per-language upload coverage (both admin
 * roles). The canonical asset_key for a slot is its expected_key, an
 * upload with that key fills that slot. */
export const getModuleScreens = (
  moduleCode: string,
): Promise<ModuleScreenBlock[]> =>
  apiGet<ModuleScreenBlock[]>(
    `/admin/modules/${encodeURIComponent(moduleCode)}/screens`,
  );

/** GET /admin/modules/{code}/screen-templates row: a screen KIND a new
 *  screen is created from, with its frozen slot schema (read-only
 *  reference data; the created screen owns its slots). */
export interface ScreenTemplate {
  block_type: string;
  label_en: string;
  slots: ScreenSlot[];
}

export const getScreenTemplates = (
  moduleCode: string,
): Promise<ScreenTemplate[]> =>
  apiGet<ScreenTemplate[]>(
    `/admin/modules/${encodeURIComponent(moduleCode)}/screen-templates`,
  );

/** POST /admin/modules/{code}/screens body. ADMIN only; the new screen
 *  carries the template's slot schema with expected_keys rewritten to
 *  its own block id. position inserts (1-based), absent appends. */
export interface ScreenCreateInput {
  block_type: string;
  label_en?: string;
  position?: number;
}

export const createModuleScreen = (
  moduleCode: string,
  input: ScreenCreateInput,
): Promise<ModuleScreenBlock> =>
  apiPost<ModuleScreenBlock>(
    `/admin/modules/${encodeURIComponent(moduleCode)}/screens`,
    input,
  );

/** PATCH /admin/modules/{code}/screens/{blockId} body. ADMIN only;
 *  position moves (orders renormalize server-side), game_code binds a
 *  game screen to one of the module's mapped decks (null unbinds). */
export interface ScreenPatchInput {
  label_en?: string;
  position?: number;
  game_code?: GameCode | null;
}

export const patchModuleScreen = (
  moduleCode: string,
  blockId: string,
  input: ScreenPatchInput,
): Promise<ModuleScreenBlock> =>
  apiPatch<ModuleScreenBlock>(
    `/admin/modules/${encodeURIComponent(moduleCode)}/screens/${encodeURIComponent(blockId)}`,
    input,
  );

/** DELETE /admin/modules/{code}/screens/{blockId} result: the removed
 *  screen plus the uploads it orphaned (assets are never cascade-
 *  deleted, staff decide what to do with them). */
export interface ScreenRemoved {
  block_id: string;
  orphaned_asset_keys: string[];
}

export const deleteModuleScreen = (
  moduleCode: string,
  blockId: string,
): Promise<ScreenRemoved> =>
  apiDelete<ScreenRemoved>(
    `/admin/modules/${encodeURIComponent(moduleCode)}/screens/${encodeURIComponent(blockId)}`,
  );

/** PATCH /admin/modules/{code} body. ADMIN only, partial (422 on the
 * MIL06 publishable gate and on per-audience module_order clashes). */
export interface ModulePatchInput {
  title?: string;
  module_order?: number;
  status?: ModuleStatus;
  publishable?: boolean;
}

/** POST /admin/modules/{code}/publish response, the minted package row. */
export interface PublishResult {
  module_code: string;
  audience_track: AudienceTrack;
  package_version: string;
  manifest_sha256: string;
  approval_status: string;
  asset_count: number;
}

/** GET /admin/languages row, the governed catalogue with live coverage.
 * label/status/notes/updated_at_utc are catalogue fields; asset_count is
 * the real number of registered narration assets in that language. */
export interface LanguageAssetCount {
  language: string;
  asset_count: number;
  label: string;
  status: "active" | "retired" | string;
  notes: string;
  updated_at_utc: string | null;
}

export interface LanguageAddInput {
  code: string;
  label: string;
  notes?: string;
}

export interface LanguagePatchInput {
  label?: string;
  status?: "active" | "retired";
  notes?: string;
}

/** GET /admin/modules, the registry list, optionally one audience track. */
export const getModules = (
  audience?: AudienceTrack,
): Promise<ModuleListItem[]> =>
  apiGet<ModuleListItem[]>(
    withQuery(
      "/admin/modules",
      audience === undefined ? {} : { audience_track: audience },
    ),
  );

/** GET /admin/modules/{code}, one module including its assets. */
export const getModule = (moduleCode: string): Promise<ModuleDetail> =>
  apiGet<ModuleDetail>(`/admin/modules/${encodeURIComponent(moduleCode)}`);

/** POST /admin/modules. ADMIN only; the server enforces unique codes,
 * per-audience sequence order and the MIL06 sign-off gate. New modules
 * start as draft; authoring continues on the module's workspace page. */
export interface ModuleCreateInput {
  module_code: string;
  audience_track: AudienceTrack;
  title: string;
  module_order: number;
  publishable?: boolean;
}

export const createModule = (input: ModuleCreateInput): Promise<ModuleDetail> =>
  apiPost<ModuleDetail>("/admin/modules", input);

/** PATCH /admin/modules/{code}. ADMIN only (422 carries the server's
 * governance/validation detail verbatim, e.g. the MIL06 sign-off gate). */
export const patchModule = (
  moduleCode: string,
  input: ModulePatchInput,
): Promise<ModuleDetail> =>
  apiPatch<ModuleDetail>(
    `/admin/modules/${encodeURIComponent(moduleCode)}`,
    input,
  );

/** POST /admin/modules/{code}/publish. ADMIN only; preconditions
 * (status "review" + publishable + ≥1 asset) enforced server-side with
 * honest 422s; on success mints a published content package. */
export const publishModule = (moduleCode: string): Promise<PublishResult> =>
  apiPost<PublishResult>(
    `/admin/modules/${encodeURIComponent(moduleCode)}/publish`,
  );

/* ---------------------------------------------------- module game decks ---- */

/** One card in a game deck (all five templates share this shape). */
/** One answer option on a card (G02 outcomes, G04 helper picks).
 * Mirrors the backend DeckChoice, which mirrors the tablet contract. */
export interface DeckChoice {
  option_id: string;
  image_asset_key?: string | null;
  is_valid?: boolean | null;
  outcome_asset_key?: string | null;
  outcome_audio_asset_key?: string | null;
  note?: string | null;
}

export type ClassifyTarget = "GO" | "GROW" | "GLOW";
export type AgeBand = "under_6m" | "6_to_23m" | "24m_plus";
export type GameMode =
  | "multiple_valid_no_correct"
  | "flip_and_discover"
  | "choose_outcome"
  | "classify_one_by_one"
  | "build_plate"
  | "multi_select_helpers"
  | "promise";

/** One card in a game deck, the authoring mirror of the tablet contract
 * (contracts/game-deck.schema.json). Templates read the fields their
 * engine needs: G01 flips (image + question audio + reveal stack),
 * G02 scenario choices with outcomes, G03 classify buckets, G04 helper
 * picks with is_valid, G05 commitment action codes. */
export interface DeckCard {
  key: string;
  order?: number | null;
  label?: string | null;
  image_asset_key?: string | null;
  question_audio_asset_key?: string | null;
  prompt_text_en?: string | null;
  answer_items_en?: string[];
  classify_target?: ClassifyTarget | null;
  explanation_audio_asset_key?: string | null;
  choices?: DeckChoice[];
  action_code?: string | null;
  age_band?: AgeBand | null;
  note?: string | null;
}

/** Deck manifest, the authoring mirror of the tablet contract. G05
 * Family Promise decks must carry skip_allowed and aggregate_only true,
 * the server refuses anything else. */
export interface GameDeck {
  /** Heading and instruction the tablet shows above the cards. */
  question_en?: string | null;
  instruction_en?: string | null;
  instruction_audio_asset_key?: string | null;
  mode?: GameMode | null;
  child_age_band?: AgeBand | null;
  skip_allowed: boolean;
  aggregate_only: boolean;
  categories: string[];
  cards: DeckCard[];
}

/** GET /admin/modules/{code}/games row, one mapped game activity. */
export interface ModuleGameOut {
  id: string;
  module_code: string;
  game_code: "G01" | "G02" | "G03" | "G04" | "G05";
  game_label: string;
  deck: GameDeck;
  order_in_module: number;
  active: boolean;
  updated_at_utc: string;
}

export const GAME_CODES = ["G01", "G02", "G03", "G04", "G05"] as const;
export type GameCode = (typeof GAME_CODES)[number];

export const GAME_LABELS: Record<GameCode, string> = {
  G01: "Flip & Discover",
  G02: "What Happens Next?",
  G03: "Food Classification / Healthy Plate",
  G04: "Who Can Help?",
  G05: "Family Promise",
};

/** GET /admin/modules/{code}/games, the module's mapped games, ordered. */
export const getModuleGames = (moduleCode: string): Promise<ModuleGameOut[]> =>
  apiGet<ModuleGameOut[]>(
    `/admin/modules/${encodeURIComponent(moduleCode)}/games`,
  );

/** POST /admin/modules/{code}/games. ADMIN only; 409 when the template
 * is already mapped (the server names the clash). */
export const addModuleGame = (
  moduleCode: string,
  input: { game_code: GameCode; deck: GameDeck; order_in_module: number; active: boolean },
): Promise<ModuleGameOut> =>
  apiPost<ModuleGameOut>(
    `/admin/modules/${encodeURIComponent(moduleCode)}/games`,
    input,
  );

/** PATCH /admin/modules/{code}/games/{game_id}. ADMIN only. */
export const patchModuleGame = (
  moduleCode: string,
  gameId: string,
  input: Partial<{ deck: GameDeck; order_in_module: number; active: boolean }>,
): Promise<ModuleGameOut> =>
  apiPatch<ModuleGameOut>(
    `/admin/modules/${encodeURIComponent(moduleCode)}/games/${encodeURIComponent(gameId)}`,
    input,
  );

/** DELETE /admin/modules/{code}/games/{game_id}. ADMIN only; unmaps the
 * game (assets stay in the registry). */
export const deleteModuleGame = (
  moduleCode: string,
  gameId: string,
): Promise<DeleteResult> =>
  apiDelete<DeleteResult>(
    `/admin/modules/${encodeURIComponent(moduleCode)}/games/${encodeURIComponent(gameId)}`,
  );

/** GET /admin/languages, the governed catalogue + per-language asset counts. */
export const getLanguages = (): Promise<LanguageAssetCount[]> =>
  apiGet<LanguageAssetCount[]>("/admin/languages");

/** POST /admin/languages. ADMIN only; 409 when the code already exists. */
export const addLanguage = (input: LanguageAddInput): Promise<LanguageAssetCount> =>
  apiPost<LanguageAssetCount>("/admin/languages", input);

/** PATCH /admin/languages/{code}. ADMIN only. */
export const patchLanguage = (
  code: string,
  input: LanguagePatchInput,
): Promise<LanguageAssetCount> =>
  apiPatch<LanguageAssetCount>(`/admin/languages/${encodeURIComponent(code)}`, input);

/** DELETE /admin/languages/{code}. ADMIN only; 422 names the blocker
 * when registered assets still reference the language. */
export const deleteLanguage = (code: string): Promise<DeleteResult> =>
  apiDelete<DeleteResult>(`/admin/languages/${encodeURIComponent(code)}`);

/* --------------------------------------------- support contacts -------- */

/*
 * Offline help directory (backend admin_support.py): the official
 * service numbers the tablet surfaces for help and referrals. Phone is
 * stored in full, institutional contacts, not participant PII.
 */
export interface SupportContactOut {
  contact_id: string;
  role: string;
  scope_type: "global" | "community";
  community_code: string | null;
  phone: string;
  escalation_phone: string | null;
  languages: string[];
  operating_hours: string;
  active_from: string | null;
  active_to: string | null;
  display_priority: number;
  status: "active" | "inactive";
  updated_at_utc: string;
}

export interface SupportContactAddInput {
  contact_id: string;
  role: string;
  scope_type: "global" | "community";
  community_code?: string | null;
  phone: string;
  escalation_phone?: string | null;
  languages?: string[];
  operating_hours?: string;
  active_from?: string | null;
  active_to?: string | null;
  display_priority?: number;
}

export interface SupportContactPatchInput {
  role?: string;
  phone?: string;
  escalation_phone?: string | null;
  languages?: string[];
  operating_hours?: string;
  active_from?: string | null;
  active_to?: string | null;
  display_priority?: number;
  status?: "active" | "inactive";
}

/** GET /admin/support-contacts, the help directory, display order. */
export const getSupportContacts = (
  scope?: "global" | "community",
  community?: string,
): Promise<SupportContactOut[]> =>
  apiGet<SupportContactOut[]>(
    withQuery(
      "/admin/support-contacts",
      scope === undefined && community === undefined
        ? {}
        : {
            ...(scope === undefined ? {} : { scope }),
            ...(community === undefined ? {} : { community }),
          },
    ),
  );

/** POST /admin/support-contacts. ADMIN only; 409 on duplicate id,
 * 422 naming the unknown community. */
export const addSupportContact = (
  input: SupportContactAddInput,
): Promise<SupportContactOut> =>
  apiPost<SupportContactOut>("/admin/support-contacts", input);

/** PATCH /admin/support-contacts/{id}. ADMIN only; scope fixed at create. */
export const patchSupportContact = (
  contactId: string,
  input: SupportContactPatchInput,
): Promise<SupportContactOut> =>
  apiPatch<SupportContactOut>(
    `/admin/support-contacts/${encodeURIComponent(contactId)}`,
    input,
  );

/** DELETE /admin/support-contacts/{id}. ADMIN only. */
export const deleteSupportContact = (contactId: string): Promise<DeleteResult> =>
  apiDelete<DeleteResult>(
    `/admin/support-contacts/${encodeURIComponent(contactId)}`,
  );

/* --------------------------------------- asset upload + media library --- */

/*
 * Asset upload + library API (WFP-EP-1 "Asset upload UI"), mirrors of
 * wfp-snd-backend app/schemas/admin_content.py and its streamed upload
 * endpoint. The library read (GET /admin/assets) is open to both admin
 * roles; the upload (POST /admin/modules/{code}/assets/upload, ADMIN
 * only, the server answers 403 for ME_READONLY, surfaced verbatim)
 * streams the file to VPS disk and registers the row, computing sha256
 * and size on the fly. Upsert key is (module_code, asset_key,
 * language): 201 registers a new asset, 200 replaces it in place.
 */

/** Closed asset kinds (registry Literal). The upload derives the kind
 * from the file's content-type when asset_type is omitted, anything it
 * cannot derive is an honest 422 (documents always pass asset_type
 * explicitly: a PDF's content-type is not a derive-able prefix). */
export type AssetType = "audio" | "video" | "image" | "document";

/** Closed narration languages (registry Literal). */
export type AssetLanguage = "samburu" | "sw" | "en";

/** GET /admin/assets row, the stored asset (AssetOut, mirrored above as
 * ModuleAsset) joined to its module, so the library renders the module
 * title/audience without a second round-trip. Newest first, limit 200. */
export interface AssetListItem extends ModuleAsset {
  module_title: string;
  audience_track: AudienceTrack;
}

/** POST /admin/modules/{code}/assets/upload body, the file plus the
 * upsert key. The server re-validates every field (422 with its own
 * detail) and caps the stream at ASSET_UPLOAD_MAX_BYTES (413). */
export interface AssetUploadInput {
  moduleCode: string;
  file: File;
  assetKey: string;
  language: AssetLanguage;
  /** Omitted → derived server-side from the file's content-type. */
  assetType?: AssetType;
}

/** The server's upload cap (asset_upload_max_bytes), the form refuses
 * larger files client-side with the same words the 413 detail carries. */
export const ASSET_UPLOAD_MAX_BYTES = 200 * 1024 * 1024;

/** The server's asset_key grammar (admin_content.py _ASSET_KEY_RE). */
export const ASSET_KEY_PATTERN = /^[a-z0-9_]{1,64}$/;

/**
 * Authed multipart POST, the upload twin of apiPost: same token header
 * and 401 handling, but the body is FormData so the browser sets the
 * multipart boundary and the file streams. 201 (registered) and 200
 * (replaced) both return the stored asset, the backend's AssetOut
 * shape, mirrored as ModuleAsset.
 */
export async function uploadAsset(
  input: AssetUploadInput,
): Promise<ModuleAsset> {
  const token = getToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Contract-Version": "1.0.0",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const body = new FormData();
  body.append("file", input.file);
  body.append("asset_key", input.assetKey);
  body.append("language", input.language);
  if (input.assetType !== undefined) body.append("asset_type", input.assetType);

  const path = `/admin/modules/${encodeURIComponent(input.moduleCode)}/assets/upload`;
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/v1${path}`, {
      method: "POST",
      headers,
      body,
      cache: "no-store",
    });
  } catch (cause) {
    throw new ApiError(
      `Cannot reach the API at ${API_BASE} (${(cause as Error).message})`,
      0,
    );
  }

  if (res.status === 401) {
    clearToken();
    redirectToSignIn();
    throw new ApiError("Session expired, redirecting to sign-in", 401);
  }

  if (!res.ok) {
    const detail = await readErrorDetail(res);
    throw new ApiError(`POST ${path} failed (${res.status})`, res.status, detail);
  }

  const asset = (await res.json()) as ModuleAsset;
  // Same as every other write: without this the page keeps reading the
  // cached module and shows the new file as missing.
  invalidateApiCache();
  pokeRevalidation();
  return asset;
}

/** GET /admin/assets, every registered asset across modules (both
 * admin roles; newest first, limit 200). */
export const getAssets = (): Promise<AssetListItem[]> =>
  apiGet<AssetListItem[]>("/admin/assets");

/** GET /admin/assets/{id}/file path, relative to /api/v1, the authed
 * fetch layer adds the base URL and Bearer header. A raw <img src> or
 * <audio src> cannot carry the Authorization header, so previews and
 * downloads fetch through getAssetFileBlob instead. */
export const assetFileUrl = (assetId: string): string =>
  `/admin/assets/${encodeURIComponent(assetId)}/file`;

/** GET /admin/assets/{id}/file, the stored bytes as a Blob (both admin
 * roles); callers mint an object URL for inline previews and downloads. */
export const getAssetFileBlob = (assetId: string): Promise<Blob> =>
  fetchExportBlob(assetFileUrl(assetId));

/** POST /admin/modules/{code}/assets/text. ADMIN only; document slots
 * (prompts, transcripts) are authored as typed text - the backend writes
 * the same .txt an upload would produce. */
export function saveTextAsset(input: {
  moduleCode: string;
  assetKey: string;
  language: string;
  content: string;
}): Promise<ModuleAsset> {
  return apiPost<ModuleAsset>(
    `/admin/modules/${encodeURIComponent(input.moduleCode)}/assets/text`,
    {
      asset_key: input.assetKey,
      language: input.language,
      content: input.content,
    },
  );
}

/** GET /admin/modules/{code}/assets/{key}/text?language=.. - the saved
 * text for one document slot, loads the authoring textarea. */
export function getTextAsset(
  moduleCode: string,
  assetKey: string,
  language: string,
): Promise<{ asset_key: string; language: string; content: string }> {
  return apiGet(
    `/admin/modules/${encodeURIComponent(
      moduleCode,
    )}/assets/${encodeURIComponent(assetKey)}/text?language=${encodeURIComponent(
      language,
    )}`,
  );
}

export interface AssetDeleteResult {
  status: string;
  /** The published package that still lists the removed file: new tablet
   * syncs fail until the module is published again. */
  stale_published_package?: string | null;
}

/** DELETE /admin/modules/{code}/assets/{id}. ADMIN only; removes one
 * registered upload (e.g. an orphan whose key matches no screen slot).
 * The server records the deletion in the audit log. */
export const deleteAsset = (
  moduleCode: string,
  assetId: string,
): Promise<AssetDeleteResult> =>
  apiDelete<AssetDeleteResult>(
    `/admin/modules/${encodeURIComponent(moduleCode)}/assets/${encodeURIComponent(assetId)}`,
  );

/* ------------------------------------------------------------- reports --- */

/** Authed Excel export, fetches with Bearer and hands back a Blob. */
async function fetchExportBlob(path: string): Promise<Blob> {
  const token = getToken();
  const headers: Record<string, string> = {
    "X-Contract-Version": "1.0.0",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/v1${path}`, { headers, cache: "no-store" });
  } catch (cause) {
    throw new ApiError(
      `Cannot reach the API at ${API_BASE} (${(cause as Error).message})`,
      0,
    );
  }
  if (res.status === 401) {
    clearToken();
    redirectToSignIn();
    throw new ApiError("Session expired, redirecting to sign-in", 401);
  }
  if (!res.ok) {
    const detail = await readErrorDetail(res);
    throw new ApiError(`GET ${path} failed (${res.status})`, res.status, detail);
  }
  return res.blob();
}

export const downloadWfpSimplifiedWorkbook = (): Promise<Blob> =>
  fetchExportBlob("/reports/wfp-simplified.xlsx");

export const downloadMeComprehensiveWorkbook = (): Promise<Blob> =>
  fetchExportBlob("/reports/me-comprehensive.xlsx");

/* ----------------------------------------------- roster entity exports --- */

/**
 * Roster exports, one-sheet workbooks per entity (both admin roles may
 * download). Participants are codes only: names, phone numbers and
 * msisdn_hash never leave the database in any export (§04/KDPA).
 */
export type RosterExportEntity =
  | "communities"
  | "participants"
  | "facilitators"
  | "cohorts"
  | "devices";

export const downloadRosterExport = (
  entity: RosterExportEntity,
): Promise<Blob> => fetchExportBlob(`/admin/${entity}/export.xlsx`);

/** Call-out roster for ONE group, the single RESTRICTED name-bearing
 * export (master roster, PRV-02); audited on download. */
export const downloadGroupRoster = (groupCode: string): Promise<Blob> =>
  fetchExportBlob(
    `/admin/cohorts/${encodeURIComponent(groupCode)}/roster.xlsx`,
  );

/**
 * The participants endpoint returns no total count, so the register pages
 * the current filter with real limit/offset requests until a short page
 * is seen, giving exact counts (and full-filter search) without guessing.
 * Rows are fetched in parallel batches; `complete` is false only if the
 * register exceeds MAX_REGISTER_ROWS, in which case the UI says so.
 */
export interface ParticipantRegisterResult {
  rows: ParticipantOut[];
  /** False when the cap was hit, the true total is at least rows.length. */
  complete: boolean;
}

const PAGE_LIMIT = 50;
const PARALLEL_PAGES = 8;
export const MAX_REGISTER_ROWS = PAGE_LIMIT * PARALLEL_PAGES * 6; // 2,400

export async function getParticipantRegister(
  filter: { cohortCode?: string; active?: boolean; q?: string } = {},
): Promise<ParticipantRegisterResult> {
  const rows: ParticipantOut[] = [];
  for (
    let batchStart = 0;
    batchStart < MAX_REGISTER_ROWS;
    batchStart += PAGE_LIMIT * PARALLEL_PAGES
  ) {
    const pages = await Promise.all(
      Array.from({ length: PARALLEL_PAGES }, (_, i) =>
        getParticipantsPage({
          ...filter,
          limit: PAGE_LIMIT,
          offset: batchStart + i * PAGE_LIMIT,
        }),
      ),
    );
    let shortPage = false;
    for (const page of pages) {
      rows.push(...page);
      if (page.length < PAGE_LIMIT) {
        shortPage = true;
        break;
      }
    }
    if (shortPage) return { rows, complete: true };
  }
  return { rows, complete: false };
}
