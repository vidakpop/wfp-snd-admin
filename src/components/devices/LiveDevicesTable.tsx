/**
 * Live fleet inventory table (GET /admin/devices → DeviceOut).
 *
 * Field mapping demo ↔ live (demo Device → DeviceOut):
 *   device_id            → tablet_device_id
 *   asset_tag            → asset_tag (nullable → "—")
 *   type facilitator|household → device_profile FACILITATOR|HOUSEHOLD
 *   community (name)     → community_name (+ community_code)
 *   assignments[].group_id → group_cohort_id (live: one cohort per tablet)
 *   custodian_code       → custodian_code
 *   app_version          → apk_version
 *   content_installed    → active_package_version (live has no "assigned" release)
 *   roster_version       → roster_version
 *   last_successful_sync → last_sync_at_utc (+ days_since_sync from the server)
 *   last_reported_queue  → last_queue_rows
 *   battery_pct/storage_free_gb → same fields (nullable → "—")
 *   registered_at        → provisioned_at_utc
 *   —                    → revoked (live-only flag)
 * The demo table's "Update due" content badge compares installed vs
 * assigned; the live API exposes no assigned release, so the column shows
 * the installed version only.
 */
import Link from "next/link";
import { Badge, Card, CardHeader } from "@/components/ui";
import { SyncBandBadge } from "@/components/devices/SyncBandBadge";
import { formatUtcDate, orDash } from "@/components/data/format";
import type { DeviceOut } from "@/lib/api";

export function LiveDevicesTable({ devices }: { devices: DeviceOut[] }) {
  return (
    <div className="max-w-full overflow-x-auto">
      <table className="w-full min-w-[1240px] text-left">
        <caption className="sr-only">
          Tablet fleet from the live API — queue, battery and storage are the
          device&apos;s last reported values.
        </caption>
        <thead className="table-head">
          <tr>
            <th scope="col" className="px-4 py-3">Device</th>
            <th scope="col" className="px-4 py-3">Type</th>
            <th scope="col" className="px-4 py-3">Community</th>
            <th scope="col" className="px-4 py-3">Cohort</th>
            <th scope="col" className="px-4 py-3">Custodian</th>
            <th scope="col" className="px-4 py-3">App</th>
            <th scope="col" className="px-4 py-3">Package</th>
            <th scope="col" className="px-4 py-3">Roster</th>
            <th scope="col" className="px-4 py-3">Last sync</th>
            <th scope="col" className="px-4 py-3">
              Queue
              <span className="block text-[11px] font-normal normal-case tracking-normal text-muted">
                last reported
              </span>
            </th>
            <th scope="col" className="px-4 py-3">
              Battery · storage
              <span className="block text-[11px] font-normal normal-case tracking-normal text-muted">
                last reported
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          {devices.map((device) => (
            <tr key={device.tablet_device_id} className="table-row">
              <td className="table-cell">
                <Link
                  href={`/devices/${device.tablet_device_id}`}
                  className="font-medium text-teal hover:underline"
                >
                  {device.tablet_device_id}
                </Link>
                <p className="text-xs text-muted">
                  {orDash(device.asset_tag)}
                  {device.revoked ? (
                    <span className="ml-2 font-medium text-rose">Revoked</span>
                  ) : null}
                </p>
              </td>
              <td className="table-cell" title={device.device_profile === "HOUSEHOLD" ? "Household rotation tablet" : "Facilitator tablet"}>
                {device.device_profile === "HOUSEHOLD" ? "Household" : "Facilitator"}
              </td>
              <td className="table-cell">
                {device.community_name ? (
                  <>
                    <p>{device.community_name}</p>
                    <p className="text-xs text-muted">{device.community_code}</p>
                  </>
                ) : (
                  <span className="text-muted">—</span>
                )}
              </td>
              <td className="table-cell font-mono text-xs">
                {orDash(device.group_cohort_id)}
              </td>
              <td className="table-cell font-mono text-xs">
                {orDash(device.custodian_code)}
              </td>
              <td className="table-cell tabular-nums" title="APK version reported by the device">
                {orDash(device.apk_version)}
              </td>
              <td className="table-cell tabular-nums" title="Content package active on the device">
                {orDash(device.active_package_version)}
              </td>
              <td className="table-cell tabular-nums" title="Roster package version on the device">
                {orDash(device.roster_version)}
              </td>
              <td className="table-cell">
                <SyncBandBadge
                  band={device.last_sync_at_utc === null ? "never" : device.sync_band}
                />
                <p className="mt-1 text-xs text-muted">
                  {device.last_sync_at_utc === null
                    ? "Never connected"
                    : `${formatUtcDate(device.last_sync_at_utc)} · ${device.days_since_sync ?? "—"} d ago`}
                </p>
              </td>
              <td className="table-cell tabular-nums">
                {device.last_queue_rows === null ? "—" : device.last_queue_rows}
              </td>
              <td className="table-cell tabular-nums">
                {device.battery_pct === null && device.storage_free_gb === null ? (
                  "—"
                ) : (
                  <>
                    {device.battery_pct === null ? "—" : `${device.battery_pct}%`}
                    {" · "}
                    {device.storage_free_gb === null ? "—" : `${device.storage_free_gb} GB`}
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Live band label helper (demo bandLabel covers "never" too). */
export function liveBandCount(devices: DeviceOut[]): {
  active: number;
  expected: number;
  stale: number;
  never: number;
} {
  let active = 0;
  let expected = 0;
  let stale = 0;
  let never = 0;
  for (const device of devices) {
    if (device.last_sync_at_utc === null) never += 1;
    else if (device.sync_band === "active") active += 1;
    else if (device.sync_band === "expected") expected += 1;
    else stale += 1;
  }
  return { active, expected, stale, never };
}

/** Stale and never-connected first — the screen exists to surface them. */
export function sortDevicesBySeverity(devices: DeviceOut[]): DeviceOut[] {
  const severity = (device: DeviceOut): number =>
    device.last_sync_at_utc === null || device.sync_band === "stale"
      ? 0
      : device.sync_band === "expected"
        ? 1
        : 2;
  return [...devices].sort((a, b) => {
    const diff = severity(a) - severity(b);
    if (diff !== 0) return diff;
    const daysA = a.days_since_sync ?? Number.POSITIVE_INFINITY;
    const daysB = b.days_since_sync ?? Number.POSITIVE_INFINITY;
    if (daysA !== daysB) return daysB - daysA;
    return a.tablet_device_id.localeCompare(b.tablet_device_id);
  });
}

/** Honest placeholder card for panels the live API does not expose yet. */
export function RequiresEndpointCard({
  title,
  description,
  endpoint,
}: {
  title: string;
  description: string;
  endpoint: string;
}) {
  return (
    <Card>
      <CardHeader title={title} description={description} />
      <div className="px-5 py-4">
        <p className="flex items-center gap-2 text-sm text-muted">
          <Badge tone="gray">Not yet in the live API</Badge>
          Requires {endpoint}.
        </p>
        <p className="mt-2 text-xs text-muted">
          No rows are shown rather than demo or fabricated values — this
          panel appears with real data when the endpoint ships.
        </p>
      </div>
    </Card>
  );
}

