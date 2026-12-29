/**
 * Resolution history timeline — ownership, acknowledgement and resolution
 * audit trail (admin brief §13 "Alert handling"). Presentational only.
 */
import { formatAlertDateTime, type AlertHistoryEntry, type HistoryAction } from "@/lib/demo/alerts";

const ACTION_META: Record<HistoryAction, { label: string; dot: string }> = {
  raised: { label: "Raised", dot: "bg-muted" },
  assigned: { label: "Owner assigned", dot: "bg-sky" },
  acknowledged: { label: "Acknowledged", dot: "bg-sky" },
  note: { label: "Note", dot: "bg-amber" },
  resolved: { label: "Resolved", dot: "bg-teal" },
};

export function AlertHistory({ entries }: { entries: AlertHistoryEntry[] }) {
  if (entries.length === 0) {
    return (
      <p className="text-sm text-muted">
        No history entries yet — the audit trail starts when the alert is
        acknowledged or resolved.
      </p>
    );
  }
  return (
    <ol className="space-y-0">
      {entries.map((entry) => {
        const meta = ACTION_META[entry.action];
        return (
          <li
            key={`${entry.at}-${entry.action}`}
            className="flex gap-3 border-b border-border/60 py-3 last:border-0 last:pb-0"
          >
            <span
              aria-hidden
              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${meta.dot}`}
            />
            <div className="min-w-0">
              <p className="text-sm font-medium text-teal-dark">
                {meta.label}
                <span className="font-normal text-muted"> · {entry.actor}</span>
              </p>
              <p className="mt-0.5 text-xs text-muted">
                {formatAlertDateTime(entry.at)}
              </p>
              {entry.note ? (
                <p className="mt-1 text-sm leading-relaxed text-teal-dark/90">
                  {entry.note}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
