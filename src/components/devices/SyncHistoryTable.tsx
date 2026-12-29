import { Badge, EmptyState } from "@/components/ui";
import { eatDateTimeLabel, type BatchResult, type BatchRetryState, type SyncBatch } from "@/lib/demo/devices";

const RESULT_TONE: Record<BatchResult, "mint" | "amber" | "rose"> = {
  ok: "mint",
  partial: "amber",
  failed: "rose",
};

const RESULT_LABEL: Record<BatchResult, string> = {
  ok: "OK",
  partial: "Partial",
  failed: "Failed",
};

const RETRY_LABEL: Record<BatchRetryState, string> = {
  "committed-acked": "Committed · acked",
  "resend-deduplicated": "Resend · deduplicated",
  "awaiting-retry": "Awaiting retry (backoff)",
  "partial-commit": "Partial commit",
};

/**
 * Batch-level sync history (ticket WFP-40): confirmed server receipt per
 * batch, with the device-reported clock range it covered. Resends of an
 * unacknowledged batch arrive as duplicates and are deduplicated by
 * event_id — committed counts never double-count (brief §08).
 */
export function SyncHistoryTable({ batches }: { batches: SyncBatch[] }) {
  if (batches.length === 0) {
    return (
      <EmptyState
        title="No batches received"
        description="This device has never connected — no server-side sync history exists yet."
      />
    );
  }
  return (
    <div className="max-w-full overflow-x-auto">
      <table className="w-full min-w-[1080px] text-left">
        <thead className="table-head">
          <tr>
            <th scope="col" className="px-4 py-3">Batch</th>
            <th scope="col" className="px-4 py-3">Received (server)</th>
            <th scope="col" className="px-4 py-3">Device clock range</th>
            <th scope="col" className="px-4 py-3">Events</th>
            <th scope="col" className="px-4 py-3">Accepted</th>
            <th scope="col" className="px-4 py-3">Duplicates</th>
            <th scope="col" className="px-4 py-3">Quarantined</th>
            <th scope="col" className="px-4 py-3">Errors</th>
            <th scope="col" className="px-4 py-3">Retry state</th>
            <th scope="col" className="px-4 py-3">Result</th>
            <th scope="col" className="px-4 py-3">Action</th>
          </tr>
        </thead>
        <tbody>
          {batches.map((batch) => (
            <tr key={batch.batch_id} className="table-row">
              <td className="table-cell font-medium">{batch.batch_id}</td>
              <td className="table-cell tabular-nums">{eatDateTimeLabel(batch.received_at)}</td>
              <td className="table-cell tabular-nums text-xs text-muted">
                {eatDateTimeLabel(batch.client_range_start)}
                <br />
                to {eatDateTimeLabel(batch.client_range_end)}
              </td>
              <td className="table-cell tabular-nums">{batch.event_count}</td>
              <td className="table-cell tabular-nums">{batch.accepted}</td>
              <td
                className="table-cell tabular-nums"
                title="Same event_ids the server had already committed — deduplicated, not re-counted"
              >
                {batch.duplicates}
              </td>
              <td
                className="table-cell tabular-nums"
                title="Same event_id with conflicting payload, or an unsupported schema version"
              >
                {batch.quarantined}
              </td>
              <td className="table-cell font-mono text-xs">
                {batch.error_codes.length > 0 ? batch.error_codes.join(", ") : "—"}
              </td>
              <td className="table-cell text-xs">{RETRY_LABEL[batch.retry_state]}</td>
              <td className="table-cell">
                <Badge tone={RESULT_TONE[batch.result]}>{RESULT_LABEL[batch.result]}</Badge>
              </td>
              <td className="table-cell text-xs">{batch.action}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
