"use client";

/**
 * Household custody & rotation — LIVE view (GET /admin/devices, filtered to
 * the HOUSEHOLD profile).
 *
 * Field mapping demo ↔ live (demo custody summary → DeviceOut):
 *   device.device_id   → tablet_device_id
 *   current_code       → custodian_code (current custody as last reported)
 *   since/recorded_via → NOT in the live API — columns omitted
 *   device.last_successful_sync → last_sync_at_utc (+ days_since_sync)
 *   rotation records / transfer workflow → NOT in the live API — honest
 *   placeholders instead of demo rows.
 */
import Link from "next/link";
import { Badge, Card, CardHeader, StatCard } from "@/components/ui";
import {
  RequiresEndpointCard,
  liveBandCount,
} from "@/components/devices/LiveDevicesTable";
import { SyncBandBadge } from "@/components/devices/SyncBandBadge";
import { RotationLogTable } from "@/components/devices/RotationLogTable";
import {
  deviceBand,
  getCustodySummary,
  getRotationRecords,
  rotationStats,
} from "@/lib/demo/devices";
import { getDevices, type DeviceOut } from "@/lib/api";
import { LiveSection } from "@/components/data/live-section";
import { useLiveResource } from "@/components/data/use-live-resource";
import { ListSkeleton } from "@/components/data/skeleton";
import { formatUtcDate, orDash } from "@/components/data/format";

export function CustodyLive() {
  const resource = useLiveResource<DeviceOut[]>(() => getDevices());

  return (
    <LiveSection
      resource={resource}
      label="custody register"
      listHref="/devices/custody"
      skeleton={<ListSkeleton statCount={3} rows={6} cols={5} />}
      renderLive={(devices) => (
        <CustodyLiveContent household={devices.filter((d) => d.device_profile === "HOUSEHOLD")} />
      )}
      renderDemo={() => <CustodyDemoFallback />}
    />
  );
}

/**
 * Fetch-failure fallback: the demo rotation register (registry-derived)
 * beneath the error panel — chip stays "Demo data".
 */
function CustodyDemoFallback() {
  const summary = getCustodySummary();
  const stats = rotationStats();
  return (
    <>
      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Rotation tablets"
          value={String(stats.tablets)}
          denominator={String(stats.tablets)}
          hint="Household PBW tablets in the rotation pool"
        />
        <StatCard
          label="Transfers recorded"
          value={String(stats.completed)}
          denominator={String(stats.transfers)}
          tone="teal"
          hint={`${stats.planned} planned rotations upcoming`}
        />
        <StatCard
          label="Open exceptions"
          value={String(stats.exceptions)}
          denominator={String(stats.tablets)}
          tone="rose"
          hint="Damage, charging or overdue return — follow-up owner assigned"
        />
      </div>

      <Card className="mb-6">
        <CardHeader
          title="Rotation log"
          description="Demo registry fixtures — outgoing and incoming custodian codes, returned condition, charging confirmation and exception status."
        />
        <RotationLogTable records={getRotationRecords()} />
      </Card>

      <Card>
        <CardHeader
          title="Current custody by tablet"
          description="Last reported custody per tablet — demo registry fixtures."
        />
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead className="table-head">
              <tr>
                <th scope="col" className="px-4 py-3">Device</th>
                <th scope="col" className="px-4 py-3">Current custodian</th>
                <th scope="col" className="px-4 py-3">Last sync</th>
              </tr>
            </thead>
            <tbody>
              {summary.map((row) => (
                <tr key={row.device.device_id} className="table-row">
                  <td className="table-cell">
                    <Link
                      href={`/devices/${row.device.device_id}`}
                      className="font-medium text-teal hover:underline"
                    >
                      {row.device.device_id}
                    </Link>
                  </td>
                  <td className="table-cell">{row.current_code ?? "—"}</td>
                  <td className="table-cell">
                    <SyncBandBadge band={deviceBand(row.device)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

function CustodyLiveContent({ household }: { household: DeviceOut[] }) {
  const withCustodian = household.filter((d) => d.custodian_code !== null).length;
  const bands = liveBandCount(household);

  return (
    <>
      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Rotation tablets"
          value={String(household.length)}
          denominator={String(household.length)}
          hint="Household PBW tablets in the rotation pool"
        />
        <StatCard
          label="Custodian reported"
          value={String(withCustodian)}
          denominator={String(household.length)}
          tone="teal"
          hint="Tablets whose last report named a custodian code"
        />
        <StatCard
          label="Not syncing > 28 d"
          value={String(bands.stale + bands.never)}
          denominator={String(household.length)}
          tone="rose"
          hint={`Includes ${bands.never} never connected — custody may be outdated`}
        />
      </div>

      <p className="mb-6 text-xs text-muted-foreground">
        Live API · custody is the last reported custodian code — no live
        location tracking, and transfers sync only when the tablet connects.
      </p>

      <Card className="mb-6">
        <CardHeader
          title="Current custody by tablet"
          description="Last reported custody per tablet — transfers recorded on the tablet or in the facilitator register sync later. Never a live location."
        />
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[820px] text-left">
            <caption className="sr-only">
              Household tablets and their last reported custodian (live API)
            </caption>
            <thead className="table-head">
              <tr>
                <th scope="col" className="px-4 py-3">Device</th>
                <th scope="col" className="px-4 py-3">Current custodian</th>
                <th scope="col" className="px-4 py-3">Cohort</th>
                <th scope="col" className="px-4 py-3">Community</th>
                <th scope="col" className="px-4 py-3">Last sync</th>
              </tr>
            </thead>
            <tbody>
              {household.map((device) => (
                <tr key={device.tablet_device_id} className="table-row">
                  <td className="table-cell">
                    <Link
                      href={`/devices/${device.tablet_device_id}`}
                      className="font-medium text-teal hover:underline"
                    >
                      {device.tablet_device_id}
                    </Link>
                    {device.revoked ? (
                      <span className="ml-2">
                        <Badge tone="rose">Revoked</Badge>
                      </span>
                    ) : null}
                  </td>
                  <td className="table-cell font-mono text-xs">
                    {orDash(device.custodian_code)}
                  </td>
                  <td className="table-cell font-mono text-xs">
                    {orDash(device.group_cohort_id)}
                  </td>
                  <td className="table-cell">{orDash(device.community_name)}</td>
                  <td className="table-cell">
                    <span className="inline-flex items-center gap-2">
                      <SyncBandBadge
                        band={device.last_sync_at_utc === null ? "never" : device.sync_band}
                      />
                      <span className="text-xs text-muted tabular-nums">
                        {device.last_sync_at_utc === null
                          ? "never"
                          : `${formatUtcDate(device.last_sync_at_utc)} · ${device.days_since_sync ?? "—"} d ago`}
                      </span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {household.length === 0 ? (
          <p className="px-5 py-4 text-sm text-muted">
            No household-profile tablets are provisioned in the live API.
          </p>
        ) : null}
      </Card>

      <div className="mb-6">
        <RequiresEndpointCard
          title="Rotation log"
          description="Outgoing and incoming custodian codes, returned condition, charging confirmation and exception status."
          endpoint="the custody/rotation-history endpoints"
        />
      </div>

      <RequiresEndpointCard
        title="Record transfer"
        description="Audited transfer workflow with condition, charging confirmation and exception handling."
        endpoint="the custody write endpoints"
      />
    </>
  );
}
