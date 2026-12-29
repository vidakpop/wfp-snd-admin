/**
 * Admin auth API client — the only module that talks to the FastAPI auth
 * endpoints (contract 1.0.x, mounted at /api/v1/auth; authoritative shapes:
 * wfp-snd-backend app/schemas/admin_auth.py + app/api/v1/admin_auth.py).
 *
 * Contract notes verified against the live backend (Dec 2026):
 * - POST /login takes ONLY {email, password} (pydantic extra="forbid") and
 *   returns either a full session {token, email, role, mfa_enabled} or an
 *   MFA challenge {mfa_required: true, challenge_token} (5-minute TTL).
 * - 401 → {detail: "Invalid credentials"}; the 423 lock detail is an OBJECT
 *   {message, locked_until_utc, retry_after_seconds} plus a Retry-After
 *   header in seconds (5 consecutive failures → 15-minute lock).
 * - POST /mfa/challenge {challenge_token, code} → AdminLoginResponse.
 * - POST /mfa/enroll (Bearer) → {secret, otpauth_uri}; MFA stays DISABLED
 *   until POST /mfa/verify (Bearer) {code} confirms → {mfa_enabled: true}.
 * - GET /me (Bearer) → {email, role, mfa_enabled}; POST /logout is public
 *   and stateless (the client discards the token).
 *
 * Only the JWT is ever persisted (token.ts). Passwords and TOTP secrets
 * never touch storage: the sign-in drops the password from React state as
 * soon as the backend accepts it, and the enrollment secret only lives in
 * the enrollment sheet's state.
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

/** A dead or black-holing backend must surface the honest "unreachable"
 * state instead of hanging a form open. */
const REQUEST_TIMEOUT_MS = 12_000;

export type SessionUser = {
  email: string;
  role: string;
  mfa_enabled: boolean;
};

export type AuthErrorKind =
  | "invalid-credentials" // POST /login 401
  | "account-locked" // POST /login 423 (+ Retry-After seconds)
  | "invalid-mfa-code" // challenge/verify 401 — wrong TOTP code
  | "mfa-challenge-invalid" // challenge 401 — bad/expired token, MFA not enrolled
  | "mfa-already-enabled" // enroll 409
  | "no-mfa-enrollment" // verify 400 — no secret provisioned yet
  | "invalid-session" // /me 401 — guard: clearToken + redirect
  | "forbidden" // /me 403 — role not allowed in the portal
  | "bad-request" // 422 validation
  | "network" // fetch rejected / timed out
  | "server"; // 5xx or unexpected payload

interface AuthErrorOptions {
  retryAfterSeconds?: number;
  lockedUntilUtc?: string;
  detail?: unknown;
}

export class AuthError extends Error {
  readonly kind: AuthErrorKind;
  readonly retryAfterSeconds?: number;
  readonly lockedUntilUtc?: string;
  readonly detail?: unknown;

  constructor(
    kind: AuthErrorKind,
    message: string,
    options: AuthErrorOptions = {},
  ) {
    super(message);
    this.name = "AuthError";
    this.kind = kind;
    this.retryAfterSeconds = options.retryAfterSeconds;
    this.lockedUntilUtc = options.lockedUntilUtc;
    this.detail = options.detail;
  }
}

/** Login is two-shaped: a full session, or an MFA challenge to complete. */
export type LoginOutcome =
  | { status: "session"; token: string; user: SessionUser }
  | { status: "mfa-required"; challengeToken: string };

/** Human-readable backend origin for the honest "can't reach" messages. */
export const apiOrigin = (): string => API_BASE.replace(/^https?:\/\//, "");

interface AuthRequest {
  method?: "GET" | "POST";
  body?: unknown;
  token?: string;
  keepalive?: boolean;
}

async function authFetch(
  path: string,
  request: AuthRequest = {},
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(`${API_BASE}${path}`, {
      method: request.method ?? "GET",
      cache: "no-store",
      keepalive: request.keepalive,
      signal: controller.signal,
      headers: {
        ...(request.body !== undefined
          ? { "Content-Type": "application/json" }
          : {}),
        ...(request.token
          ? { Authorization: `Bearer ${request.token}` }
          : {}),
      },
      body: request.body !== undefined ? JSON.stringify(request.body) : undefined,
    });
  } catch {
    // fetch rejects on network failure AND on our own timeout abort —
    // both mean "the backend is not reachable right now".
    throw new AuthError("network", "Can’t reach the WFP SND server");
  } finally {
    clearTimeout(timer);
  }
}

