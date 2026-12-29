import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { PortalAuthGate } from "@/lib/auth/portal-auth-gate";

/**
 * All authenticated portal sections sit behind a client auth gate
 * (src/lib/auth/portal-auth-gate.tsx): no stored JWT → redirect to
 * /sign-in; a stored JWT is validated against GET /auth/me on mount
 * behind a branded full-screen check; any 401 clears the token and
 * redirects. Once authenticated, the shared AppShell (with the session
 * context) renders the section.
 *
 * Rendered per-request (SSR): the portal is an authenticated, data-driven
 * internal tool — its pages read params/searchParams and will query the
 * FastAPI backend per user, so static prerendering is the wrong model.
 * The gate itself is necessarily client-side: the JWT lives in
 * localStorage (token.ts), which a server render can never see.
 */
export const dynamic = "force-dynamic";

export default function PortalLayout({ children }: { children: ReactNode }) {
  return (
    <PortalAuthGate>
      <AppShell>{children}</AppShell>
    </PortalAuthGate>
  );
}
