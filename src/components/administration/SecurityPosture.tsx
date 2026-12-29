import { Badge, Card, CardHeader } from "@/components/ui";
import {
  SECURITY_POSTURE,
  SECURITY_POSTURE_NOTES,
} from "@/lib/demo/administration";

/**
 * Security posture — walkthrough status chips (Audit, Role enforcement,
 * Separation, Alerts …) plus the WFP access boundary. Server Component.
 */
export function SecurityPosture() {
  return (
    <Card>
      <CardHeader
        title="Security posture"
        description="Safeguards protecting participant data and portal access."
      />
      <div className="grid gap-3 px-5 py-4 sm:grid-cols-2 lg:grid-cols-3">
        {SECURITY_POSTURE.map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between gap-3 rounded-lg border border-border bg-offwhite px-3 py-2"
          >
            <span className="text-xs font-medium text-teal-dark">
              {item.label}
            </span>
            <Badge tone={item.value === "Enabled" ? "mint" : "gray"}>
              {item.value}
            </Badge>
          </div>
        ))}
      </div>
      <ul className="space-y-1 border-t border-border/70 px-5 py-3">
        {SECURITY_POSTURE_NOTES.map((note) => (
          <li key={note} className="text-xs text-muted">
            • {note}
          </li>
        ))}
      </ul>
    </Card>
  );
}
