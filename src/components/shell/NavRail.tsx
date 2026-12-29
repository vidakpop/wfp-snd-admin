"use client";

/**
 * Navigation rail (client island): active-route highlighting via
 * usePathname + mobile drawer state. Suspense-wrapped by AppShell so route
 * prerendering never blocks on URL data (Next 16).
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

type NavItem = { href: string; label: string };
type NavGroup = { group: string; items: NavItem[] };

const NAV: NavGroup[] = [
  {
    group: "Delivery & learning",
    items: [
      { href: "/dashboard", label: "Dashboard" },
      { href: "/communities", label: "Communities & groups" },
      { href: "/participants", label: "Participants" },
      { href: "/facilitators", label: "Facilitators" },
    ],
  },
  {
    group: "Content & languages",
    items: [
      { href: "/content", label: "Course content" },
      { href: "/languages", label: "Languages" },
      { href: "/support", label: "Support contacts" },
    ],
  },
  {
    group: "Operations",
    items: [
      { href: "/devices", label: "Devices & sync" },
      { href: "/ivr", label: "IVR tracking" },
      { href: "/alerts", label: "Alerts" },
    ],
  },
  {
    group: "Insight & governance",
    items: [
      { href: "/analytics", label: "Learning analytics" },
      { href: "/reports", label: "Reports & exports" },
      { href: "/administration", label: "Administration" },
    ],
  },
];

export function NavRail({ badges }: { badges: Record<string, number> }) {
  const pathname = usePathname();
  const [railOpen, setRailOpen] = useState(false);
  const active = (href: string) => pathname.startsWith(href);

  return (
    <>
      {/* Mobile drawer toggle */}
      <button
        type="button"
        aria-label="Toggle navigation"
        className="rounded-lg border border-border px-2.5 py-1.5 text-teal lg:hidden"
        onClick={() => setRailOpen((v) => !v)}
      >
        ☰
      </button>
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 shrink-0 border-r border-border bg-white transition-transform lg:static lg:translate-x-0 ${
          railOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center gap-3 border-b border-border px-5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-teal text-sm font-bold text-white">
            WS
          </span>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-teal-dark">WFP SND</p>
            <p className="text-[11px] text-muted">Internal admin</p>
          </div>
        </div>
        <nav className="h-[calc(100vh-4rem)] overflow-y-auto px-3 py-4">
          {NAV.map((g) => (
            <div key={g.group} className="mb-5">
              <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
                {g.group}
              </p>
              <ul className="space-y-0.5">
                {g.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setRailOpen(false)}
                      className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors ${
                        active(item.href)
                          ? "bg-mint font-semibold text-teal"
                          : "text-teal-dark hover:bg-mint-soft"
                      }`}
                    >
                      <span>{item.label}</span>
                      {badges[item.href] ? (
                        <span className="rounded-full bg-rose px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          {badges[item.href]}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}

/** Static skeleton shown while the client rail streams in. */
export function NavRailFallback() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 w-64 shrink-0 border-r border-border bg-white lg:static">
      <div className="flex h-16 items-center gap-3 border-b border-border px-5">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-teal text-sm font-bold text-white">
          WS
        </span>
        <div className="leading-tight">
          <p className="text-sm font-semibold text-teal-dark">WFP SND</p>
          <p className="text-[11px] text-muted">Internal admin</p>
        </div>
      </div>
      <div className="h-[calc(100vh-4rem)]" aria-hidden />
    </aside>
  );
}
