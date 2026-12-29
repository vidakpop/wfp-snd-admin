"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { FilterBar, FilterSelect } from "@/components/ui";

const STATUS_OPTIONS = [
  { label: "All statuses", value: "" },
  { label: "Recorded", value: "recorded" },
  { label: "Planned", value: "planned" },
  { label: "Exception", value: "exception" },
] as const;

/** Rotation-log filters, kept in the URL like the inventory filters. */
export function CustodyFilters({ deviceOptions }: { deviceOptions: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const apply = (updates: Record<string, string>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const qs = next.toString();
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  };

  const device = searchParams.get("device") ?? "";
  const status = STATUS_OPTIONS.find((o) => o.value === (searchParams.get("status") ?? ""));
  const hasFilters = Boolean(device || status?.value);

  return (
    <div className={isPending ? "opacity-60 transition-opacity" : "transition-opacity"}>
      <FilterBar>
        <FilterSelect
          label="Tablet"
          options={["All household tablets", ...deviceOptions]}
          value={deviceOptions.includes(device) ? device : "All household tablets"}
          onChange={(label) => apply({ device: deviceOptions.includes(label) ? label : "" })}
        />
        <FilterSelect
          label="Status"
          options={STATUS_OPTIONS.map((o) => o.label)}
          value={status?.label ?? STATUS_OPTIONS[0].label}
          onChange={(label) => {
            const option = STATUS_OPTIONS.find((o) => o.label === label);
            apply({ status: option?.value ?? "" });
          }}
        />
        {hasFilters ? (
          <button
            type="button"
            onClick={() => startTransition(() => router.replace(pathname, { scroll: false }))}
            className="text-sm font-medium text-teal hover:underline"
          >
            Clear filters
          </button>
        ) : null}
      </FilterBar>
    </div>
  );
}
