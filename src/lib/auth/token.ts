/**
 * Auth token storage — single owner contract.
 * Consumers: sign-in flow (writes), api fetcher (reads), AppShell (reads/clears).
 * Never store passwords or MFA secrets here — only the short-lived JWT.
 */

const TOKEN_KEY = 'wfp_snd_admin_token';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // storage unavailable (private mode) — session will be memory-only
  }
}

export function clearToken(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

/** True when a NEXT_PUBLIC_API_BASE_URL is configured for live backend calls. */
export const hasApiBase = (): boolean =>
  Boolean(process.env.NEXT_PUBLIC_API_BASE_URL && process.env.NEXT_PUBLIC_API_BASE_URL.length > 0);
