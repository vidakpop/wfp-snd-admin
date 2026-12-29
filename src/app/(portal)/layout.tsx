import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";

/**
 * All authenticated portal sections share the AppShell.
 * Rendered per-request (SSR): the portal is an authenticated, data-driven
 * internal tool — its pages read params/searchParams and will query the
 * FastAPI backend per user, so static prerendering is the wrong model.
 */
export const dynamic = "force-dynamic";

export default function PortalLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
