import Link from "next/link";

type DevicesTab = "inventory" | "custody";

const TABS: { id: DevicesTab; label: string; href: string }[] = [
  { id: "inventory", label: "Inventory", href: "/devices" },
  { id: "custody", label: "Custody & rotation", href: "/devices/custody" },
];

/** Section switcher inside Devices & sync. */
export function DevicesTabs({ active }: { active: DevicesTab }) {
  return (
    <nav aria-label="Devices & sync sections" className="mb-6 flex gap-1 border-b border-border">
      {TABS.map((tab) => {
        const isActive = tab.id === active;
        return (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? "border-teal text-teal"
                : "border-transparent text-muted hover:text-teal"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
