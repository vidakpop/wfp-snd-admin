"use client";

/**
 * Account security — the settings section's first card: the signed-in
 * account's own controls. Every value is real: the identity comes from
 * the session (GET /auth/me, verified by the gate), "member since" comes
 * from the caller's own staff row when the role can read the roster
 * (M&E read-only shows "—"), and the password change calls
 * POST /auth/me/password with the live policy checklist beside it.
 * The MFA row reuses the shared enrollment sheet (MfaEnrollSheet).
 */
import { useState } from "react";
import { Badge, Button, Card, CardHeader } from "@/components/ui";
import { PasswordPolicyList } from "@/components/administration/PasswordPolicyList";
import { MfaEnrollSheet } from "@/components/shell/MfaEnrollSheet";
import { formatUtcDate } from "@/components/data/format";
import {
  ApiError,
  changePassword,
  passwordMeetsPolicy,
  type StaffAccount,
} from "@/lib/api";
import { roleLabel, useSession } from "@/lib/auth/session";

const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary";

export function AccountSecurityCard({
  ownAccount,
}: {
  /** The caller's own row from the staff roster — null when the role
   * cannot read the roster (member since honestly shows "—"). */
  ownAccount: StaffAccount | null;
}) {
  const { user, refresh } = useSession();
  const [mfaOpen, setMfaOpen] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);

  const policyMet = passwordMeetsPolicy(newPassword);
  const confirmMatches =
    confirmPassword.length > 0 && newPassword === confirmPassword;
  const canSubmit = currentPassword.length > 0 && policyMet && confirmMatches;

  const clearFields = (): void => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const submit = async (): Promise<void> => {
    if (!canSubmit || busy) return;
    setBusy(true);
    setFormError(null);
    setUpdated(false);
    try {
      await changePassword(currentPassword, newPassword);
      setUpdated(true);
      clearFields();
    } catch (cause) {
      // A 401 is already handled by the data layer (token cleared,
      // /sign-in redirect) — hold the busy state while it lands.
      if (cause instanceof ApiError && cause.isUnauthorized) return;
      setFormError(
        cause instanceof ApiError
          ? (cause.detail ??
            (cause.status === 400
              ? "Current password is incorrect."
              : cause.status === 422
                ? "The new password doesn't meet the required policy."
                : cause.message))
          : "The request failed.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader
        title="Account security"
        description="Your sign-in account, multi-factor protection and password — changes apply to your own account only."
      />
      <div className="grid gap-3 px-5 py-4 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-offwhite px-3 py-2.5">
          <p className="text-xs font-medium text-teal-dark">
            Signed-in account
          </p>
          <p className="mt-1 break-all text-sm font-medium text-teal-dark">
            {user.email}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {roleLabel(user.role)} · member since{" "}
            {ownAccount ? formatUtcDate(ownAccount.created_at_utc) : "—"}
          </p>
        </div>
        <div className="flex flex-col gap-2 rounded-lg border border-border bg-offwhite px-3 py-2.5">
          <p className="text-xs font-medium text-teal-dark">
            Multi-factor authentication
          </p>
          {user.mfa_enabled ? (
            <>
              <p>
                <Badge tone="mint">Enabled</Badge>
              </p>
              <p className="text-xs text-muted">
                A code from your authenticator app is required at every
                sign-in.
              </p>
            </>
          ) : (
            <>
              <p className="flex flex-wrap items-center gap-2">
                <Badge tone="amber">Not set up</Badge>
                <Button onClick={() => setMfaOpen(true)}>
                  Set up multi-factor
                </Button>
              </p>
              <p className="text-xs text-muted">
                Add a second factor so a stolen password alone can’t sign in.
              </p>
            </>
          )}
        </div>
      </div>
      <div className="border-t border-border px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Change password
        </p>
        <form
          className="mt-3 grid gap-4 lg:grid-cols-3"
          aria-busy={busy}
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <label className="block text-xs font-medium text-muted-foreground">
            Current password
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                setUpdated(false);
              }}
              placeholder="••••••••••"
              autoComplete="current-password"
              aria-invalid={formError !== null}
              className={inputCls}
            />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            New password
            <input
              type="password"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                setUpdated(false);
              }}
              placeholder="At least 10 characters"
              autoComplete="new-password"
              className={inputCls}
            />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Confirm new password
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setUpdated(false);
              }}
              placeholder="Repeat the new password"
              autoComplete="new-password"
              aria-invalid={
                confirmPassword.length > 0 && !confirmMatches
              }
              className={inputCls}
            />
          </label>
          <div className="lg:col-span-2">
            <PasswordPolicyList password={newPassword} />
            <p
              className={`mt-1.5 text-xs ${
                confirmMatches || confirmPassword.length === 0
                  ? "text-muted-foreground"
                  : "font-medium text-warning"
              }`}
            >
              {confirmMatches || confirmPassword.length === 0
                ? "Both new-password entries must match."
                : "The two new-password entries don’t match yet."}
            </p>
          </div>
          <div className="flex items-start justify-start lg:justify-end">
            <Button type="submit" disabled={!canSubmit || busy}>
              {busy ? "Updating…" : "Update password"}
            </Button>
          </div>
        </form>
        {updated ? (
          <p
            role="status"
            aria-live="polite"
            className="mt-3 rounded-lg border border-primary/25 bg-mint-soft px-3 py-2 text-xs font-medium text-teal"
          >
            Password updated. Your current session stays signed in — use the
            new password at your next sign-in.
          </p>
        ) : null}
        {formError ? (
          <p
            role="alert"
            aria-live="polite"
            className="mt-3 rounded-lg border border-warning/30 bg-warning-soft px-3 py-2 text-xs font-medium text-warning"
          >
            {formError}
          </p>
        ) : null}
      </div>
      <MfaEnrollSheet
        open={mfaOpen}
        onOpenChange={setMfaOpen}
        onEnabled={refresh}
      />
    </Card>
  );
}
