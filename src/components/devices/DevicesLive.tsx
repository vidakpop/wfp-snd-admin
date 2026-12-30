"use client";

/**
 * Devices & sync — LIVE inventory (GET /admin/devices; the endpoint takes
 * no query parameters and always returns the full fleet).
 *
 * Field mapping: see LiveDevicesTable. Filters run client-side over the
 * live fleet; bands come from the server's sync_band (never-connected is
 * last_sync_at_utc = null). Stats are computed from the same response —
 * the demo page's 30-tablet copy is replaced by the real fleet numbers.
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Button,
  Card,
  CardHeader,
  EmptyState,
  FilterBar,
  FilterSelect,
  StatCard,
} from "@/components/ui";
import {
  LiveDevicesTable,
  liveBandCount,
  sortDevicesBySeverity,
} from "@/components/devices/LiveDevicesTable";
import { InventoryTable } from "@/components/devices/InventoryTable";
import { deviceBand, fleetStats, listDevices } from "@/lib/demo/devices";
import { getDevices, type DeviceOut } from "@/lib/api";
import { LiveSection } from "@/components/data/live-section";
import { useLiveResource } from "@/components/data/use-live-resource";
import { ExportButton } from "@/components/data/export-button";

const TYPE_OPTIONS = ["All device types", "Facilitator", "Household"] as const;
const TYPE_VALUE: Record<string, "FACILITATOR" | "HOUSEHOLD" | ""> = {
  "All device types": "",
  Facilitator: "FACILITATOR",
  Household: "HOUSEHOLD",
};

const BAND_OPTIONS = [
  "All sync statuses",
  "Active",
  "Expected",
  "Stale",
  "Never synced",
] as const;
const BAND_VALUE: Record<string, "active" | "expected" | "stale" | "never" | ""> = {
  "All sync statuses": "",
  Active: "active",
  Expected: "expected",
  Stale: "stale",
  "Never synced": "never",
};

export function DevicesLive() {
  const resource = useLiveResource<DeviceOut[]>(() => getDevices());

  return (
    <LiveSection
      resource={resource}
      label="device inventory"
      listHref="/devices"
      renderLive={(devices) => <DevicesLiveContent devices={devices} />}
      renderDemo={() => <DevicesDemoFallback />}
    />
  );
}

/**
 * Fetch-failure fallback: the deterministic demo fleet (registry-derived,
 * unfiltered) so a dead API never leaves a blank hole. Chip stays "Demo
 * data" and the error panel above explains why.
 */
function DevicesDemoFallback() {
  const stats = fleetStats();
  const sorted = [...listDevices()].sort((a, b) => {
    const bandA = deviceBand(a);
    const bandB = deviceBand(b);
    if (SEVERITY[bandA] !== SEVERITY[bandB]) return SEVERITY[bandA] - SEVERITY[bandB];
    return a.device_id.localeCompare(b.device_id);
  });

  return (
    <>
      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Assigned tablets"
          value={String(stats.total)}
          denominator={String(stats.total)}
          hint="20 facilitator · 10 household rotation"
        />
        <StatCard
          label="Synced ≤ 7 d"
          value={String(stats.active)}
          denominator={String(stats.total)}
          tone="teal"
          hint="Synced within the last 7 days"
        />
        <StatCard
          label="Expected 8–28 d"
          value={String(stats.expected)}
          denominator={String(stats.total)}
          tone="amber"
          hint="Follow up with the custodian"
        />
        <StatCard
          label="Stale > 28 d"
          value={String(stats.stale + stats.never)}
          denominator={String(stats.total)}
          tone="rose"
          hint={`Includes ${stats.never} never connected — their data is incomplete`}
        />
      </div>

      <Card>
        <CardHeader
          title="Inventory"
          description="Demo registry fleet — 20 facilitator and 10 household rotation tablets as planned. Bands: Active ≤ 7 d · Expected 8–28 d · Stale > 28 d."
        />
        <InventoryTable devices={sorted} />
      </Card>
    </>
  );
}

/** Demo-band severity order (stale and never-connected first). */
const SEVERITY: Record<string, number> = {
  stale: 0,
  never: 0,
  expected: 1,
  active: 2,
};

