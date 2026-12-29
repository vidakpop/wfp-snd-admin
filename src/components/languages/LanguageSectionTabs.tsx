/**
 * Section tabs for Languages & support: catalogue, coverage matrix and the
 * support directory (owned by the /support route). Walkthrough frame 17
 * shows "Languages | Support contacts"; coverage is added per ticket WFP-41.
 */
import Link from "next/link";

const TABS = [
  { href: "/languages", label: "Language catalogue", key: "catalogue" },
  { href: "/languages/coverage", label: "Coverage matrix", key: "coverage" },
  { href: "/support", label: "Support contacts", key: "support" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export function LanguageSectionTabs({ active }: { active: TabKey }) {
  return (
    <nav
      aria-label="Languages sections"
      className="mb-6 flex flex-wrap items-center gap-1 border-b border-border"
    >
      {TABS.map((t) =>
        t.key === active ? (
          <span
            key={t.key}
            aria-current="page"
            className="-mb-px border-b-2 border-teal px-3 py-2 text-sm font-semibold text-teal"
          >
            {t.label}
          </span>
        ) : (
          <Link
            key={t.key}
            href={t.href}
            className="-mb-px border-b-2 border-transparent px-3 py-2 text-sm text-muted transition-colors hover:border-teal/40 hover:text-teal"
          >
            {t.label}
          </Link>
        ),
      )}
    </nav>
  );
}
