import { Suspense } from "react";
import type { ReactNode } from "react";
import { MobileNav, NavRail, NavRailFallback } from "@/components/shell/NavRail";
import { ALERTS } from "@/lib/demo/alerts";
import { CAMPAIGNS, campaignExceptions } from "@/lib/demo/ivr";

/**
 * App shell (server component): sticky left rail + content column. It only
 * renders once the portal layout's auth gate (src/lib/auth/portal-auth-gate.tsx)
 * has validated the stored JWT against GET /auth/me. The rail carries the
 * brand block with the Live/Demo data indicator, the real-identity staff
 * chip (email + role, sign-out, MFA self-enrollment) and pathname-aware
 * nav; the pathname-aware parts are a Suspense-wrapped client island so
 * per-request rendering never blocks. Mobile gets a top bar that opens the
 * same rail in a Sheet (see NavRail).
 */
export function AppShell({ children }: { children: ReactNode }) {
  /* Badges derive from the demo selectors (server-side: zero client bundle
   * cost). In a live session NavRail suppresses them (they would be demo
   * counts next to live pages) until they are wired from live endpoints. */
  const openAlerts = ALERTS.filter((a) => a.status === "open").length;
  const ivrAttention = CAMPAIGNS.filter(
    (c) => c.status === "approved" && campaignExceptions(c.id).length > 0,
  ).length;
  const badges = { "/ivr": ivrAttention, "/alerts": openAlerts };

  return (
    <div className="flex min-h-dvh">
      <Suspense fallback={<NavRailFallback />}>
        <NavRail badges={badges} />
      </Suspense>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileNav badges={badges} />
        <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-8 xl:px-8 xl:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
