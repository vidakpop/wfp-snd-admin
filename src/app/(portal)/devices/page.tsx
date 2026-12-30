import { Suspense } from "react";
import Link from "next/link";
import {
  Button,
  Card,
  CardHeader,
  EmptyState,
  FreshnessNote,
  PageHeader,
  StatCard,
} from "@/components/ui";
import { DEMO_MODE } from "@/lib/api";
import { ExportXlsxButton } from "@/components/data/export-xlsx-button";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { DeviceFilters } from "@/components/devices/DeviceFilters";
import { DevicesTabs } from "@/components/devices/DevicesTabs";
import { DevicesLive } from "@/components/devices/DevicesLive";
import { InventoryTable } from "@/components/devices/InventoryTable";
import {
  DEMO_AS_OF,
  daysAgo,
  deviceBand,
  eatDateTimeLabel,
  fleetStats,
  listDevices,
  type DeviceSyncBand,
} from "@/lib/demo/devices";

type SearchParams = Record<string, string | string[] | undefined>;

/** Stale and never-connected first — the screen exists to surface them. */
const SEVERITY: Record<DeviceSyncBand, number> = {
  stale: 0,
  never: 0,
  expected: 1,
  active: 2,
};

export default async function DevicesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const registerTitle =
    DEMO_MODE
      ? "Device registration writes to the device service — not available in demo mode"
      : "Device registration writes to the device service — not yet wired in the portal";

  return (
    <>
      <PageHeader
        title="Devices and sync health"
        subtitle="Fleet inventory, sync status and installed content versions."
        actions={
          <>
            <span title={registerTitle}>
              <Button variant="secondary" disabled>
                Register device
              </Button>
            </span>
            {!DEMO_MODE ? (
              <ExportXlsxButton
                entity="devices"
                fileName="devices-export.xlsx"
              />
            ) : null}
          </>
        }
      />
      <DevicesTabs active="inventory" />

      {DEMO_MODE ? (
        <Suspense fallback={null}>
          <DevicesDemoContent searchParams={searchParams} />
        </Suspense>
      ) : (
        <DevicesLive />
      )}
    </>
  );
}

/** Demo registry content — served when no API base is configured. */
async function DevicesDemoContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const query = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const typeFilter =
    sp.type === "facilitator" || sp.type === "household" ? sp.type : null;
  const bandFilter: DeviceSyncBand | null =
    sp.band === "active" ||
    sp.band === "expected" ||
    sp.band === "stale" ||
    sp.band === "never"
      ? sp.band
      : null;

  const filtered = listDevices().filter((device) => {
    if (typeFilter && device.type !== typeFilter) return false;
    if (bandFilter && deviceBand(device) !== bandFilter) return false;
    if (query) {
      const haystack =
        `${device.device_id} ${device.asset_tag} ${device.custodian_code}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    const bandA = deviceBand(a);
    const bandB = deviceBand(b);
    if (SEVERITY[bandA] !== SEVERITY[bandB]) return SEVERITY[bandA] - SEVERITY[bandB];
    const daysA = a.last_successful_sync
      ? daysAgo(a.last_successful_sync)
      : Number.POSITIVE_INFINITY;
    const daysB = b.last_successful_sync
      ? daysAgo(b.last_successful_sync)
      : Number.POSITIVE_INFINITY;
    if (daysA !== daysB) return daysB - daysA;
    return a.device_id.localeCompare(b.device_id);
  });

  const stats = fleetStats();

  return (
    <>
      <div className="mb-3 flex justify-end">
        <DataSourceChip source="demo" />
      </div>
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
          hint="Last successful sync within the approved cadence"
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

      <p className="mb-6 max-w-3xl text-xs text-muted">
        Last sync shown is the last successful sync; last attempt and reported
        diagnostics are on the device page. Offline queue counts, battery and
        storage are the device’s last reported values — never live. Status
        thresholds depend on approved community sync schedules.
      </p>

      <Suspense fallback={null}>
        <DeviceFilters />
      </Suspense>

      <Card>
        <CardHeader
          title="Inventory"
          description="20 facilitator and 10 household rotation tablets as planned. Bands: Active ≤ 7 d · Expected 8–28 d · Stale > 28 d."
        />
        {sorted.length > 0 ? (
          <InventoryTable devices={sorted} />
        ) : (
          <EmptyState
            title="No devices match these filters"
            description="Adjust the search, or clear the filters to see the full fleet of 30 tablets."
            action={
              <Link href="/devices" className="text-sm font-medium text-teal hover:underline">
                Clear filters
              </Link>
            }
          />
        )}
      </Card>

      <div className="mt-4">
        <FreshnessNote asOf={eatDateTimeLabel(DEMO_AS_OF)} />
      </div>
    </>
  );
}
