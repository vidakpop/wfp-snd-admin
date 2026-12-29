/**
 * Learning funnel — household and group pathways side by side, each step
 * shown as numerator/denominator with a plain-div bar (no chart libraries).
 * Pending slices render "—", never zero.
 */
import { Card, CardHeader } from "@/components/ui";
import type { FunnelColumn } from "./metrics";

export function FunnelPanel({ funnel }: { funnel: FunnelColumn[] }) {
  return (
    <Card className="lg:col-span-2">
      <CardHeader
        title="Learning funnel"
        description="Assigned → started → video viewed → questions answered → completed, separated by delivery pathway."
      />
      <div className="grid gap-6 px-5 py-5 md:grid-cols-2">
        {funnel.map((column) => (
          <div key={column.key}>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-teal-dark">
              {column.title}
            </h3>
            <ul className="mt-3 space-y-3">
              {column.steps.map((step) => (
                <li key={step.label}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-teal-dark">
                      {step.label}
                    </span>
                    <span className="text-sm font-semibold text-teal">
                      {step.value === null ? "—" : step.value}
                      <span className="font-normal text-muted">
                        {" "}
                        / {step.total === null ? "—" : step.total}
                      </span>
                    </span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-mint" aria-hidden="true">
                    {step.pct === null ? null : (
                      <div
                        className="h-2 rounded-full bg-teal"
                        style={{ width: `${Math.round(step.pct)}%` }}
                      />
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-muted">{step.sublabel}</p>
                </li>
              ))}
            </ul>
            <p className="mt-3 border-t border-border/70 pt-2 text-[11px] text-muted">
              {column.note}
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}
