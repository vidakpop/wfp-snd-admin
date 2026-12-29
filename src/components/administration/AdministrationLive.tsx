"use client";

/**
 * Administration — LIVE body (FastAPI /admin/staff + /admin/audit). The
 * stat cards, the security posture and the staff table are computed from
 * what the server returned; the audit card pages the real trail; the
 * settings section leads with the signed-in account's own security card
 * and keeps the static governance lists (retention, backup, §15) below.
 *
 * No demo fallback, ever: administration data is security-sensitive, so a
 * failed section shows an honest load error with Retry, and the backend's
 * 403 for non-admin roles on the staff roster shows an access note —
 * fabricated staff or audit rows in a live deployment are the exact bug
 * this story fixes.
 *
 * Field mapping demo ↔ live (demo StaffAccount → StaffAccount):
 *   name            → not in the live API — email is the identity
 *   role (7 names) → role (ADMIN | ME_READONLY, labelled via roleLabel)
 *   mfa Enforced/  → mfa_enabled (Enabled / Not set up)
 *     Enrollment
 *     pending
 *   status Active/ → status active | suspended
 *     Revoked
 *   lastLogin      → not in the live API — dropped (audit trail covers
 *                    sign-ins); created_at_utc is the new "created" column
 */
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  FreshnessNote,
  StatCard,
} from "@/components/ui";
import type { BadgeTone } from "@/components/ui";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { StatRowSkeleton, TableSkeleton } from "@/components/data/skeleton";
import { useLiveResource } from "@/components/data/use-live-resource";
import { formatEatDateTime } from "@/components/data/format";
import { LoadErrorBanner } from "@/components/administration/LoadErrorBanner";
import { StaffLiveCard } from "@/components/administration/StaffLiveCard";
import { AuditLiveCard } from "@/components/administration/AuditLiveCard";
import { AccountSecurityCard } from "@/components/administration/AccountSecurityCard";
import { SettingsPanel } from "@/components/administration/SettingsPanel";
import { SECURITY_POSTURE_NOTES } from "@/lib/demo/administration";
import {
  getAuditLog,
  getStaff,
  type AuditEntry,
  type StaffAccount,
} from "@/lib/api";
import { useSession } from "@/lib/auth/session";

/** In-page section anchors — same pill styling as the demo body. */
const SECTIONS = [
  { href: "#posture", label: "Security posture" },
  { href: "#staff", label: "Staff accounts" },
  { href: "#audit", label: "Audit log" },
  { href: "#settings", label: "Settings" },
];

/** Server-enforced lockout policy (admin auth contract: 5 consecutive
 * failures lock the account for 15 minutes) — policy text, not data. */
const LOCKOUT_NOTE =
  "Five consecutive failed sign-ins lock an account for 15 minutes.";

