import { Badge, EmptyState } from "@/components/ui";
import { eatDateTimeLabel, lagText, type SyncedEvent } from "@/lib/demo/devices";

const STATUS_TONE: Record<SyncedEvent["status"], "mint" | "amber" | "rose"> = {
  accepted: "mint",
  duplicate: "amber",
  quarantined: "rose",
};

/**
 * Event-level drill-down (ticket WFP-40): each row separates the
 * device-reported client timestamp from the confirmed server receipt
 * (received_at). Negative lag means the device clock runs ahead — the
 * server stores both timestamps and never rewrites history (brief §08).
 */
export function EventReceiptTable({ events }: { events: SyncedEvent[] }) {
  if (events.length === 0) {
    return (
      <EmptyState
        title="No events received"
        description="This device has never connected, so the server holds no committed learning events for it."
      />
    );
  }
  return (
    <div className="max-w-full overflow-x-auto">
      <table className="w-full min-w-[1080px] text-left">
        <thead className="table-head">
          <tr>
            <th scope="col" className="px-4 py-3">Event ID</th>
            <th scope="col" className="px-4 py-3">Type</th>
            <th scope="col" className="px-4 py-3">Module</th>
            <th scope="col" className="px-4 py-3">Client timestamp (device)</th>
            <th scope="col" className="px-4 py-3">Received (server)</th>
            <th scope="col" className="px-4 py-3">Lag</th>
            <th scope="col" className="px-4 py-3">Seq</th>
            <th scope="col" className="px-4 py-3">Schema</th>
            <th scope="col" className="px-4 py-3">Status</th>
            <th scope="col" className="px-4 py-3">Note</th>
          </tr>
        </thead>
        <tbody>
          {events.map((event) => {
            const lag = lagText(event.client_timestamp, event.received_at);
            return (
              <tr key={event.event_id} className="table-row">
                <td className="table-cell font-mono text-xs">{event.event_id}</td>
                <td className="table-cell">{event.event_type}</td>
                <td className="table-cell tabular-nums">{event.module_id ?? "—"}</td>
                <td className="table-cell tabular-nums">{eatDateTimeLabel(event.client_timestamp)}</td>
                <td className="table-cell tabular-nums">{eatDateTimeLabel(event.received_at)}</td>
                <td
                  className="table-cell tabular-nums"
                  title={
                    lag.startsWith("−")
                      ? "Negative lag: the device clock runs ahead of the server — drift is handled, both timestamps are stored"
                      : "Server receipt minus device client timestamp"
                  }
                >
                  {lag}
                </td>
                <td className="table-cell tabular-nums">{event.sequence_number}</td>
                <td className="table-cell tabular-nums">{event.schema_version}</td>
                <td className="table-cell">
                  <Badge tone={STATUS_TONE[event.status]}>{event.status}</Badge>
                </td>
                <td className="table-cell text-xs text-muted">{event.note ?? "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
