import { FreshnessNote, PageHeader, StatCard } from "@/components/ui";
import { DEMO_MODE } from "@/lib/api";
import { AdministrationLive } from "@/components/administration/AdministrationLive";
import { AuditLogTable } from "@/components/administration/AuditLogTable";
import { RolesMatrix } from "@/components/administration/RolesMatrix";
import { SecurityPosture } from "@/components/administration/SecurityPosture";
import { SettingsPanel } from "@/components/administration/SettingsPanel";
import { StaffAccountsTable } from "@/components/administration/StaffAccountsTable";
import {
  ADMIN_AS_OF,
  AUDIT_EVENTS,
  AUDIT_RETENTION_NOTE,
  SESSION_POLICY,
  STAFF_ACCOUNTS,
} from "@/lib/demo/administration";

/**
 * Administration, roles and audit log (admin brief §14). Live wiring
 * (staff roster, audit trail, account security) when an API base is
 * configured; the deterministic demo fixtures otherwise — exactly the
 * alerts-page gating, so the walkthrough stays reviewable.
 */
export default function AdministrationPage() {
  return (
    <>
      <PageHeader
        title="Administration, roles and audit log"
        subtitle="Protect participant data and control uploads, publishing, reports, consent and device provisioning."
      />
      {DEMO_MODE ? <AdministrationDemoBody /> : <AdministrationLive />}
    </>
  );
}

/** In-page section anchors (walkthrough sub-navigation) — demo body. */
const SECTIONS = [
  { href: "#posture", label: "Security posture" },
  { href: "#roles", label: "Roles & permissions" },
  { href: "#staff", label: "Staff accounts" },
  { href: "#audit", label: "Audit log" },
  { href: "#settings", label: "Settings" },
];

/** Demo registry content — served when no API base is configured. */
function AdministrationDemoBody() {
  const totalAccounts = STAFF_ACCOUNTS.length;
  const activeAccounts = STAFF_ACCOUNTS.filter(
    (account) => account.status === "Active",
  ).length;
  const mfaEnforced = STAFF_ACCOUNTS.filter(
    (account) => account.mfa === "Enforced",
  ).length;
  const revokedAccounts = totalAccounts - activeAccounts;

  return (
    <>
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

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Staff accounts"
          value={String(activeAccounts)}
          denominator={String(totalAccounts)}
          hint="Named accounts only — no shared logins"
        />
        <StatCard
          label="MFA enforced"
          value={String(mfaEnforced)}
          denominator={String(totalAccounts)}
          hint="Required at first sign-in; exports blocked until enrolled"
        />
        <StatCard
          label="Audit events · 22–28 Dec"
          value={String(AUDIT_EVENTS.length)}
          hint="Imports, edits, consent, publishes, exports, logins, privileged access"
          tone="sky"
        />
        <StatCard
          label="Revoked accounts"
          value={String(revokedAccounts)}
          hint="Sessions terminated; device wipe queued on next sync"
          tone="amber"
        />
      </div>

      <section id="posture" className="mb-6 scroll-mt-20">
        <SecurityPosture />
      </section>

      <section id="roles" className="mb-6 scroll-mt-20">
        <RolesMatrix />
      </section>

      <section id="staff" className="mb-6 scroll-mt-20">
        <StaffAccountsTable
          accounts={STAFF_ACCOUNTS}
          sessionPolicy={SESSION_POLICY}
        />
      </section>

      <section id="audit" className="mb-6 scroll-mt-20">
        <AuditLogTable events={AUDIT_EVENTS} retentionNote={AUDIT_RETENTION_NOTE} />
        <div className="mt-3">
          <FreshnessNote asOf={ADMIN_AS_OF} />
        </div>
      </section>

      <section id="settings" className="scroll-mt-20">
        <SettingsPanel />
      </section>
    </>
  );
}
