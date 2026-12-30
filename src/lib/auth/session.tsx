"use client";

/**
 * Session context — the portal's single source of "who is signed in".
 * Populated by the auth gate from GET /auth/me; consumed by the shell
 * (staff chip, Live/Demo indicator, MFA enrollment entry, sign-out).
 *
 * The stored JWT never crosses this boundary as a value: components ask
 * the context for the verified identity, and token.ts stays the only owner
 * of the raw token.
 */

import { createContext, useContext, type ReactNode } from "react";
import { clearToken, getToken, hasApiBase } from "./token";
import { logout } from "./client";
import type { SessionUser } from "./client";

export interface Session {
  user: SessionUser;
  /** Re-validate against GET /auth/me without tearing down the shell
   * (used after MFA enrollment flips mfa_enabled server-side). */
  refresh: () => void;
}

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({
  user,
  refresh,
  children,
}: {
  user: SessionUser;
  refresh: () => void;
  children: ReactNode;
}) {
  return (
    <SessionContext.Provider value={{ user, refresh }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) {
    throw new Error("useSession requires <SessionProvider>");
  }
  return session;
}

/** Per-action write gating. The backend is the enforcement boundary (a
 * read-only token gets 403 on every write); the portal hides the write
 * surfaces it would refuse, so an M&E reviewer never sees a delete button
 * that can only fail. Demo deployments stay fully reviewable. */
export function useCanWrite(): boolean {
  const session = useContext(SessionContext);
  if (!session) return false;
  if (!isLiveSession()) return true;
  return session.user.role === "ADMIN";
}

/** Sign out: drop the JWT FIRST (the UI must never keep working on a
 * discarded session), then a best-effort server logout that never blocks
 * the redirect. */
export function signOut(): void {
  const hadToken = getToken() !== null;
  clearToken();
  if (hadToken) void logout();
}

/** Live = wired to a real API base AND holding a JWT (task contract).
 * Everything else is the deterministic demo fixtures. */
export function isLiveSession(): boolean {
  return hasApiBase() && getToken() !== null;
}

/** Role → plain-language chip label (backend roles: ADMIN, ME_READONLY;
 * the demo gate mints role "DEMO" for review deployments). */
export function roleLabel(role: string): string {
  if (role === "ADMIN") return "Admin";
  if (role === "ME_READONLY") return "M&E read-only";
  if (role === "DEMO") return "Demo reviewer";
  const normalised = role.toLowerCase().replace(/_/g, " ");
  return normalised.charAt(0).toUpperCase() + normalised.slice(1);
}

/** Avatar initials from the email local part ("davis.ng@…" → "DN"). */
export function initialsFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  const parts = local.split(/[._\-+]+/).filter(Boolean);
  if (parts.length >= 2 && parts[0] && parts[1]) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return local.slice(0, 2).toUpperCase() || "·";
}
