import Link from "next/link";

export type AnalyticsTab = "overview" | "questions" | "participants" | "group-sessions";

const TABS: Array<{ key: AnalyticsTab; href: string; label: string }> = [
  { key: "overview", href: "/analytics", label: "Overview" },
  { key: "questions", href: "/analytics/questions", label: "Questions" },
  { key: "participants", href: "/analytics/participants", label: "Participant activity" },
  { key: "group-sessions", href: "/analytics/group-sessions", label: "Group sessions" },
];

/** Section tabs for the analytics area (server-rendered links, no client JS). */
export function AnalyticsTabs({ active }: { active: AnalyticsTab }) {
  return (
    <nav aria-label="Analytics sections" className="mb-6 flex flex-wrap gap-2">
      {TABS.map((t) => {
        const isActive = t.key === active;
        return (
          <Link
            key={t.key}
            href={t.href}
            aria-current={isActive ? "page" : undefined}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
              isActive
                ? "border-teal bg-teal text-white"
                : "border-border bg-white text-teal-dark hover:border-teal hover:bg-mint-soft"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