function DevicesLiveContent({ devices }: { devices: DeviceOut[] }) {
  const [query, setQuery] = useState("");
  const [typeLabel, setTypeLabel] = useState<string>(TYPE_OPTIONS[0]);
  const [bandLabel, setBandLabel] = useState<string>(BAND_OPTIONS[0]);

  const bands = liveBandCount(devices);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const typeValue = TYPE_VALUE[typeLabel] ?? "";
    const bandValue = BAND_VALUE[bandLabel] ?? "";
    return devices.filter((device) => {
      if (typeValue && device.device_profile !== typeValue) return false;
      if (bandValue) {
        const band =
          device.last_sync_at_utc === null ? "never" : device.sync_band;
        if (band !== bandValue) return false;
      }
      if (q) {
        const haystack =
          `${device.tablet_device_id} ${device.asset_tag ?? ""} ${device.custodian_code ?? ""} ${device.community_name ?? ""} ${device.group_cohort_id ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [devices, query, typeLabel, bandLabel]);

  const sorted = sortDevicesBySeverity(filtered);

  const clearFilters = () => {
    setQuery("");
    setTypeLabel(TYPE_OPTIONS[0]);
    setBandLabel(BAND_OPTIONS[0]);
  };

  return (
    <>
      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Fleet tablets"
          value={String(devices.length)}
          denominator={String(devices.length)}
          hint={`${devices.filter((d) => d.device_profile === "FACILITATOR").length} facilitator · ${devices.filter((d) => d.device_profile === "HOUSEHOLD").length} household`}
        />
        <StatCard
          label="Synced ≤ 7 d"
          value={String(bands.active)}
          denominator={String(devices.length)}
          tone="teal"
          hint="Synced within the last 7 days"
        />
        <StatCard
          label="Expected 8–28 d"
          value={String(bands.expected)}
          denominator={String(devices.length)}
          tone="amber"
          hint="Follow up with the custodian"
        />
        <StatCard
          label="Stale > 28 d"
          value={String(bands.stale + bands.never)}
          denominator={String(devices.length)}
          tone="rose"
          hint={`Includes ${bands.never} never connected — their data is incomplete`}
        />
      </div>

      <p className="mb-6 max-w-3xl text-xs text-muted">
        Last sync is the tablet’s last successful sync; last seen,
        offline queue counts, battery and storage are its most recent
        reports. Status thresholds follow the community sync schedules.
      </p>

      <FilterBar>
        <label className="flex items-center gap-2 text-xs font-medium text-muted">
          Search
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Device, asset tag, custodian…"
            aria-label="Search the live device fleet"
            className="w-56 rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary"
          />
        </label>
        <FilterSelect
          label="Type"
          options={[...TYPE_OPTIONS]}
          value={typeLabel}
          onChange={setTypeLabel}
        />
        <FilterSelect
          label="Sync status"
          options={[...BAND_OPTIONS]}
          value={bandLabel}
          onChange={setBandLabel}
        />
        {(query || typeLabel !== TYPE_OPTIONS[0] || bandLabel !== BAND_OPTIONS[0]) && (
          <Button variant="ghost" onClick={clearFilters}>
            Clear filters
          </Button>
        )}
        <ExportButton
          entity="devices"
          label="Export xlsx"
          fallbackName="devices-export.xlsx"
        />
      </FilterBar>

      <Card>
        <CardHeader
          title="Inventory"
          description="Live fleet. Bands: Active ≤ 7 d · Expected 8–28 d · Stale > 28 d · Never synced = no successful sync recorded."
          actions={
            <span className="text-xs text-muted">
              {sorted.length} shown · {devices.length} total
            </span>
          }
        />
        {sorted.length > 0 ? (
          <LiveDevicesTable devices={sorted} />
        ) : (
          <EmptyState
            title="No devices match these filters"
            description={`Adjust the search, or clear the filters to see the full fleet of ${devices.length} tablets.`}
            action={
              <Link
                href="/devices"
                className="text-sm font-medium text-teal hover:underline"
              >
                Clear filters
              </Link>
            }
          />
        )}
        <p className="border-t border-border/70 px-5 py-3 text-xs text-muted-foreground">
          Timestamps shown in UTC · recent activity may arrive late
        </p>
      </Card>
    </>
  );
}
