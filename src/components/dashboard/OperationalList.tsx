/**
 * Priority follow-up — operational exceptions with click-through to the
 * owning section (Devices & sync, Course content, IVR tracking, roster
 * imports). Whole rows are links; severity and category are labelled.
 */
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge, Card, CardHeader, EmptyState } from "@/components/ui";
import type { OpsCategory, OpsItem, OpsSeverity } from "@/lib/demo/dashboard";

const SEVERITY_TONE: Record<OpsSeverity, "rose" | "amber" | "sky"> = {
  critical: "rose",
  warning: "amber",
  info: "sky",
};

const SEVERITY_LABEL: Record<OpsSeverity, string> = {
  critical: "Critical",
  warning: "Warning",
  info: "Info",
};

const CATEGORY_LABEL: Record<OpsCategory, string> = {
  sync: "Sync",
  content: "Content",
  ivr: "IVR",
  imports: "Imports",
};

export function OperationalList({ items }: { items: OpsItem[] }) {
  return (
    <Card>
      <CardHeader
        title="Priority follow-up"
        description="Overdue devices, out-of-date content, IVR exceptions and failed batches — click a row to open its section."
        actions={<Badge tone="rose">{items.length} open</Badge>}
      />
      {items.length === 0 ? (
        <EmptyState
          title="No open items"
          description="No exceptions match the current filters."
        />
      ) : (
        <ul>
          {items.map((item) => (
            <li key={item.id} className="border-b border-border last:border-b-0">
              <Link
                href={item.href}
                className="group flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-secondary/50"
              >
                <Badge tone={SEVERITY_TONE[item.severity]}>
                  {SEVERITY_LABEL[item.severity]}
                </Badge>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-foreground group-hover:text-primary">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {item.detail}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1">
                  <Badge tone="mint">{CATEGORY_LABEL[item.category]}</Badge>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {item.stamp}
                  </span>
                </span>
                <ChevronRight
                  className="mt-1 size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
