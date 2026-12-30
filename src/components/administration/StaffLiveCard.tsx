"use client";

/**
 * Staff accounts — LIVE roster (GET /admin/staff). The server lets only
 * ADMIN accounts read and change the roster; M&E read-only sessions never
 * reach this card (the page shows an access note instead), so the action
 * gating here is UX honesty, not the security barrier — the backend
 * enforces its side on every request.
 *
 * ADMIN sessions get:
 *  - "Add staff" (email, role, initial password with the live policy list)
 *  - per-row Suspend/Reactivate and Change role — never on the acting
 *    admin's own row (the backend refuses self-edits with 422; the row
 *    carries a "You" marker instead).
 * Destructive steps confirm first (ConfirmDialog); every mutation
 * refreshes the roster from the server, so the table always shows what
 * the backend believes.
 */
import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  EmptyState,
} from "@/components/ui";
import type { BadgeTone } from "@/components/ui";
import { useAdminMutation } from "@/components/data/use-admin-mutation";
import { formatUtcDate } from "@/components/data/format";
import { PasswordPolicyList } from "@/components/administration/PasswordPolicyList";
import {
  createStaff,
  passwordMeetsPolicy,
  patchStaff,
  type StaffAccount,
} from "@/lib/api";
import { roleLabel } from "@/lib/auth/session";
import { SESSION_POLICY } from "@/lib/demo/administration";

const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary";

const actionCls =
  "text-sm font-medium text-teal hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal disabled:pointer-events-none disabled:text-muted-foreground/60 disabled:hover:no-underline";

