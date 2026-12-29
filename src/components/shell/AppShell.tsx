"use client";

/**
 * App shell — left rail navigation + top bar with WFP SND brand, demo-data
 * badge and signed-in staff chip. Every portal section registers here;
 * feature agents must NOT edit this file (add nothing by hand — routes are
 * pre-wired below).
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { ReactNode } from "react";

type NavItem = { href: string; label: string; badge?: number };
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
      { href: "/ivr", label: "IVR tracking", badge: 3 },
      { href: "/alerts", label: "Alerts", badge: 5 },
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

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [railOpen, setRailOpen] = useState(false);
  const active = (href: string) => pathname.startsWith(href);

  return (
    <div className="flex min-h-screen">
      {/* Left rail */}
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
                      {item.badge ? (
                        <span className="rounded-full bg-rose px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          {item.badge}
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

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-border bg-white/95 px-6 backdrop-blur">
          <button
            type="button"
            aria-label="Toggle navigation"
            className="rounded-lg border border-border px-2.5 py-1.5 text-teal lg:hidden"
            onClick={() => setRailOpen((v) => !v)}
          >
            ☰
          </button>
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
              <p className="text-sm font-medium text-teal-dark">
                Davis Ngetich
              </p>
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
