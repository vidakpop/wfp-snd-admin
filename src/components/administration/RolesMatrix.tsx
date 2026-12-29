import { Badge, Card, CardHeader } from "@/components/ui";
import { ROLE_MATRIX, SEPARATION_NOTES } from "@/lib/demo/administration";

/**
 * Roles & permissions matrix (admin brief §14) — capabilities per role with
 * explicit restrictions. Server Component: static reference data.
 */
export function RolesMatrix() {
  return (
    <Card>
      <CardHeader
        title="Roles & permissions"
        description="Role matrix per admin brief §14 — scopes are enforced server-side (FastAPI), never only hidden navigation."
      />
      <div className="max-w-full overflow-x-auto">
        <table className="w-full text-left">
          <caption className="sr-only">
            Role matrix: core rights and restrictions per staff role
          </caption>
          <thead>
            <tr>
              <th scope="col" className="table-head px-4 py-3">
                Role
              </th>
              <th scope="col" className="table-head px-4 py-3">
                Core rights
              </th>
              <th scope="col" className="table-head px-4 py-3">
                Restrictions
              </th>
            </tr>
          </thead>
          <tbody>
            {ROLE_MATRIX.map((row) => (
              <tr key={row.key} className="table-row">
                <td className="table-cell align-top">
                  <p className="font-medium">{row.role}</p>
                  <p className="mt-0.5 text-xs text-muted">{row.surface}</p>
                </td>
                <td className="table-cell align-top">
                  <ul className="space-y-1">
                    {row.coreRights.map((right) => (
                      <li key={right}>{right}</li>
                    ))}
                  </ul>
                </td>
                <td className="table-cell align-top">
                  <ul className="flex flex-col items-start gap-1.5">
                    {row.restrictions.map((restriction) => (
                      <li key={restriction}>
                        <Badge tone="amber">{restriction}</Badge>
                      </li>
                    ))}
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="border-t border-border/70 px-5 py-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Separation
        </p>
        <ul className="mt-1.5 space-y-1">
          {SEPARATION_NOTES.map((note) => (
            <li key={note} className="text-xs text-muted">
              • {note}
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
