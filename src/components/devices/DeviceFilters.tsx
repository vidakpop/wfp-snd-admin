"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, FilterBar, FilterSelect } from "@/components/ui";

const TYPE_OPTIONS = [
  { label: "All device types", value: "" },
  { label: "Facilitator", value: "facilitator" },
  { label: "Household", value: "household" },
] as const;

const BAND_OPTIONS = [
  { label: "All sync statuses", value: "" },
  { label: "Active", value: "active" },
  { label: "Expected", value: "expected" },
  { label: "Stale", value: "stale" },
  { label: "Never synced", value: "never" },
] as const;

/**
 * Inventory filters, kept in the URL (shareable, back-button friendly)
 * so the table itself stays server-rendered.
 */
export function DeviceFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const urlQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);

  // Re-sync the input when the URL changes (reset link, shared links) —
  // state adjusted during render, per the React docs, no effect needed.
  const [renderedUrlQuery, setRenderedUrlQuery] = useState(urlQuery);
  if (renderedUrlQuery !== urlQuery) {
    setRenderedUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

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

  const type = TYPE_OPTIONS.find((o) => o.value === (searchParams.get("type") ?? ""));
  const band = BAND_OPTIONS.find((o) => o.value === (searchParams.get("band") ?? ""));
  const hasFilters = Boolean(searchParams.get("q") || type?.value || band?.value);

  return (
    <div className={isPending ? "opacity-60 transition-opacity" : "transition-opacity"}>
      <FilterBar>
        <form
          role="search"
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            apply({ q: query.trim() });
          }}
        >
          <label htmlFor="device-search" className="text-xs font-medium text-muted">
            Search
          </label>
          <input
            id="device-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Device, asset tag or custodian code…"
            className="w-56 rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary"
          />
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>
        <FilterSelect
          label="Type"
          options={TYPE_OPTIONS.map((o) => o.label)}
          value={type?.label ?? TYPE_OPTIONS[0].label}
          onChange={(label) => {
            const option = TYPE_OPTIONS.find((o) => o.label === label);
            apply({ type: option?.value ?? "" });
          }}
        />
        <FilterSelect
          label="Sync status"
          options={BAND_OPTIONS.map((o) => o.label)}
          value={band?.label ?? BAND_OPTIONS[0].label}
          onChange={(label) => {
            const option = BAND_OPTIONS.find((o) => o.label === label);
            apply({ band: option?.value ?? "" });
          }}
        />
        {hasFilters ? (
          <Button
            variant="ghost"
            onClick={() => {
              setQuery("");
              startTransition(() => {
                router.replace(pathname, { scroll: false });
              });
            }}
          >
            Clear filters
          </Button>
        ) : null}
      </FilterBar>
    </div>
  );
}
