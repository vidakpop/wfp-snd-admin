"use client";

import { useMemo, useState } from "react";
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  FilterBar,
  FilterSelect,
} from "@/components/ui";
import type { StaffAccount } from "@/lib/demo/administration";

const ALL_ROLES = "All roles";
const ALL_MFA = "All MFA states";
const ALL_STATUSES = "All statuses";

/**
 * Staff accounts — named users with server-enforced scopes, MFA status,
 * last login and active/revoked state. Client component: filter controls
 * only; all mutations stay with the backend.
 */
export function StaffAccountsTable({
  accounts,
  sessionPolicy,
}: {
  accounts: StaffAccount[];
  sessionPolicy: string;
}) {
  const [role, setRole] = useState(ALL_ROLES);
  const [mfa, setMfa] = useState(ALL_MFA);
  const [status, setStatus] = useState(ALL_STATUSES);

  const roleOptions = useMemo(
    () => [ALL_ROLES, ...Array.from(new Set(accounts.map((a) => a.role)))],
    [accounts],
  );
  const mfaOptions = useMemo(
    () => [ALL_MFA, ...Array.from(new Set(accounts.map((a) => a.mfa)))],
    [accounts],
  );
  const statusOptions = useMemo(
    () => [ALL_STATUSES, ...Array.from(new Set(accounts.map((a) => a.status)))],
    [accounts],
  );

  const filtered = accounts.filter(
    (a) =>
      (role === ALL_ROLES || a.role === role) &&
      (mfa === ALL_MFA || a.mfa === mfa) &&
      (status === ALL_STATUSES || a.status === status),
  );

  return (
    <Card>
      <CardHeader
        title="Staff accounts"
        description="Named accounts only — no shared logins. MFA is required before any export."
      />
      <div className="px-5 py-4">
        <FilterBar>
          <FilterSelect
            label="Role"
            options={roleOptions}
            value={role}
            onChange={setRole}
          />
          <FilterSelect
            label="MFA"
            options={mfaOptions}
            value={mfa}
            onChange={setMfa}
          />
          <FilterSelect
            label="Status"
            options={statusOptions}
            value={status}
            onChange={setStatus}
          />
          <p className="ml-auto text-xs text-muted">
            {filtered.length} / {accounts.length} accounts
          </p>
        </FilterBar>

        {filtered.length === 0 ? (
          <EmptyState
            title="No staff accounts match the selected filters"
            description="Adjust role, MFA or status filters to see accounts."
          />
        ) : (
          <div className="max-w-full overflow-x-auto">
            <table className="w-full text-left">
              <caption className="sr-only">
                Staff accounts: name, role, server-enforced scope, MFA status,
                last login and account status
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="table-head px-4 py-3">
                    Staff
                  </th>
                  <th scope="col" className="table-head px-4 py-3">
                    Role
                  </th>
                  <th scope="col" className="table-head px-4 py-3">
                    Server-enforced scope
                  </th>
                  <th scope="col" className="table-head px-4 py-3">
                    MFA
                  </th>
                  <th scope="col" className="table-head px-4 py-3">
                    Last login
                  </th>
                  <th scope="col" className="table-head px-4 py-3">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((account) => (
                  <tr key={account.id} className="table-row">
                    <td className="table-cell align-top">
                      <p className="font-medium">{account.name}</p>
                      <p className="text-xs text-muted">{account.email}</p>
                    </td>
                    <td className="table-cell align-top">{account.role}</td>
                    <td className="table-cell align-top">
                      {account.scope}
                      {account.scopeNote ? (
                        <p className="mt-0.5 text-xs text-muted">
                          {account.scopeNote}
                        </p>
                      ) : null}
                    </td>
                    <td className="table-cell align-top">
                      <Badge
                        tone={account.mfa === "Enforced" ? "mint" : "amber"}
                      >
                        {account.mfa}
                      </Badge>
                    </td>
                    <td className="table-cell align-top">
                      {account.lastLogin === "—" ? (
                        <>
                          —
                          {account.lastLoginHint ? (
                            <p className="mt-0.5 text-xs text-muted">
                              {account.lastLoginHint}
                            </p>
                          ) : null}
                        </>
                      ) : (
                        account.lastLogin
                      )}
                    </td>
                    <td className="table-cell align-top">
                      <Badge
                        tone={account.status === "Active" ? "mint" : "rose"}
                      >
                        {account.status}
                      </Badge>
                      {account.statusNote ? (
                        <p className="mt-0.5 text-xs text-muted">
                          {account.statusNote}
                        </p>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
        {sessionPolicy}
      </p>
    </Card>
  );
}