type JsonRecord = Record<string, unknown>;

async function readJson(res: Response): Promise<JsonRecord | null> {
  try {
    const data: unknown = await res.json();
    return typeof data === "object" && data !== null
      ? (data as JsonRecord)
      : null;
  } catch {
    return null;
  }
}

/** FastAPI detail: a string, an object (423 lock carries .message), or a
 * pydantic 422 array of {msg} entries. */
function detailText(payload: JsonRecord | null): string | null {
  const detail: unknown = payload?.["detail"];
  if (typeof detail === "string" && detail.length > 0) return detail;
  if (Array.isArray(detail)) {
    const messages = detail
      .map((entry) =>
        typeof entry === "object" &&
        entry !== null &&
        "msg" in entry &&
        typeof entry.msg === "string"
          ? entry.msg
          : null,
      )
      .filter((msg): msg is string => msg !== null);
    return messages.length > 0 ? messages.join(" · ") : null;
  }
  if (typeof detail === "object" && detail !== null && "message" in detail) {
    const message = (detail as { message: unknown }).message;
    if (typeof message === "string" && message.length > 0) return message;
  }
  return null;
}

const FALLBACK_MESSAGES: Record<AuthErrorKind, string> = {
  "invalid-credentials": "Invalid credentials",
  "account-locked": "Account locked after repeated failed logins",
  "invalid-mfa-code": "Invalid MFA code",
  "mfa-challenge-invalid": "Invalid challenge token",
  "mfa-already-enabled": "MFA is already enabled for this account",
  "no-mfa-enrollment": "No MFA enrollment in progress",
  "invalid-session": "Session expired — sign in again",
  forbidden: "This account isn’t allowed to use the admin portal",
  "bad-request": "The server rejected the request format",
  network: "Can’t reach the WFP SND server",
  server: "The server couldn’t process the request",
};

async function authErrorFrom(
  res: Response,
  statusKinds: Record<number, AuthErrorKind>,
): Promise<AuthError> {
  const payload = await readJson(res);

  // 423 lock: the Retry-After header is authoritative; the body carries the
  // same count plus the absolute unlock time (backend LOCKOUT: 15 minutes).
  if (res.status === 423) {
    const detail =
      typeof payload?.["detail"] === "object" && payload["detail"] !== null
        ? (payload["detail"] as JsonRecord)
        : {};
    const headerAfter = Number(res.headers.get("Retry-After"));
    const bodyAfter = Number(detail["retry_after_seconds"]);
    const retryAfterSeconds =
      Number.isFinite(headerAfter) && headerAfter > 0
        ? headerAfter
        : Number.isFinite(bodyAfter) && bodyAfter > 0
          ? bodyAfter
          : 900;
    const lockedUntilUtc =
      typeof detail["locked_until_utc"] === "string"
        ? detail["locked_until_utc"]
        : undefined;
    return new AuthError("account-locked", FALLBACK_MESSAGES["account-locked"], {
      retryAfterSeconds,
      lockedUntilUtc,
      detail: payload,
    });
  }

  const kind = statusKinds[res.status] ?? "server";
  return new AuthError(kind, detailText(payload) ?? FALLBACK_MESSAGES[kind], {
    detail: payload,
  });
}

/** Parse an AdminLoginResponse-shaped body into token + user. */
function sessionFrom(data: JsonRecord): { token: string; user: SessionUser } {
  const token = data["token"];
  const email = data["email"];
  const role = data["role"];
  if (
    typeof token !== "string" ||
    token.length === 0 ||
    typeof email !== "string" ||
    typeof role !== "string"
  ) {
    throw new AuthError("server", FALLBACK_MESSAGES.server);
  }
  return { token, user: { email, role, mfa_enabled: data["mfa_enabled"] === true } };
}

