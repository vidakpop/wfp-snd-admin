"use client";

/**
 * Demo-registry record card — the fetch-failure fallback for detail pages.
 * When a live detail fetch fails, the page still shows the demo registry's
 * record for the same code (honest chip: "Demo data"), never a blank hole
 * and never fabricated live values. Returns null when the demo registry
 * has no such code, in which case the error panel stands alone.
 */
import { Card, CardHeader } from "@/components/ui";

export interface DemoRecordRow {
  label: string;
  value: string;
}

export function DemoRecordFallback({
  code,
  title,
  rows,
  note,
}: {
  code: string;
  /** Registry section name, e.g. "device". */
  title: string;
  rows: DemoRecordRow[];
  note?: string;
}) {
  if (rows.length === 0) return null;
  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader
        title={`Demo registry record · ${title} ${code}`}
        description="The live fetch failed, so the deterministic demo registry record for this code is shown instead — it is not live programme data."
      />
      <dl className="divide-y divide-border/70">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-2.5"
          >
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              {row.label}
            </dt>
            <dd className="text-right text-sm text-teal-dark">{row.value}</dd>
          </div>
        ))}
      </dl>
      <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
        {note ??
          "The full demo profile (sync history, sessions, learning records) renders in demo mode, when no API base is configured."}
      </p>
    </Card>
  );
}
