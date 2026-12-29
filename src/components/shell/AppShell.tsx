import { Suspense } from "react";
import type { ReactNode } from "react";
import { NavRail, NavRailFallback } from "@/components/shell/NavRail";
import { ALERTS } from "@/lib/demo/alerts";
import { CAMPAIGNS, campaignExceptions } from "@/lib/demo/ivr";

/**
 * App shell (server component): left rail + top bar with WFP SND brand,
 * demo-data badge and signed-in staff chip. The pathname-aware rail is a
 * Suspense-wrapped client island so static prerendering never blocks.
 */
export function AppShell({ children }: { children: ReactNode }) {
  /* Badges derive from the same demo selectors the pages render — never a
   * hard-coded number. (Server-side: zero client bundle cost.) */
  const openAlerts = ALERTS.filter((a) => a.status === "open").length;
  const ivrAttention = CAMPAIGNS.filter(
    (c) => c.status === "approved" && campaignExceptions(c.id).length > 0,
  ).length;
  return (
    <div className="flex min-h-screen">
      <Suspense fallback={<NavRailFallback />}>
        <NavRail badges={{ "/ivr": ivrAttention, "/alerts": openAlerts }} />
      </Suspense>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-border bg-white/95 px-6 backdrop-blur">
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-amber-soft px-2.5 py-0.5 text-xs font-medium text-amber">
              Demo data
            </span>
            <span className="hidden text-xs text-muted sm:inline">
              28 Dec 2026 · EAT
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-mint text-xs font-semibold text-teal">
              DA
            </span>
            <div className="hidden leading-tight sm:block">
              <p className="text-sm font-medium text-teal-dark">Davis Ngetich</p>
              <p className="text-[11px] text-muted">Super admin</p>
            </div>
          </div>
        </header>
        <main className="flex-1 px-6 py-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
