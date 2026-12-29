import { Badge, type BadgeTone } from "@/components/ui";
import { DemoFileButton } from "@/components/reports/DemoFileButton";
import type { ExportStatus, ExportHistoryEntry } from "@/lib/demo/reports";

/** Status chip tone shared by the audit table and the preview history block. */
export const STATUS_TONE: Record<ExportStatus, BadgeTone> = {
  Reviewed: "mint",
  Delivered: "teal",
  "Internal only": "sky",
  Superseded: "gray",
};

/** History entry enriched with the report's display title (server-composed). */
export type HistoryRow = ExportHistoryEntry & { reportTitle: string };

/**
 * Export audit table: who exported what and when, file type, filters used and
 * status (walkthrough p. 32–33, admin brief §12 "log who exported what and
 * when"). Programme staff names only — participants never appear.
 */
export function DownloadHistoryTable({
  entries,
}: {
  entries: HistoryRow[];
}) {
  return (
    <div className="max-w-full overflow-x-auto">
      <table className="w-full min-w-[1100px] border-collapse">
        <thead>
          <tr>
            {[
              "Export",
              "Report",
              "Type",
              "Exported by",
              "When (EAT)",
              "Cut-off",
              "Snapshot",
              "Filters used",
              "Status",
              "File",
            ].map((h) => (
              <th key={h} scope="col" className="table-head px-4 py-2.5 text-left">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id} className="table-row">
              <td className="table-cell font-medium">{entry.id}</td>
              <td className="table-cell">
                {entry.reportTitle}
                <span className="block text-[11px] text-muted">
                  {entry.purpose}
                </span>
              </td>
              <td className="table-cell">{entry.fileType}</td>
              <td className="table-cell">
                {entry.exportedBy}
                <span className="block text-[11px] text-muted">{entry.role}</span>
              </td>
              <td className="table-cell whitespace-nowrap">{entry.exportedAt}</td>
              <td className="table-cell whitespace-nowrap">{entry.cutOff}</td>
              <td className="table-cell">{entry.snapshotVersion}</td>
              <td className="table-cell max-w-64">
                <span className="block text-[11px] text-muted">
                  {entry.filtersUsed}
                </span>
              </td>
              <td className="table-cell">
                <Badge tone={STATUS_TONE[entry.status]}>{entry.status}</Badge>
                {entry.statusNote ? (
                  <span className="mt-1 block text-[11px] text-muted">
                    {entry.statusNote}
                  </span>
                ) : null}
              </td>
              <td className="table-cell">
                <DemoFileButton file={entry.file} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
