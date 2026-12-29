import { Card, CardHeader } from "@/components/ui";
import type { PreviewSheet } from "@/lib/demo/reports";

/**
 * Read-only preview of the selected export columns for one sheet. Dense admin
 * table (table-head / table-row / table-cell); "—" cells mean no signal
 * received, never zero.
 */
export function PreviewSheetTable({ sheet }: { sheet: PreviewSheet }) {
  return (
    <Card>
      <CardHeader
        title={sheet.name}
        description={`Selected columns — preview of ${sheet.rows.length} sample rows`}
      />
      <div className="max-w-full overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse">
          <thead>
            <tr>
              {sheet.columns.map((col) => (
                <th key={col.key} scope="col"
                  className="table-head px-4 py-2.5 text-left"
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sheet.rows.map((row, i) => (
              <tr key={i} className="table-row">
                {sheet.columns.map((col) => (
                  <td key={col.key} className="table-cell whitespace-nowrap">
                    {row[col.key] ?? "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
