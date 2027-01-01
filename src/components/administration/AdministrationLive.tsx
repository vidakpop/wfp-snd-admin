"use client";

/**
 * Administration: staff accounts, the audit trail, and the signed-in
 * person's own security settings.
 *
 * No demo fallback, ever: administration data is security-sensitive, so a
 * failed section shows an honest load error with Retry, and the backend's
 * 403 for non-admin roles on the staff roster shows an access note -
 * fabricated staff or audit rows in a live deployment are the exact bug
 * this story fixes.
 *
 * Field mapping demo ↔ live (demo StaffAccount → StaffAccount):
 *   name            → not in the live API, email is the identity
 *   role (7 names) → role (ADMIN | ME_READONLY, labelled via roleLabel)
 *   mfa Enforced/  → mfa_enabled (Enabled / Not set up)
 *     Enrollment
 *     pending
 *   status Active/ → status active | suspended
 *     Revoked
 *   lastLogin      → not in the live API, dropped (audit trail covers
 *                    sign-ins); created_at_utc is the new "created" column
 */
import {
  Card,
  CardHeader,
  EmptyState,
  FreshnessNote,
} from "@/components/ui";
import { TableSkeleton } from "@/components/data/skeleton";
import { useLiveResource } from "@/components/data/use-live-resource";
import { formatEatDateTime } from "@/components/data/format";
import { LoadErrorBanner } from "@/components/administration/LoadErrorBanner";
import { StaffLiveCard } from "@/components/administration/StaffLiveCard";
import { AuditLiveCard } from "@/components/administration/AuditLiveCard";
import { AccountSecurityCard } from "@/components/administration/AccountSecurityCard";
import {
  getAuditLog,
  getStaff,
  type AuditEntry,
  type StaffAccount,
} from "@/lib/api";
import { useSession } from "@/lib/auth/session";

export function AdministrationLive() {
  const { user } = useSession();
  const staff = useLiveResource<StaffAccount[]>(getStaff);
  const latest = useLiveResource<AuditEntry[]>(() => getAuditLog(1, 0));

  const staffLive = staff.phase === "live";
  const latestLive = latest.phase === "live";
  // The backend refuses the roster read to non-admin roles with 403, an
  // expected answer for M&E read-only, not a failure: the staff section
  // shows its access note and the roster-dependent stats honestly stay
  // "-" (never zeros, never demo rows).
  const rosterForbidden =
    staff.phase === "error" && staff.error?.status === 403;
  const rosterFailed = staff.phase === "error" && !rosterForbidden;

  const team = staffLive ? staff.data : null;
  const latestEntry =
    latestLive && latest.data !== null ? (latest.data[0] ?? null) : null;

  const active =
    team !== null ? team.filter((a) => a.status === "active").length : null;
  const mfaEnrolled =
    team !== null ? team.filter((a) => a.mfa_enabled).length : null;
  const ownAccount =
    team !== null
      ? (team.find((a) => a.email === user.email) ?? null)
      : null;

  return (
    <>
      {team !== null ? (
        <p className="mb-4 text-sm text-muted-foreground">
          {active} active staff {active === 1 ? "account" : "accounts"}.{" "}
          {team.length - (mfaEnrolled ?? 0) > 0 ? (
            <span className="font-medium text-warning">
              {team.length - (mfaEnrolled ?? 0)} without two-step sign-in.
            </span>
          ) : null}
        </p>
      ) : null}

      <section id="staff" className="mb-6 scroll-mt-20">
        {staff.phase === "loading" ? (
          <TableSkeleton rows={5} cols={6} filterBar={false} />
        ) : rosterForbidden ? (
          <Card>
            <CardHeader
              title="Staff accounts"
            />
            <EmptyState
              title="Staff accounts are visible to administrators only"
              description="Your role can read the audit trail but not the staff roster. Ask an administrator to review or change staff access."
            />
          </Card>
        ) : rosterFailed && staff.error !== null ? (
          <LoadErrorBanner
            label="The staff list"
            error={staff.error}
            onRetry={staff.retry}
          />
        ) : team !== null ? (
          <StaffLiveCard
            staff={team}
            currentEmail={user.email}
            isAdmin={user.role === "ADMIN"}
            onRefresh={staff.reload}
          />
        ) : null}
      </section>

      <section id="audit" className="mb-6 scroll-mt-20">
        <AuditLiveCard />
        {latestEntry ? (
          <div className="mt-3">
            {/* FreshnessNote appends its own "(EAT)" zone label, so the
             * stamp itself carries date + time only. */}
            <FreshnessNote
              asOf={formatEatDateTime(latestEntry.occurred_at_utc).replace(/ EAT$/, "")}
            />
          </div>
        ) : null}
      </section>

      <section id="settings" className="scroll-mt-20">
        <AccountSecurityCard ownAccount={ownAccount} />
      </section>
    </>
  );
}