export async function login(
  email: string,
  password: string,
): Promise<LoginOutcome> {
  // extra="forbid" server-side — never add fields to this body.
  const res = await authFetch("/api/v1/auth/login", {
    method: "POST",
    body: { email, password },
  });
  if (!res.ok) {
    throw await authErrorFrom(res, { 401: "invalid-credentials", 422: "bad-request" });
  }
  const data = await readJson(res);
  if (data === null) throw new AuthError("server", FALLBACK_MESSAGES.server);

  if (data["mfa_required"] === true) {
    const challengeToken = data["challenge_token"];
    if (typeof challengeToken === "string" && challengeToken.length > 0) {
      return { status: "mfa-required", challengeToken };
    }
    throw new AuthError(
      "server",
      "The server asked for MFA without issuing a challenge token",
    );
  }
  return { status: "session", ...sessionFrom(data) };
}

export async function completeMfaChallenge(
  challengeToken: string,
  code: string,
): Promise<{ token: string; user: SessionUser }> {
  const res = await authFetch("/api/v1/auth/mfa/challenge", {
    method: "POST",
    body: { challenge_token: challengeToken, code },
  });
  if (!res.ok) {
    const error = await authErrorFrom(res, { 401: "invalid-mfa-code", 422: "bad-request" });
    // The contract's fixed 401 details distinguish a mistyped code from a
    // dead challenge: "Invalid challenge token" / "MFA not enrolled" mean
    // the user must start again at the password step.
    if (error.kind === "invalid-mfa-code" && error.message !== "Invalid MFA code") {
      throw new AuthError("mfa-challenge-invalid", error.message, {
        detail: error.detail,
      });
    }
    throw error;
  }
  const data = await readJson(res);
  if (data === null) throw new AuthError("server", FALLBACK_MESSAGES.server);
  return sessionFrom(data);
}

export async function fetchMe(token: string): Promise<SessionUser> {
  const res = await authFetch("/api/v1/auth/me", { token });
  if (!res.ok) {
    throw await authErrorFrom(res, { 401: "invalid-session", 403: "forbidden" });
  }
  const data = await readJson(res);
  const email = data?.["email"];
  const role = data?.["role"];
  if (typeof email !== "string" || typeof role !== "string") {
    throw new AuthError("server", "Unexpected response from /auth/me");
  }
  return { email, role, mfa_enabled: data?.["mfa_enabled"] === true };
}

export async function requestMfaEnrollment(
  token: string,
): Promise<{ secret: string; otpauthUri: string }> {
  const res = await authFetch("/api/v1/auth/mfa/enroll", { method: "POST", token });
  if (!res.ok) {
    throw await authErrorFrom(res, {
      401: "invalid-session",
      403: "forbidden",
      409: "mfa-already-enabled",
    });
  }
  const data = await readJson(res);
  const secret = data?.["secret"];
  const otpauthUri = data?.["otpauth_uri"];
  if (typeof secret !== "string" || typeof otpauthUri !== "string") {
    throw new AuthError("server", "Unexpected response from /auth/mfa/enroll");
  }
  return { secret, otpauthUri };
}

export async function confirmMfaEnrollment(
  token: string,
  code: string,
): Promise<{ mfaEnabled: boolean }> {
  const res = await authFetch("/api/v1/auth/mfa/verify", {
    method: "POST",
    token,
    body: { code },
  });
  if (!res.ok) {
    throw await authErrorFrom(res, {
      400: "no-mfa-enrollment",
      401: "invalid-mfa-code",
      403: "forbidden",
      422: "bad-request",
    });
  }
  const data = await readJson(res);
  return { mfaEnabled: data?.["mfa_enabled"] === true };
}

/** POST /auth/logout — stateless JWT, nothing server-side to destroy.
 * Best-effort by design: never rejects, safe to fire-and-forget. */
export async function logout(): Promise<void> {
  try {
    await authFetch("/api/v1/auth/logout", { method: "POST", keepalive: true });
  } catch {
    // best-effort: the token is already discarded client-side
  }
}
