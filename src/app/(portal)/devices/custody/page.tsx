import { Suspense } from "react";
import Link from "next/link";
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  FreshnessNote,
  PageHeader,
  StatCard,
} from "@/components/ui";
import { DEMO_MODE } from "@/lib/api";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { CustodyLive } from "@/components/devices/CustodyLive";
import { CustodyFilters } from "@/components/devices/CustodyFilters";
import { DevicesTabs } from "@/components/devices/DevicesTabs";
import { RotationLogTable } from "@/components/devices/RotationLogTable";
import { SyncBandBadge } from "@/components/devices/SyncBandBadge";
import { TransferForm } from "@/components/devices/TransferForm";
import {
  DEMO_AS_OF,
  daysAgo,
  deviceBand,
  eatDateLabel,
  eatDateTimeLabel,
  getCustodySummary,
  getRotationRecords,
  listHouseholdDevices,
  rotationStats,
  type RotationStatus,
} from "@/lib/demo/devices";

type SearchParams = Record<string, string | string[] | undefined>;

const VIA_LABEL: Record<"tablet" | "facilitator-register" | "portal", string> = {
  tablet: "Tablet",
  "facilitator-register": "Facilitator register",
  portal: "Portal",
};

export default async function CustodyPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <>
      <PageHeader
        title="Household tablet custody and rotation"
        subtitle="Transfers, charging and return exceptions for shared PBW household tablets. Custody shown is last reported — no live location tracking."
        actions={
          DEMO_MODE ? (
            <a
              href="#record-transfer"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-deep"
            >
              Record transfer
            </a>
          ) : undefined
        }
      />
      <DevicesTabs active="custody" />

      {DEMO_MODE ? (
        <Suspense fallback={null}>
          <CustodyDemoBody searchParams={searchParams} />
        </Suspense>
      ) : (
        <CustodyLive />
      )}
    </>
  );
}

/** Demo registry content — served when no API base is configured. */
async function CustodyDemoBody({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const deviceFilter = typeof sp.device === "string" ? sp.device : "";
  const statusFilter: RotationStatus | null =
    sp.status === "recorded" || sp.status === "planned" || sp.status === "exception"
      ? sp.status
      : null;

  const records = getRotationRecords().filter((record) => {
    if (deviceFilter && record.device_id !== deviceFilter) return false;
    if (statusFilter && record.status !== statusFilter) return false;
    return true;
  });

  const householdDevices = listHouseholdDevices();
  const summary = getCustodySummary();
  const stats = rotationStats();

  return (
    <>
      <div className="mb-3 flex justify-end">
        <DataSourceChip source="demo" />
      </div>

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

      <div className="mb-6">
        <FreshnessNote asOf={eatDateTimeLabel(DEMO_AS_OF)} />
      </div>

      <Card className="mb-6">
        <CardHeader
          title="Rotation log"
          description="Outgoing and incoming custodian codes, returned condition, charging confirmation and exception status. Exceptions flag overdue returns, damage or charging problems with a follow-up owner."
        />
        <Suspense fallback={null}>
          <CustodyFilters deviceOptions={householdDevices.map((d) => d.device_id)} />
        </Suspense>
        {records.length > 0 ? (
          <RotationLogTable records={records} />
        ) : (
          <EmptyState
            title="No transfers match these filters"
            description="Clear the filters to see the full custody register."
            action={
              <Link
                href="/devices/custody"
                className="text-sm font-medium text-teal hover:underline"
              >
                Clear filters
              </Link>
            }
          />
        )}
      </Card>

      <Card className="mb-6">
        <CardHeader
          title="Current custody by tablet"
          description="Last reported custody per tablet — transfers recorded on the tablet or in the facilitator register sync later. Never a live location."
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead className="table-head">
              <tr>
                <th scope="col" className="px-4 py-3">Device</th>
                <th scope="col" className="px-4 py-3">Current custodian</th>
                <th scope="col" className="px-4 py-3">Since</th>
                <th scope="col" className="px-4 py-3">Recorded via</th>
                <th scope="col" className="px-4 py-3">Last sync</th>
                <th scope="col" className="px-4 py-3">Next rotation due</th>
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
                    {row.open_exception ? (
                      <span className="ml-2">
                        <Badge tone="rose">Exception open</Badge>
                      </span>
                    ) : null}
                  </td>
                  <td className="table-cell">{row.current_code ?? "—"}</td>
                  <td className="table-cell tabular-nums">
                    {row.since ? eatDateLabel(row.since) : "—"}
                  </td>
                  <td className="table-cell text-xs text-muted">
                    {row.recorded_via ? VIA_LABEL[row.recorded_via] : "—"}
                  </td>
                  <td className="table-cell">
                    {row.device.last_successful_sync ? (
                      <span className="inline-flex items-center gap-2">
                        <SyncBandBadge band={deviceBand(row.device)} />
                        <span className="text-xs text-muted tabular-nums">
                          {daysAgo(row.device.last_successful_sync)} d ago
                        </span>
                      </span>
                    ) : (
                      <SyncBandBadge band={deviceBand(row.device)} />
                    )}
                  </td>
                  <td className="table-cell tabular-nums">
                    {row.next_planned ? eatDateLabel(row.next_planned.transferred_at) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div id="record-transfer" className="scroll-mt-24">
        <Card>
          <CardHeader
            title="Transfer record"
            description="Assign the tablet to the incoming coded participant; capture outgoing/incoming code, date, returned condition and the charging note. The tablet and the facilitator register reconcile on the next device sync."
          />
          <div className="px-5 py-5">
            <TransferForm
              devices={summary.map((row) => ({
                device_id: row.device.device_id,
                current_code: row.current_code,
              }))}
              defaultDevice={
                householdDevices.some((d) => d.device_id === deviceFilter)
                  ? deviceFilter
                  : undefined
              }
            />
          </div>
        </Card>
      </div>
    </>
  );
}
