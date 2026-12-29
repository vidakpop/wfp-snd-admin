import Link from "next/link";
import { Badge } from "@/components/ui";
import {
  eatDateTimeLabel,
  type ReturnCondition,
  type RotationRecord,
  type RotationStatus,
} from "@/lib/demo/devices";

const CONDITION_TONE: Record<ReturnCondition, "mint" | "amber" | "rose" | "gray"> = {
  good: "mint",
  "minor-wear": "amber",
  damaged: "rose",
  "not-returned": "rose",
  unknown: "gray",
};

const CONDITION_LABEL: Record<ReturnCondition, string> = {
  good: "Good",
  "minor-wear": "Minor wear",
  damaged: "Damaged",
  "not-returned": "Not returned",
  unknown: "Not yet known",
};

const STATUS_TONE: Record<RotationStatus, "mint" | "sky" | "rose"> = {
  recorded: "mint",
  planned: "sky",
  exception: "rose",
};

const STATUS_LABEL: Record<RotationStatus, string> = {
  recorded: "Recorded",
  planned: "Planned",
  exception: "Exception",
};

const VIA_LABEL: Record<RotationRecord["recorded_via"], string> = {
  tablet: "recorded on tablet",
  "facilitator-register": "facilitator register",
  portal: "planned in portal",
};

/**
 * Custody & rotation register (ticket WFP-40, brief §03): every transfer of
 * a shared household tablet between coded custodians, with returned
 * condition, charging confirmation and exception status. No live location
 * is implied — rows arrive from the tablet or the facilitator register.
 */
export function RotationLogTable({ records }: { records: RotationRecord[] }) {
  return (
    <div className="max-w-full overflow-x-auto">
      <table className="w-full min-w-[1080px] text-left">
        <thead className="table-head">
          <tr>
            <th scope="col" className="px-4 py-3">Date / time (EAT)</th>
            <th scope="col" className="px-4 py-3">Device</th>
            <th scope="col" className="px-4 py-3">Outgoing</th>
            <th scope="col" className="px-4 py-3">Incoming</th>
            <th scope="col" className="px-4 py-3">Returned condition</th>
            <th scope="col" className="px-4 py-3">Charging · care</th>
            <th scope="col" className="px-4 py-3">Status</th>
            <th scope="col" className="px-4 py-3">Follow-up</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={record.record_id} className="table-row">
              <td className="table-cell tabular-nums">
                {eatDateTimeLabel(record.transferred_at)}
                <p className="text-xs text-muted">{VIA_LABEL[record.recorded_via]}</p>
              </td>
              <td className="table-cell">
                <Link
                  href={`/devices/${record.device_id}`}
                  className="font-medium text-teal hover:underline"
                >
                  {record.device_id}
                </Link>
              </td>
              <td className="table-cell">{record.outgoing_code ?? "—"}</td>
              <td className="table-cell">{record.incoming_code}</td>
              <td className="table-cell">
                <Badge tone={CONDITION_TONE[record.condition]}>
                  {CONDITION_LABEL[record.condition]}
                </Badge>
              </td>
              <td className="table-cell text-xs">
                {record.charging_confirmed === null ? (
                  <span className="text-muted">—</span>
                ) : record.charging_confirmed ? (
                  <Badge tone="mint">Confirmed</Badge>
                ) : (
                  <Badge tone="amber">Not confirmed</Badge>
                )}
              </td>
              <td className="table-cell">
                <Badge tone={STATUS_TONE[record.status]}>{STATUS_LABEL[record.status]}</Badge>
                {record.exception_note ? (
                  <p className="mt-1 max-w-xs text-xs text-muted">{record.exception_note}</p>
                ) : null}
              </td>
              <td className="table-cell">{record.follow_up_owner ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
