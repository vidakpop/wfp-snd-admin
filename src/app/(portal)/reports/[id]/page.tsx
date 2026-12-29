import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Badge,
  Card,
  CardHeader,
  EmptyState,
  FreshnessNote,
  PageHeader,
} from "@/components/ui";
import { ExportActions } from "@/components/reports/ExportActions";
import { PreviewSheetTable } from "@/components/reports/PreviewSheetTable";
import { ScopeBadge } from "@/components/reports/ReportCard";
import { DemoFileButton } from "@/components/reports/DemoFileButton";
import { STATUS_TONE } from "@/components/reports/DownloadHistoryTable";
import { DEMO_MODE } from "@/lib/api";
import {
  DATA_AS_OF,
  DEVICES_RECEIVED,
  REPORTS,
  SNAPSHOT_ID,
  SNAPSHOT_VERSION,
  getReport,
  historyForReport,
} from "@/lib/demo/reports";

/**
 * Report preview (walkthrough p. 33): selected-columns preview tables, filter
 * summary, as-of cut-off label, snapshot version and XLSX/CSV generation
 * (demo states). Every delivered report is logged with creator, cut-off,
 * version and purpose.
 */
export function generateStaticParams() {
  return REPORTS.map((report) => ({ id: report.id }));
}

export default async function ReportPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = getReport(id);
  if (!report) notFound();

  // Live mode: the demo preview fixtures must never be presented as real
  // programme data — the live workbook downloads live on /reports.
  if (!DEMO_MODE) {
    return (
      <>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            Reports &amp; exports / Preview
          </p>
          <Link
            href="/reports"
            className="text-xs font-medium text-teal hover:underline"
          >
            Back to reports
          </Link>
        </div>
        <PageHeader
          title="Report preview is not available"
          subtitle="This preview walkthrough is part of the demo catalogue and is served only when the portal is not connected to the API."
        />
        <Card>
          <EmptyState
            title="Use the live exports instead"
            description="Connected deployments download the real WFP and M&E workbooks generated from the programme database on the Reports page."
          />
          <div className="flex justify-center px-5 pb-5">
            <Link
              href="/reports"
              className="inline-flex items-center rounded-lg bg-teal px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-dark"
            >
              Go to live exports
            </Link>
          </div>
        </Card>
      </>
    );
  }

  const isWfp = report.scope === "wfp";
  const history = historyForReport(report.id);

  return (
    <>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">
          Reports &amp; exports / Preview
        </p>
        <Link
          href="/reports"
          className="text-xs font-medium text-teal hover:underline"
        >
          Back to filters
        </Link>
      </div>

      <PageHeader
        title={report.title}
        subtitle={
          isWfp
            ? "Verify what WFP will receive before generating the export. Record each approved export version and audit access."
            : "Internal report preview — pseudonymous codes only; identifiable fields are excluded."
        }
        actions={
          <ExportActions
            fileNameXlsx={report.fileNameXlsx}
            fileNameCsv={report.fileNameCsv}
          />
        }
      />

      {/* Restricted banner for internal reports */}
      {isWfp ? null : (
        <Card className="mb-6 border-amber/40 bg-amber-soft px-5 py-4">
          <p className="text-xs leading-relaxed text-amber">
            Restricted — internal staff only, not for WFP delivery. This
            extract carries pseudonymous codes only; phone, PIN and name fields
            do not exist in it, and raw participant events are never included
            in WFP-facing workbooks.
          </p>
        </Card>
      )}

      {/* Cut-off / snapshot strip (walkthrough p. 33) */}
      <Card className="mb-6 px-5 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <ScopeBadge scope={report.scope} />
          <Badge tone="sky">{DEVICES_RECEIVED} devices received</Badge>
          <Badge tone="gray">
            {isWfp
              ? "No phone, PIN, name or raw participant events"
              : "No phone/PIN/name"}
          </Badge>
          <Badge tone="mint">
            Snapshot {SNAPSHOT_ID} · {SNAPSHOT_VERSION}
          </Badge>
        </div>
        <div className="mt-3 space-y-1">
          <FreshnessNote asOf={DATA_AS_OF} />
          <p className="text-xs text-muted">
            {isWfp ? "Aggregate only" : "Pseudonymous codes only"} · repeatable
            export from this cut-off · revised reports are versioned
            separately.
          </p>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Selected-columns preview */}
        <div className="space-y-6 xl:col-span-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">
            Selected columns preview
          </h2>
          {report.sheets.map((sheet) => (
            <PreviewSheetTable key={sheet.name} sheet={sheet} />
          ))}
        </div>

        {/* Filter summary, notes and export history */}
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Filters applied"
              description="Exports inherit these filters."
            />
            <dl className="divide-y divide-border/70">
              {[
                ["Period (event date)", report.filters.period],
                ["Community", report.filters.community],
                ["Audience", report.filters.audience],
                ["Module", report.filters.module],
                ["Language", report.filters.language],
                ["Content version", report.filters.version],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-baseline justify-between gap-4 px-5 py-2.5"
                >
                  <dt className="text-xs text-muted">{label}</dt>
                  <dd className="text-right text-xs font-medium text-teal-dark">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card>
            <CardHeader title="Notes & safeguards" />
            <ul className="space-y-2 px-5 py-4">
              {report.notes.map((note) => (
                <li key={note} className="text-xs leading-relaxed text-muted">
                  {note}
                </li>
              ))}
              <li className="text-xs leading-relaxed text-muted">
                {isWfp
                  ? "Small-cell suppression: cells representing fewer than 5 individuals are masked (“n&lt;5”) in WFP-facing exports per the approved policy."
                  : "This report is internal; WFP receives only reviewed aggregate exports."}
              </li>
              <li className="text-xs leading-relaxed text-muted">
                Formula-injection sanitisation: cells beginning with “=”, “+”,
                “-” or “@” are neutralised in XLSX and CSV exports.
              </li>
            </ul>
          </Card>

          <Card>
            <CardHeader
              title="Export history"
              description="Logged with creator, cut-off, version and purpose."
            />
            {history.length === 0 ? (
              <EmptyState
                title="No exports of this report yet"
                description="Generated exports appear here with exporter, filters, purpose and snapshot version."
              />
            ) : (
              <ul>
                {history.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 px-5 py-3 last:border-b-0"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-teal-dark">
                        {entry.id} · {entry.exportedAt}
                      </p>
                      <p className="text-[11px] text-muted">
                        {entry.fileType} · snapshot {entry.snapshotVersion} ·{" "}
                        {entry.exportedBy} ({entry.role})
                      </p>
                      <p className="text-[11px] text-muted">
                        {entry.filtersUsed}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge tone={STATUS_TONE[entry.status]}>
                        {entry.status}
                      </Badge>
                      <DemoFileButton file={entry.file} label="Download report" />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
