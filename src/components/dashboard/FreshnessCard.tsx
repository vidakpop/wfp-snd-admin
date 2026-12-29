/**
 * Data freshness — as-of EAT timestamp, devices received vs expected, stale
 * devices, last successful sync and late-arrival status (admin brief §02:
 * "pending or unknown is not zero" and stale ≠ lost).
 */
import type { ReactNode } from "react";
import { Badge, Card, CardHeader, FreshnessNote } from "@/components/ui";
import type { FreshnessSummary } from "./metrics";

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
        {children}
      </p>
    </div>
  );
}

export function FreshnessCard({
  freshness,
  windowLabel,
}: {
  freshness: FreshnessSummary;
  windowLabel: string;
}) {
  return (
    <Card>
      <CardHeader
        title="Data freshness"
        description="The server reports only data actually received — never presumed live activity."
      />
      <div className="flex flex-col gap-4 px-5 py-5">
        <FreshnessNote asOf={freshness.asOf} />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Fact label={`Devices received · ${windowLabel}`}>
            {freshness.received === null
              ? "—"
              : `${freshness.received} / ${freshness.expected}`}
          </Fact>
          <Fact label="Stale devices">
            {freshness.stale === 0 ? (
              "None"
            ) : (
              <span className="flex items-center gap-2">
                {freshness.stale}
                <Badge tone="rose">Data incomplete</Badge>
              </span>
            )}
          </Fact>
          <Fact label="Last successful sync">{freshness.lastSyncNote}</Fact>
          <Fact label="Late-arrival status">
            {freshness.staleCommunities.length === 0
              ? "None — coverage complete for the window"
              : `Possible from ${freshness.staleCommunities.join(", ")} — rerun reports when late events arrive`}
          </Fact>
        </div>
      </div>
    </Card>
  );
}