export function AdministrationLive() {
  const { user } = useSession();
  const staff = useLiveResource<StaffAccount[]>(getStaff);
  const latest = useLiveResource<AuditEntry[]>(() => getAuditLog(1, 0));

  const staffLive = staff.phase === "live";
  const latestLive = latest.phase === "live";
  const loading = staff.phase === "loading" || latest.phase === "loading";
  // The backend refuses the roster read to non-admin roles with 403 — an
  // expected answer for M&E read-only, not a failure: the staff section
  // shows its access note and the roster-dependent stats honestly stay
  // "—" (never zeros, never demo rows).
  const rosterForbidden =
    staff.phase === "error" && staff.error?.status === 403;
  const rosterFailed = staff.phase === "error" && !rosterForbidden;
  const latestFailed = latest.phase === "error";

  const team = staffLive ? staff.data : null;
  const latestEntry =
    latestLive && latest.data !== null ? (latest.data[0] ?? null) : null;

  const active =
    team !== null ? team.filter((a) => a.status === "active").length : null;
  const mfaEnrolled =
    team !== null ? team.filter((a) => a.mfa_enabled).length : null;
  const suspended =
    team !== null ? team.filter((a) => a.status === "suspended").length : null;
  const ownAccount =
    team !== null
      ? (team.find((a) => a.email === user.email) ?? null)
      : null;

  return (
    <>
      <div className="mb-3 flex justify-end">
        {loading ? (
          <DataSourceChip source="connecting" />
        ) : staffLive || latestLive ? (
          <DataSourceChip source="live" />
        ) : null}
      </div>

      <nav
        aria-label="Administration sections"
        className="mb-6 flex flex-wrap gap-2"
      >
        {SECTIONS.map((section) => (
          <a
            key={section.href}
            href={section.href}
            className="rounded-full bg-mint px-3 py-1.5 text-xs font-medium text-teal transition-colors hover:bg-mint-soft"
          >
            {section.label}
          </a>
        ))}
      </nav>

      {loading ? (
        <StatRowSkeleton count={4} />
      ) : (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Staff accounts"
            value={active === null ? "—" : String(active)}
            denominator={team !== null ? String(team.length) : undefined}
            hint={
              team !== null
                ? "Named accounts only — no shared logins"
                : rosterForbidden
                  ? "Admin accounts can read the staff roster — your role cannot"
                  : "The staff roster could not be loaded — Retry sits in the staff section"
            }
          />
          <StatCard
            label="MFA enrolled"
            value={mfaEnrolled === null ? "—" : String(mfaEnrolled)}
            denominator={team !== null ? String(team.length) : undefined}
            hint="Accounts without multi-factor cannot export data"
          />
          <StatCard
            label="Suspended"
            value={suspended === null ? "—" : String(suspended)}
            tone={suspended ? "amber" : "teal"}
            hint="Suspended accounts are refused at sign-in"
          />
          <StatCard
            label="Latest activity"
            value={
              latestEntry
                ? formatEatDateTime(latestEntry.occurred_at_utc)
                : "—"
            }
            tone="sky"
            hint={
              latestEntry
                ? "Newest audit event — sign-ins, changes and exports land here as they happen"
                : latestLive
                  ? "No audit events recorded yet"
                  : "The audit trail could not be loaded"
            }
          />
        </div>
      )}

      <section id="posture" className="mb-6 scroll-mt-20">
        {rosterFailed && staff.error !== null ? (
          <div className="mb-3">
            <LoadErrorBanner
              label="The staff list"
              error={staff.error}
              onRetry={staff.retry}
            />
          </div>
        ) : null}
        {latestFailed && latest.error !== null ? (
          <div className="mb-3">
            <LoadErrorBanner
              label="The audit trail"
              error={latest.error}
              onRetry={latest.retry}
            />
          </div>
        ) : null}
        <Card>
          <CardHeader
            title="Security posture"
            description="Live account and audit facts alongside the enforced server policy."
          />
          <div className="grid gap-3 px-5 py-4 sm:grid-cols-2 lg:grid-cols-3">
            <PostureRow
              label="MFA coverage"
              tone={
                team === null
                  ? "gray"
                  : mfaEnrolled === team.length
                    ? "mint"
                    : "amber"
              }
              value={
                team === null
                  ? "—"
                  : `${mfaEnrolled} of ${team.length} accounts`
              }
            />
            <PostureRow
              label="Audit trail"
              tone={latestEntry ? "mint" : "gray"}
              value={
                latestLive
                  ? latestEntry
                    ? "Active"
                    : "No events yet"
                  : "—"
              }
            />
            <PostureRow
              label="Role enforcement"
              tone="mint"
              value="Server-side, every request"
            />
            <PostureRow
              label="Account lockout"
              tone="mint"
              value="Enabled"
            />
            <PostureRow
              label="Named accounts & revocation"
              tone="mint"
              value="Enforced"
            />
            <PostureRow
              label="WFP dashboard access"
              tone="gray"
              value="None by default"
            />
          </div>
          <ul className="space-y-1 border-t border-border/70 px-5 py-3">
            {[...SECURITY_POSTURE_NOTES, LOCKOUT_NOTE].map((note) => (
              <li key={note} className="text-xs text-muted">
                • {note}
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section id="staff" className="mb-6 scroll-mt-20">
        {staff.phase === "loading" ? (
          <TableSkeleton rows={5} cols={6} filterBar={false} />
        ) : rosterForbidden ? (
          <Card>
            <CardHeader
              title="Staff accounts"
              description="Named accounts only — no shared logins."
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
        <div className="mb-6">
          <AccountSecurityCard ownAccount={ownAccount} />
        </div>
        <SettingsPanel />
      </section>
    </>
  );
}

/** One posture fact — label plus a badge carrying the honest value. */
function PostureRow({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: BadgeTone;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-offwhite px-3 py-2">
      <span className="text-xs font-medium text-teal-dark">{label}</span>
      <Badge tone={tone}>{value}</Badge>
    </div>
  );
}
