/**
 * Severity and status chips — shared by the alert list and detail screens.
 * Severity: red = rose tone, amber = amber tone (per §13 thresholds).
 * Status: open = sky, acknowledged = mint, resolved = teal.
 */
import { Badge } from "@/components/ui";
import type { AlertSeverity, AlertStatus } from "@/lib/demo/alerts";

export function SeverityBadge({ severity }: { severity: AlertSeverity }) {
  return severity === "red" ? (
    <Badge tone="rose">Red</Badge>
  ) : (
    <Badge tone="amber">Amber</Badge>
  );
}

export function StatusBadge({ status }: { status: AlertStatus }) {
  if (status === "open") return <Badge tone="sky">Open</Badge>;
  if (status === "acknowledged") return <Badge tone="mint">Acknowledged</Badge>;
  return <Badge tone="teal">Resolved</Badge>;
}