const ROLE_TONE: Record<StaffAccount["role"], BadgeTone> = {
  ADMIN: "teal",
  ME_READONLY: "sky",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Row action awaiting its confirm click (the mutation runs on confirm). */
type PendingAction =
  | { kind: "suspend"; account: StaffAccount }
  | { kind: "reactivate"; account: StaffAccount }
  | { kind: "role"; account: StaffAccount; role: StaffAccount["role"] };

const pendingSuccess = (pending: PendingAction | null): string => {
  if (!pending) return "Done.";
  switch (pending.kind) {
    case "suspend":
      return `${pending.account.email} suspended — the account is refused at sign-in.`;
    case "reactivate":
      return `${pending.account.email} reactivated.`;
    case "role":
      return `${pending.account.email} is now ${roleLabel(pending.role)}.`;
  }
};

export function StaffLiveCard({
  staff,
  currentEmail,
  isAdmin,
  onRefresh,
}: {
  staff: StaffAccount[];
  currentEmail: string;
  isAdmin: boolean;
  onRefresh: () => void;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [pending, setPending] = useState<PendingAction | null>(null);
  // Narrowed view of the role dialog's pending action (TS cannot keep the
  // union narrowed across the confirm dialog's children otherwise).
  const rolePending =
    pending !== null && pending.kind === "role" ? pending : null;

  const act = useAdminMutation(
    () => {
      if (pending === null) return Promise.resolve(null);
      switch (pending.kind) {
        case "suspend":
          return patchStaff(pending.account.id, { is_active: false });
        case "reactivate":
          return patchStaff(pending.account.id, { is_active: true });
        case "role":
          return patchStaff(pending.account.id, { role: pending.role });
      }
    },
    {
      successMessage: pendingSuccess(pending),
      onDone: () => {
        setPending(null);
        onRefresh();
      },
    },
  );

  return (
    <>
      <Card>
        <CardHeader
          title="Staff accounts"
          description="Named accounts only — no shared logins. MFA is required before any export."
          actions={
            isAdmin ? (
              <Button
                onClick={() => {
                  act.clear();
                  setAddOpen(true);
                }}
              >
                Add staff
              </Button>
            ) : undefined
          }
        />
        {staff.length === 0 ? (
          <EmptyState
            title="No staff accounts"
            description="The roster is empty. Use “Add staff” to create the first account."
          />
        ) : (
          <div className="max-w-full overflow-x-auto">
            <table className="w-full min-w-[860px] text-left">
              <caption className="sr-only">
                Staff accounts: email, role, status, multi-factor state,
                created date and available actions
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="table-head px-4 py-3">
                    Email
                  </th>
                  <th scope="col" className="table-head px-4 py-3">
                    Role
                  </th>
                  <th scope="col" className="table-head px-4 py-3">
                    Status
                  </th>
                  <th scope="col" className="table-head px-4 py-3">
                    Multi-factor
                  </th>
                  <th scope="col" className="table-head px-4 py-3">
                    Created
                  </th>
                  {isAdmin ? (
                    <th scope="col" className="table-head px-4 py-3 text-right">
                      Actions
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {staff.map((account) => {
                  const self = account.email === currentEmail;
                  return (
                    <tr key={account.id} className="table-row">
                      <td className="table-cell">
                        <span className="font-medium">{account.email}</span>
                        {self ? (
                          <span className="ms-2 align-middle">
                            <Badge tone="mint">You</Badge>
                          </span>
                        ) : null}
                      </td>
                      <td className="table-cell">
                        <Badge tone={ROLE_TONE[account.role]}>
                          {roleLabel(account.role)}
                        </Badge>
                      </td>
                      <td className="table-cell">
                        <Badge
                          tone={account.status === "active" ? "mint" : "rose"}
                        >
                          {account.status === "active"
                            ? "Active"
                            : "Suspended"}
                        </Badge>
                      </td>
                      <td className="table-cell">
                        <Badge tone={account.mfa_enabled ? "mint" : "amber"}>
                          {account.mfa_enabled ? "Enabled" : "Not set up"}
                        </Badge>
                      </td>
                      <td className="table-cell text-muted">
                        {formatUtcDate(account.created_at_utc)}
                      </td>
                      {isAdmin ? (
                        <td className="table-cell text-right">
                          {self ? (
                            <span className="text-xs text-muted">—</span>
                          ) : (
                            <span className="inline-flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
                              {account.status === "active" ? (
                                <button
                                  type="button"
                                  className={actionCls}
                                  disabled={act.busy}
                                  onClick={() => {
                                    act.clear();
                                    setPending({
                                      kind: "suspend",
                                      account,
                                    });
                                  }}
                                >
                                  Suspend
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className={actionCls}
                                  disabled={act.busy}
                                  onClick={() => {
                                    act.clear();
                                    setPending({
                                      kind: "reactivate",
                                      account,
                                    });
                                  }}
                                >
                                  Reactivate
                                </button>
                              )}
                              <button
                                type="button"
                                className={actionCls}
                                disabled={act.busy}
                                onClick={() => {
                                  act.clear();
                                  setPending({
                                    kind: "role",
                                    account,
                                    role: account.role,
                                  });
                                }}
                              >
                                Change role
                              </button>
                            </span>
                          )}
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 px-5 py-3">
          <p className="text-xs text-muted">{SESSION_POLICY}</p>
          {act.message || act.error ? (
            <p
              role="status"
              aria-live="polite"
              className={
                act.error
                  ? "text-xs font-medium text-warning"
                  : "text-xs font-medium text-teal"
              }
            >
              {act.error ?? act.message}
            </p>
          ) : null}
        </div>
      </Card>

      <AddStaffDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSaved={() => {
          setAddOpen(false);
          onRefresh();
        }}
      />

      <ConfirmDialog
        open={pending?.kind === "suspend"}
        title={`Suspend ${pending?.account.email ?? ""}?`}
        description="A suspended account is refused at sign-in. Already-issued tokens stay valid until their normal expiry — suspend is reversible with Reactivate."
        confirmLabel="Suspend account"
        focusCancel
        tone="danger"
        busy={act.busy}
        onConfirm={act.run}
        onCancel={() => setPending(null)}
      >
        <PendingError error={act.error} />
      </ConfirmDialog>

      <ConfirmDialog
        open={pending?.kind === "reactivate"}
        title={`Reactivate ${pending?.account.email ?? ""}?`}
        description="The account can sign in again immediately."
        confirmLabel="Reactivate account"
        busy={act.busy}
        onConfirm={act.run}
        onCancel={() => setPending(null)}
      >
        <PendingError error={act.error} />
      </ConfirmDialog>

      <ConfirmDialog
        open={rolePending !== null}
        title={`Change role for ${rolePending?.account.email ?? ""}`}
        description="The new role applies immediately and scopes what this account can do on every request."
        confirmLabel="Change role"
        busy={act.busy}
        onConfirm={act.run}
        onCancel={() => setPending(null)}
      >
        <label className="mt-4 block text-xs font-medium text-muted-foreground">
          Role
          <select
            value={rolePending?.role ?? "ME_READONLY"}
            onChange={(e) => {
              const role = e.target.value as StaffAccount["role"];
              setPending((current) =>
                current?.kind === "role" ? { ...current, role } : current,
              );
            }}
            className={inputCls}
          >
            <option value="ADMIN">Admin — full portal including staff</option>
            <option value="ME_READONLY">
              M&amp;E read-only — analytics and the audit trail
            </option>
          </select>
        </label>
        <PendingError error={act.error} />
      </ConfirmDialog>
    </>
  );
}

/** Inline mutation failure inside an open confirm dialog — the server's
 * own detail when it sent one, so a refusal is never silent. */
function PendingError({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p
      role="alert"
      aria-live="polite"
      className="mt-3 rounded-lg border border-warning/30 bg-warning-soft px-3 py-2 text-xs font-medium text-warning"
    >
      {error}
    </p>
  );
}

/**
 * Add-staff dialog — email, role and the initial password (never stored,
 * never echoed; the server hashes it immediately). The confirm button
 * stays disabled until the email is plausible and the password satisfies
 * the policy — the server re-validates both (409 duplicate, 422 policy).
 */
function AddStaffDialog({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<StaffAccount["role"]>("ME_READONLY");
  const [initialPassword, setInitialPassword] = useState("");

  const emailValid = EMAIL_PATTERN.test(email.trim());
  const passwordValid = passwordMeetsPolicy(initialPassword);
  const formValid = emailValid && passwordValid;

  const create = useAdminMutation(
    () =>
      createStaff({
        email: email.trim().toLowerCase(),
        role,
        initial_password: initialPassword,
      }),
    {
      successMessage:
        "Staff account created — share the initial password through a private channel.",
      onDone: () => {
        setEmail("");
        setRole("ME_READONLY");
        setInitialPassword("");
        onSaved();
      },
    },
  );

  return (
    <ConfirmDialog
      open={open}
      title="Add a staff account"
      description="The account signs in with this initial password and changes it from Administration → Settings."
      confirmLabel="Create account"
      busy={create.busy}
      confirmDisabled={!formValid}
      onConfirm={create.run}
      onCancel={onClose}
    >
      <div className="mt-4 space-y-3">
        <label className="block text-xs font-medium text-muted-foreground">
          Work email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@organisation.org"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={email.length > 0 && !emailValid}
            className={inputCls}
          />
        </label>
        <label className="block text-xs font-medium text-muted-foreground">
          Role
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as StaffAccount["role"])}
            className={inputCls}
          >
            <option value="ADMIN">Admin — full portal including staff</option>
            <option value="ME_READONLY">
              M&amp;E read-only — analytics and the audit trail
            </option>
          </select>
        </label>
        <label className="block text-xs font-medium text-muted-foreground">
          Initial password
          <input
            type="text"
            value={initialPassword}
            onChange={(e) => setInitialPassword(e.target.value)}
            placeholder="Set a password meeting the policy"
            autoComplete="new-password"
            spellCheck={false}
            aria-describedby="add-staff-policy"
            className={inputCls}
          />
        </label>
        <div id="add-staff-policy">
          <PasswordPolicyList password={initialPassword} />
        </div>
        {create.error ? (
          <p
            role="alert"
            aria-live="polite"
            className="text-xs font-medium text-warning"
          >
            {create.error}
          </p>
        ) : null}
      </div>
    </ConfirmDialog>
  );
}
