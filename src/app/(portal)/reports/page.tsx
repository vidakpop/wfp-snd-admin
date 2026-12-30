import Link from "next/link";
import {
  Badge,
  Card,
  CardHeader,
  FreshnessNote,
  PageHeader,
} from "@/components/ui";
import { GenerateReportPanel } from "@/components/reports/GenerateReportPanel";
import { LiveExports } from "@/components/reports/LiveExports";
import { DEMO_MODE } from "@/lib/api";
import { ReportCard } from "@/components/reports/ReportCard";
import { DownloadHistoryTable } from "@/components/reports/DownloadHistoryTable";
import {
  AUDIENCE_OPTIONS,
  COMMUNITY_OPTIONS,
  DATA_AS_OF,
  DEVICES_RECEIVED,
  EXPORT_HISTORY,
  FORMAT_OPTIONS,
  PERIOD_OPTIONS,
  PURPOSE_OPTIONS,
  REPORTS,
  SNAPSHOT_ID,
  SNAPSHOT_VERSION,
  getReport,
} from "@/lib/demo/reports";

/**
 * Reports & exports (walkthrough pp. 32–33, admin brief §12).
 * Report catalogue, generate form, export safeguards and the download
 * history / audit table. WFP never logs in: it receives reviewed aggregate
 * exports through agreed channels.
 */
export default function ReportsPage() {
  const historyRows = EXPORT_HISTORY.map((entry) => ({
    ...entry,
    reportTitle: getReport(entry.reportId)?.title ?? entry.reportId,
  }));

  return (
    <>
      <PageHeader
        title="Reports and exports"
        subtitle={
          DEMO_MODE
            ? "Produce WFP-facing summaries and restricted internal extracts with filters, cut-off and data dictionary."
            : "Download the approved workbooks generated live from the programme database."
        }
        actions={
          DEMO_MODE ? (
            <Link
              href="#export-history"
              className="inline-flex items-center rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
            >
              View export log
            </Link>
          ) : null
        }
      />

      {/* Cut-off / freshness strip (walkthrough p. 32) — demo fixtures only */}
      {DEMO_MODE ? (
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <FreshnessNote asOf={DATA_AS_OF} />
          <Badge tone="sky">{DEVICES_RECEIVED} devices received</Badge>
          <Badge tone="gray">No phone/PIN/name in exports</Badge>
          <Badge tone="mint">
            Snapshot {SNAPSHOT_ID} · {SNAPSHOT_VERSION}
          </Badge>
        </div>
      ) : (
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <Badge tone="gray">No phone/PIN/name in exports</Badge>
        </div>
      )}

      {/* Report catalogue — demo fixture cards; hidden in live mode where
          the LiveExports card above is the real workbook source. */}
      {DEMO_MODE ? (
        <Card className="mb-6">
          <CardHeader
            title="Report catalogue"
            description="Seven approved reports. WFP receives reviewed, aggregated exports; detailed extracts are internal and pseudonymous."
          />
          <div className="grid gap-4 px-5 py-5 md:grid-cols-2 xl:grid-cols-3">
            {REPORTS.map((report) => (
              <ReportCard key={report.id} report={report} />
            ))}
          </div>
        </Card>
      ) : null}

      {/* Generate report (walkthrough p. 32) */}
      <Card className="mb-6">
        <CardHeader
          title="Generate report"
          description={
            DEMO_MODE
              ? "Filter by period, community, audience, module, language and version; preview before generating."
              : "Download the approved workbooks generated live from the programme database."
          }
        />
        {!DEMO_MODE ? <LiveExports /> : null}

        {DEMO_MODE ? (
          <GenerateReportPanel
            reports={REPORTS.map((r) => ({
              id: r.id,
              title: r.title,
              scope: r.scope,
              sheets: r.sheets.map((s) => s.name),
            }))}
            options={{
              audiences: AUDIENCE_OPTIONS,
              communities: COMMUNITY_OPTIONS,
              periods: PERIOD_OPTIONS,
              formats: FORMAT_OPTIONS,
              purposes: PURPOSE_OPTIONS,
            }}
            asOf={DATA_AS_OF}
            snapshotId={SNAPSHOT_ID}
            snapshotVersion={SNAPSHOT_VERSION}
          />
        ) : null}
      </Card>

      {/* Export safeguards */}
      <Card className="mb-6">
        <CardHeader
          title="Export safeguards"
          description="Applied automatically to every XLSX and CSV export."
        />
        <dl className="grid gap-x-8 gap-y-4 px-5 py-5 md:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
              WFP delivery
            </dt>
            <dd className="mt-1 text-xs leading-relaxed text-teal-dark">
              WFP has no dashboard access; reviewed aggregate reports are
              delivered by default. Pseudonymous detailed usage exports are for
              authorised internal staff only, with identifiable fields
              excluded.
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
              Small-cell suppression
            </dt>
            <dd className="mt-1 text-xs leading-relaxed text-teal-dark">
              WFP-facing exports mask cells representing fewer than 5
              individuals (shown as “n&lt;5”) per the approved suppression
              policy.
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
              Formula-injection sanitisation
            </dt>
            <dd className="mt-1 text-xs leading-relaxed text-teal-dark">
              Cells beginning with “=”, “+”, “-” or “@” are neutralised on
              export to block spreadsheet formula injection in XLSX and CSV.
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
              Cut-off & audit
            </dt>
            <dd className="mt-1 text-xs leading-relaxed text-teal-dark">
              Every export is labelled “data received through [timestamp]” with
              a snapshot version, is repeatable from the same cut-off, and is
              logged with exporter, filters, purpose, date, contents and
              revision status.
            </dd>
          </div>
        </dl>
      </Card>

      {/* Download history / audit table — demo fixtures; the live export
          audit trail lives in the backend sync/export logs. */}
      {DEMO_MODE ? (
        <div id="export-history" className="scroll-mt-24">
          <Card>
            <CardHeader
              title="Download history"
              description="Every delivered report is logged with creator, cut-off, version and purpose."
            />
            <DownloadHistoryTable entries={historyRows} />
          </Card>
        </div>
      ) : null}
    </>
  );
}
