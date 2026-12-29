import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import type { ReportDef, ReportScope } from "@/lib/demo/reports";

/** Scope chip: WFP-facing aggregate (mint) vs internal/restricted (amber). */
export function ScopeBadge({ scope }: { scope: ReportScope }) {
  return scope === "wfp" ? (
    <Badge tone="mint">WFP-facing aggregate</Badge>
  ) : (
    <Badge tone="amber">Internal — restricted</Badge>
  );
}

/**
 * Catalogue card for one approved report. Links to the preview page where
 * columns, cut-off, snapshot and export buttons live.
 */
export function ReportCard({ report }: { report: ReportDef }) {
  return (
    <Card className="flex h-full flex-col px-5 py-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-sm font-semibold text-teal-dark">{report.title}</h3>
        <ScopeBadge scope={report.scope} />
      </div>
      <p className="mt-2 min-h-10 text-xs leading-relaxed text-muted">
        {report.description}
      </p>
      <p className="mt-3 text-[11px] uppercase tracking-wide text-muted">
        Sheets: {report.sheets.map((s) => s.name).join(" · ")}
      </p>
      <div className="mt-4 flex items-center justify-between gap-2 pt-2">
        <Link
          href={`/reports/${report.id}`}
          className="inline-flex items-center rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
        >
          Preview report
        </Link>
        <span className="text-[11px] text-muted">
          {report.scope === "wfp" ? "Small-cell suppression on" : "Internal staff only"}
        </span>
      </div>
    </Card>
  );
}
