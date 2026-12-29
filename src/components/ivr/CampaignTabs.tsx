"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { segment: "", label: "Overview" },
  { segment: "eligibility", label: "Eligibility" },
  { segment: "attempts", label: "Attempt history" },
  { segment: "exceptions", label: "Exceptions" },
];

/** Campaign sub-section tabs (design: Overview · Eligibility · Attempt history · Exceptions). */
export function CampaignTabs({ campaignId }: { campaignId: string }) {
  const pathname = usePathname();
  const base = `/ivr/campaigns/${campaignId}`;
  return (
    <nav
      aria-label="Campaign sections"
      className="flex flex-wrap items-center gap-1.5"
    >
      {TABS.map((t) => {
        const href = t.segment ? `${base}/${t.segment}` : base;
        const active =
          t.segment === ""
            ? pathname === base
            : pathname.startsWith(`${base}/${t.segment}`);
        return (
          <Link
            key={t.label}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              active
                ? "bg-mint text-teal"
                : "text-muted hover:bg-mint-soft hover:text-teal"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
