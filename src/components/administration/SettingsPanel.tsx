import { Card, CardHeader } from "@/components/ui";
import {
  BACKUP_SETTINGS,
  GOVERNANCE_SETTINGS,
  RETENTION_SETTINGS,
  SECURITY_ACCEPTANCE,
  SETTINGS_SCOPE_NOTE,
  type SettingRow,
} from "@/lib/demo/administration";

function SettingList({ title, rows }: { title: string; rows: SettingRow[] }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">
        {title}
      </p>
      <ul className="mt-2 divide-y divide-border/70">
        {rows.map((row) => (
          <li key={row.label} className="py-2.5">
            <p className="text-xs font-medium text-muted">{row.label}</p>
            <p className="mt-0.5 text-sm font-medium text-teal-dark">
              {row.value}
            </p>
            <p className="mt-0.5 text-xs text-muted">{row.note}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Settings — retention & deletion, backup & recovery and data governance
 * pointers, plus the §15 security acceptance note. Server Component.
 */
export function SettingsPanel() {
  return (
    <Card>
      <CardHeader
        title="Settings"
        description="Retention, backups and data governance."
      />
      <p className="px-5 pt-4 text-xs text-muted">{SETTINGS_SCOPE_NOTE}</p>
      <div className="grid gap-8 px-5 py-4 lg:grid-cols-3">
        <SettingList title="Retention & deletion" rows={RETENTION_SETTINGS} />
        <SettingList title="Backup & recovery" rows={BACKUP_SETTINGS} />
        <SettingList title="Data governance" rows={GOVERNANCE_SETTINGS} />
      </div>
      <div className="mx-5 mb-5 rounded-lg border border-sky/25 bg-sky-soft/70 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-sky">
          Security acceptance
        </p>
        <p className="mt-1.5 text-sm font-medium text-teal-dark">
          {SECURITY_ACCEPTANCE.headline}
        </p>
        <p className="mt-1 text-xs text-muted">{SECURITY_ACCEPTANCE.detail}</p>
      </div>
    </Card>
  );
}
