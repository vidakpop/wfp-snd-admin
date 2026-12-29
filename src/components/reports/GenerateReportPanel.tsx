"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, FilterSelect } from "@/components/ui";
import type { ReportScope } from "@/lib/demo/reports";

/** Minimal per-report shape passed from the server page (keeps client JS small). */
export interface PanelReport {
  id: string;
  title: string;
  scope: ReportScope;
  sheets: string[];
}

export interface PanelOptions {
  audiences: readonly string[];
  communities: readonly string[];
  periods: readonly string[];
  formats: readonly string[];
  purposes: readonly string[];
}

type GenerateState = "idle" | "generating" | "logged";

/**
 * "Generate report" form (walkthrough p. 32). Preview navigates to the real
 * report preview page; generation is simulated in demo mode — the button
 * states and audit note show exactly what production records.
 */
export function GenerateReportPanel({
  reports,
  options,
  asOf,
  snapshotId,
  snapshotVersion,
}: {
  reports: PanelReport[];
  options: PanelOptions;
  asOf: string;
  snapshotId: string;
  snapshotVersion: string;
}) {
  const router = useRouter();
  const [reportTitle, setReportTitle] = useState(reports[0].title);
  const [audience, setAudience] = useState(options.audiences[0]);
  const [community, setCommunity] = useState(options.communities[0]);
  const [period, setPeriod] = useState(options.periods[0]);
  const [format, setFormat] = useState(options.formats[0]);
  const [purpose, setPurpose] = useState(options.purposes[0]);
  const [includedSheets, setIncludedSheets] = useState<string[]>(
    reports[0].sheets,
  );
  const [generateState, setGenerateState] = useState<GenerateState>("idle");

  const report = reports.find((r) => r.title === reportTitle) ?? reports[0];
  const restrictedBlocked =
    report.scope === "internal" && audience !== options.audiences[1];

  const resetGenerate = () => setGenerateState("idle");

  const pickReport = (title: string) => {
    setReportTitle(title);
    const next = reports.find((r) => r.title === title);
    if (next) setIncludedSheets(next.sheets);
    resetGenerate();
  };

  const toggleSheet = (sheet: string, checked: boolean) => {
    setIncludedSheets((prev) =>
      checked
        ? [...prev, sheet]
        : prev.filter((s) => s !== sheet),
    );
    resetGenerate();
  };

  const generate = () => {
    setGenerateState("generating");
    window.setTimeout(() => setGenerateState("logged"), 900);
  };

  return (
    <div className="grid gap-6 px-5 py-5 lg:grid-cols-2">
      {/* Filters */}
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <FilterSelect
            label="Report"
            options={reports.map((r) => r.title)}
            value={reportTitle}
            onChange={pickReport}
          />
          <FilterSelect
            label="Report audience *"
            options={[...options.audiences]}
            value={audience}
            onChange={(v) => {
              setAudience(v);
              resetGenerate();
            }}
          />
          <FilterSelect
            label="Community / audience"
            options={[...options.communities]}
            value={community}
            onChange={(v) => {
              setCommunity(v);
              resetGenerate();
            }}
          />
          <FilterSelect
            label="Period (event date) *"
            options={[...options.periods]}
            value={period}
            onChange={(v) => {
              setPeriod(v);
              resetGenerate();
            }}
          />
          <FilterSelect
            label="Format"
            options={[...options.formats]}
            value={format}
            onChange={(v) => {
              setFormat(v);
              resetGenerate();
            }}
          />
          <FilterSelect
            label="Purpose (audit)"
            options={[...options.purposes]}
            value={purpose}
            onChange={(v) => {
              setPurpose(v);
              resetGenerate();
            }}
          />
        </div>

        {audience === options.audiences[1] ? (
          <p className="rounded-lg bg-sky-soft px-3 py-2 text-xs text-sky">
            Internal detailed export: pseudonymous codes only for authorised
            staff; identifiable fields (phone, PIN, name) are excluded by the
            server, not just hidden here.
          </p>
        ) : null}

        {restrictedBlocked ? (
          <p className="rounded-lg bg-amber-soft px-3 py-2 text-xs text-amber">
            {report.title} is restricted to internal staff — a WFP-facing
            aggregate audience is not available for it. Switch the audience to
            “{options.audiences[1]}” or choose a WFP-facing report.
          </p>
        ) : null}
      </div>

      {/* Sheets + actions */}
      <div className="space-y-4">
        <fieldset className="rounded-lg border border-border px-4 py-3">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-muted">
            Include sheets
          </legend>
          <ul className="mt-1 space-y-2">
            {report.sheets.map((sheet) => (
              <li key={sheet} className="flex items-center gap-2">
                <label className="flex items-center gap-2 text-sm text-teal-dark">
                  <input
                    type="checkbox"
                    checked={includedSheets.includes(sheet)}
                    onChange={(e) => toggleSheet(sheet, e.target.checked)}
                    className="h-4 w-4 accent-teal"
                  />
                  {sheet}
                </label>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] text-muted">
            Raw participant events are only available in internal reports —
            never in a WFP-facing workbook.
          </p>
        </fieldset>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="secondary"
            onClick={() => router.push(`/reports/${report.id}`)}
          >
            Preview report
          </Button>
          <Button
            onClick={generate}
            disabled={
              generateState !== "idle" ||
              restrictedBlocked ||
              includedSheets.length === 0
            }
          >
            {generateState === "generating" ? "Generating…" : "Generate export"}
          </Button>
        </div>

        <div aria-live="polite">
          {generateState === "logged" ? (
            <div className="rounded-lg bg-mint px-3 py-2 text-xs text-teal-dark">
              <p className="font-medium">Export logged (demo)</p>
              <p className="mt-1">
                In production this generates a {format === options.formats[0]
                  ? "versioned XLSX workbook with a metadata tab"
                  : "UTF-8 CSV extract"}{" "}
                from snapshot {snapshotId} ({snapshotVersion}), data received
                through {asOf} EAT, and the audit trail records exporter,
                filters, purpose, contents and snapshot version. Demo mode
                produces no file.
              </p>
            </div>
          ) : (
            <p className="text-[11px] text-muted">
              Internal staff only. Every export is logged with creator, cut-off,
              version and purpose.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
