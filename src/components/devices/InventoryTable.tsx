import Link from "next/link";
import { Badge } from "@/components/ui";
import { SyncBandBadge } from "@/components/devices/SyncBandBadge";
import {
  daysAgo,
  deviceBand,
  eatDateLabel,
  type Device,
} from "@/lib/demo/devices";

const TYPE_LABEL: Record<Device["type"], string> = {
  facilitator: "Facilitator",
  household: "Household",
};

/**
 * Dense fleet inventory (ticket WFP-40). Queue, battery and storage are the
 * device's last reported values — "—" means the device never reported them
 * (brief §08: the server cannot know an offline tablet's current queue).
 */
export function InventoryTable({ devices }: { devices: Device[] }) {
  return (
    <div className="max-w-full overflow-x-auto">
      <table className="w-full min-w-[1180px] text-left">
        <thead className="table-head">
          <tr>
            <th scope="col" className="px-4 py-3">Device</th>
            <th scope="col" className="px-4 py-3">Type</th>
            <th scope="col" className="px-4 py-3">Group</th>
            <th scope="col" className="px-4 py-3">Custodian</th>
            <th scope="col" className="px-4 py-3">App</th>
            <th scope="col" className="px-4 py-3">Content</th>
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
          {devices.map((device) => {
            const band = deviceBand(device);
            const behind =
              device.content_installed !== null &&
              device.content_installed !== device.content_assigned;
            return (
              <tr key={device.device_id} className="table-row">
                <td className="table-cell">
                  <Link
                    href={`/devices/${device.device_id}`}
                    className="font-medium text-teal hover:underline"
                  >
                    {device.device_id}
                  </Link>
                  <p className="text-xs text-muted">{device.asset_tag}</p>
                </td>
                <td className="table-cell" title={device.type === "household" ? "Household rotation tablet" : "Facilitator tablet"}>
                  {TYPE_LABEL[device.type]}
                </td>
                <td className="table-cell">
                  <span title={device.community}>
                    {device.assignments.map((a) => a.group_id).join(", ")}
                  </span>
                </td>
                <td className="table-cell">
                  {device.custodian_code}
                  <p className="text-xs capitalize text-muted">{device.custodian_kind}</p>
                </td>
                <td className="table-cell tabular-nums" title="Reported in the device's last sync">
                  {device.app_version ?? "—"}
                </td>
                <td className="table-cell tabular-nums">
                  {device.content_installed === null ? (
                    <span title="Never connected — no package installed yet">—</span>
                  ) : (
                    <span className="inline-flex items-center gap-2">
                      {device.content_installed}
                      {behind ? (
                        <span title={`Installed ${device.content_installed} · assigned ${device.content_assigned}`}>
                          <Badge tone="amber">Update due</Badge>
                        </span>
                      ) : (
                        <Badge tone="mint">Current</Badge>
                      )}
                    </span>
                  )}
                </td>
                <td className="table-cell tabular-nums" title="Roster package version on the device">
                  {device.roster_version ?? "—"}
                </td>
                <td className="table-cell">
                  {device.last_successful_sync ? (
                    <>
                      <span className="inline-flex items-center gap-2">
                        {eatDateLabel(device.last_successful_sync)}
                        <SyncBandBadge band={band} />
                      </span>
                      <p className="text-xs text-muted">{daysAgo(device.last_successful_sync)} d ago</p>
                    </>
                  ) : (
                    <>
                      <SyncBandBadge band={band} />
                      <p className="text-xs text-muted">Never connected</p>
                    </>
                  )}
                </td>
                <td
                  className="table-cell tabular-nums"
                  title="Queue size is last reported by the device — never live"
                >
                  {device.last_reported_queue ?? "—"}
                </td>
                <td
                  className="table-cell tabular-nums"
                  title="Battery and free storage as reported in the device's last sync"
                >
                  {device.battery_pct !== null && device.storage_free_gb !== null
                    ? `${device.battery_pct}% · ${device.storage_free_gb} GB`
                    : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
