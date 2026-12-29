/**
 * Learning funnel — household and group pathways side by side. Each pathway
 * renders as ONE clean segmented bar: every segment is the share of the
 * assigned cohort that stopped at that step (dashed = pending sync), with
 * the darkest segment as completion. Steps below carry numerator/denominator
 * as text; pending slices render "—", never zero. No chart libraries.
 */
import { Card, CardHeader } from "@/components/ui";
import { cn } from "cn";
import type { FunnelColumn, FunnelStepValue } from "./metrics";

/** Segment shade per step — lightest (early drop-off) to solid (completed). */
const SEGMENT_SHADE = [
  "bg-primary/15",
  "bg-primary/30",
  "bg-primary/45",
  "bg-primary/65",
  "bg-primary",
];

interface Segment {
  /** Width as a share of the assigned cohort (percent). */
  width: number;
  /** True when the split is unknown (pending sync) — rendered dashed. */
  pending: boolean;
}

/** Attrition segments: drop between consecutive steps; the rest is pending. */
function buildSegments(steps: FunnelStepValue[]): Segment[] {
  const segments: Segment[] = [];
  let known = 0;
  for (let i = 0; i < steps.length; i++) {
    const pct = steps[i].pct;
    if (pct === null) break;
    if (i === steps.length - 1) {
      /* Last step: its level completes the bar. */
      segments.push({ width: pct, pending: false });
      known += pct;
      break;
    }
    const next = steps[i + 1].pct;
    if (next === null) break; // split unknown from here on → dashed remainder
    const width = Math.max(pct - next, 0);
    segments.push({ width, pending: false });
    known += width;
  }
  if (known < 100) segments.push({ width: 100 - known, pending: true });
  return segments;
}

const DASHED_SWATCH = "border border-dashed border-primary/40 bg-transparent";

export function FunnelPanel({ funnel }: { funnel: FunnelColumn[] }) {
  return (
    <Card className="lg:col-span-2">
      <CardHeader
        title="Learning funnel"
        description="Assigned → started → video viewed → questions answered → completed, separated by delivery pathway."
      />
      <div className="grid gap-6 px-5 py-5 md:grid-cols-2">
        {funnel.map((column) => {
          const segments = buildSegments(column.steps);
          const hasPending = segments.some((s) => s.pending);
          /* Rows past the pending cut have no solid segment — dashed swatch. */
          const solidCount = segments.findIndex((s) => s.pending);
          const swatchFor = (i: number) =>
            solidCount === -1 || i < solidCount
              ? SEGMENT_SHADE[Math.min(i, SEGMENT_SHADE.length - 1)]
              : DASHED_SWATCH;
          return (
            <div key={column.key} className="min-w-0">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {column.title}
              </h3>
              <div
                className="mt-3 flex h-2.5 w-full gap-px overflow-hidden rounded-full bg-secondary"
                aria-hidden="true"
              >
                {segments.map((segment, i) => (
                  <div
                    key={i}
                    className={cn(
                      "h-full",
                      SEGMENT_SHADE[Math.min(i, SEGMENT_SHADE.length - 1)],
                      segment.pending &&
                        "border-x border-dashed border-primary/40 bg-transparent",
                    )}
                    style={{ width: `${Math.round(segment.width)}%` }}
                  />
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                Segments show where the pathway loses participants · darkest is
                completion
                {hasPending ? " · dashed is pending sync" : ""}
              </p>
              <ul className="mt-3 flex flex-col gap-2.5">
                {column.steps.map((step, i) => (
                  <li key={step.label} className="flex items-start gap-2">
                    <span
                      className={cn(
                        "mt-1.5 size-2 shrink-0 rounded-full",
                        swatchFor(i),
                      )}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-foreground">
                        {step.label}
                      </span>
                      <span className="block text-[11px] leading-relaxed text-muted-foreground">
                        {step.sublabel}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-primary">
                      {step.value === null ? "—" : step.value}
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        / {step.total === null ? "—" : step.total}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 border-t border-border pt-2.5 text-[11px] leading-relaxed text-muted-foreground">
                {column.note}
              </p>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
