import type { IvrException } from "@/lib/demo/ivr";
import { SEVERITY_META } from "@/components/ivr/status";

const STATUS_CHIPS: Record<IvrException["status"], string> = {
  open: "bg-amber-soft text-amber",
  acknowledged: "bg-sky-soft text-sky",
  resolved: "bg-mint text-teal",
};

/**
 * IVR exceptions for one campaign (brief §13): hold dispatch and reconcile.
 * Server component — the exception list is derived deterministically from
 * the campaign records in src/lib/demo/ivr.ts.
 */
export function ExceptionsTable({ exceptions }: { exceptions: IvrException[] }) {
  return (
    <div className="max-w-full overflow-x-auto">
      <table className="w-full min-w-[980px] border-collapse">
        <thead className="table-head">
          <tr className="table-row">
            <th scope="col" className="px-4 py-3 text-left">Severity</th>
            <th scope="col" className="px-4 py-3 text-left">Type</th>
            <th scope="col" className="px-4 py-3 text-left">Record / attempt</th>
            <th scope="col" className="px-4 py-3 text-left">Detail</th>
            <th scope="col" className="px-4 py-3 text-left">Recommended action</th>
            <th scope="col" className="px-4 py-3 text-left">Status</th>
          </tr>
        </thead>
        <tbody>
          {exceptions.map((e) => (
            <tr key={e.id} className="table-row">
              <td className="table-cell">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${SEVERITY_META[e.severity].chip}`}
                >
                  {SEVERITY_META[e.severity].label}
                </span>
              </td>
              <td className="table-cell font-medium">{e.type}</td>
              <td className="table-cell text-xs">
                {e.record ?? "—"}
                {e.attemptId ? (
                  <span className="block text-muted">{e.attemptId}</span>
                ) : null}
              </td>
              <td className="table-cell max-w-md text-xs leading-relaxed">{e.detail}</td>
              <td className="table-cell max-w-md text-xs leading-relaxed">{e.action}</td>
              <td className="table-cell">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_CHIPS[e.status]}`}
                >
                  {e.status}
                </span>
              </td>
            </tr>
          ))}
          {exceptions.length === 0 ? (
            <tr className="table-row">
              <td className="table-cell text-muted" colSpan={6}>
                No open IVR exceptions for this campaign.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
