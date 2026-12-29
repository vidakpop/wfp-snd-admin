"use client";

/**
 * Bulk participant upload — four-step wizard (walkthrough screen 08):
 * 1 Template download → 2 Upload CSV/XLSX (visual, demo) → 3 Validate with
 * row-level errors + downloadable corrections → 4 Preview & explicit dry-run
 * confirm → transactional import summary, plus retained import history with
 * rejection reasons. The demo commit is a pure upsert-by-code transaction:
 * re-importing the same file creates zero duplicates.
 */
import Link from "next/link";
import { useMemo, useState, type ChangeEvent, type ReactNode } from "react";
import { DEMO_MODE, bulkParticipants, type BulkImportResult } from "@/lib/api";
import { Badge, Button, Card, CardHeader, EmptyState } from "@/components/ui";
import { LinkButton } from "@/components/participants/LinkButton";
import { downloadText } from "@/components/participants/download";
import {
  applyImport,
  buildCorrectionsCsv,
  buildHistoryEntry,
  buildTemplateCsv,
  DEMO_ROSTER_FILE,
  DEMO_ROSTER_ROWS,
  parseRosterCsv,
  validateRoster,
  type ImportHistoryEntry,
  type ImportOutcome,
  type Participant,
  type RosterRow,
  type RowValidation,
} from "@/lib/demo/participants";

const STEPS = ["Template download", "Upload CSV / XLSX", "Validate", "Confirm"] as const;

/** Live-mode hint under the confirm button. */
function csvTextNote(fileName: string): ReactNode {
  if (fileName.toLowerCase().endsWith(".xlsx")) {
    return (
      <p className="max-w-md text-right text-xs text-muted">
        XLSX contents are not parsed client-side — save the workbook as CSV
        and re-upload for a live import.
      </p>
    );
  }
  return null;
}

interface RosterSummary {
  validCount: number;
  flagCount: number;
  errorCount: number;
  newCount: number;
  updateCount: number;
}

function summarize(
  validations: readonly RowValidation[],
  registeredCodes: ReadonlySet<string>,
): RosterSummary {
  let validCount = 0;
  let flagCount = 0;
  let errorCount = 0;
  let newCount = 0;
  let updateCount = 0;
  for (const v of validations) {
    if (v.result === "error") {
      errorCount += 1;
      continue;
    }
    validCount += 1;
    if (v.result === "flag") flagCount += 1;
    if (registeredCodes.has(v.row.participantCode.trim())) updateCount += 1;
    else newCount += 1;
  }
  return { validCount, flagCount, errorCount, newCount, updateCount };
}

export function BulkUploadWizard({
  participants,
  initialHistory,
}: {
  participants: Participant[];
  initialHistory: ImportHistoryEntry[];
}) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [fileName, setFileName] = useState<string | null>(null);
  const [rowCount, setRowCount] = useState(0);
  const [demoFallback, setDemoFallback] = useState(false);
  const [rows, setRows] = useState<RosterRow[] | null>(null);
  const [validations, setValidations] = useState<RowValidation[] | null>(null);
  const [parseNote, setParseNote] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<ImportOutcome | null>(null);
  const [committed, setCommitted] = useState(false);
  const [csvText, setCsvText] = useState<string | null>(null);
  const [serverResult, setServerResult] = useState<BulkImportResult | null>(null);
  const [commitBusy, setCommitBusy] = useState(false);
  const [commitError, setCommitError] = useState<string | null>(null);
  const [history, setHistory] = useState<ImportHistoryEntry[]>(initialHistory);
  const [registeredCodes, setRegisteredCodes] = useState<ReadonlySet<string>>(
    () => new Set(participants.map((p) => p.code)),
  );

  const summary = useMemo(
    () => (validations ? summarize(validations, registeredCodes) : null),
    [validations, registeredCodes],
  );

  const loadRoster = (loadedRows: RosterRow[], name: string, fallback: boolean, note: string | null) => {
    setRows(loadedRows);
    setFileName(name);
    setRowCount(loadedRows.length);
    setDemoFallback(fallback);
    setParseNote(note);
    setValidations(validateRoster(loadedRows, registeredCodes));
    setCommitted(false);
    setOutcome(null);
    setStep(3);
  };

  const handleFile = async (file: File) => {
    if (file.name.toLowerCase().endsWith(".csv")) {
      const text = await file.text();
      setCsvText(text);
      const parsed = parseRosterCsv(text);
      if (parsed.length === 0) {
        setParseNote(
          "Template mismatch — the file is missing the required participant_code column. Download the template and use its column headers.",
        );
        return;
      }
      loadRoster(parsed, file.name, false, null);
      return;
    }
    setCsvText(null);
    loadRoster(
      [...DEMO_ROSTER_ROWS],
      file.name,
      true,
      `${file.name} received — the demo validator runs against the bundled approved sample (${DEMO_ROSTER_ROWS.length} rows) because XLSX contents are not parsed client-side.`,
    );
  };

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
    e.target.value = "";
  };

  const useDemoRoster = () => {
    setCsvText(null);
    loadRoster([...DEMO_ROSTER_ROWS], DEMO_ROSTER_FILE, true, null);
  };

  const commit = async () => {
    if (!validations) return;
    if (!DEMO_MODE && csvText !== null) {
      setCommitBusy(true);
      setCommitError(null);
      try {
        const result = await bulkParticipants(csvText);
        setServerResult(result);
        setCommitted(true);
        setStep(4);
      } catch (cause) {
        setCommitError(
          (cause as { detail?: string | null }).detail
            ?? (cause instanceof Error ? cause.message : "The import failed."),
        );
      } finally {
        setCommitBusy(false);
      }
      return;
    }
    if (!DEMO_MODE && csvText === null) {
      setCommitError(
        "The original CSV text is unavailable — re-upload the CSV file. XLSX files: save as CSV first.",
      );
      return;
    }
    const result = applyImport(validations, registeredCodes);
    setOutcome(result);
    setRegisteredCodes(
      new Set([...registeredCodes, ...result.committedCodes]),
    );
    setHistory((prev) => [
      buildHistoryEntry(result, fileName ?? "roster.csv"),
      ...prev,
    ]);
    setCommitted(true);
  };

  const revalidateSameFile = () => {
    if (!rows) return;
    setValidations(validateRoster(rows, registeredCodes));
    setCommitted(false);
    setOutcome(null);
    setStep(3);
  };

  const resetWizard = () => {
    setStep(1);
    setFileName(null);
    setRowCount(0);
    setDemoFallback(false);
    setRows(null);
    setValidations(null);
    setParseNote(null);
    setOutcome(null);
    setCommitted(false);
  };

  return (
    <div className="space-y-4">
      <StepIndicator step={step} committed={committed} />

      {step === 1 ? <TemplateStep onContinue={() => setStep(2)} /> : null}
      {step === 2 ? (
        <UploadStep
          fileName={fileName}
          rowCount={rowCount}
          demoFallback={demoFallback}
          parseNote={parseNote}
          onFileChange={onFileChange}
          onUseDemo={useDemoRoster}
          onBack={() => setStep(1)}
        />
      ) : null}
      {step === 3 && validations && summary ? (
        <ValidateStep
          validations={validations}
          summary={summary}
          fileName={fileName ?? "roster.csv"}
          onBack={() => setStep(2)}
          onContinue={() => setStep(4)}
        />
      ) : null}
      {step === 4 && validations && summary ? (
        <ConfirmStep
          serverResult={serverResult}
          commitBusy={commitBusy}
          commitError={commitError}
          summary={summary}
          validations={validations}
          fileName={fileName ?? "roster.csv"}
          committed={committed}
          outcome={outcome}
          onCommit={commit}
          onRevalidate={revalidateSameFile}
          onRestart={resetWizard}
        />
      ) : null}

      <ImportHistory history={history} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Step indicator                                                       */
/* ------------------------------------------------------------------ */

function StepIndicator({ step, committed }: { step: number; committed: boolean }) {
  const activeIndex = committed ? 4 : step;
  return (
    <ol className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-white px-4 py-3">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const isActive = n === activeIndex;
        const isDone = n < activeIndex;
        return (
          <li key={label} className="flex items-center gap-2" aria-current={isActive ? "step" : undefined}>
            <span
              className={`grid h-6 w-6 place-items-center rounded-full text-xs font-semibold ${
                isActive
                  ? "bg-teal text-white"
                  : isDone
                    ? "bg-mint text-teal"
                    : "bg-offwhite text-muted"
              }`}
            >
              {n}
            </span>
            <span
              className={`text-sm ${isActive ? "font-semibold text-teal-dark" : isDone ? "font-medium text-teal" : "text-muted"}`}
            >
              {label}
              {isDone ? <span className="sr-only"> (done)</span> : null}
            </span>
            {n < STEPS.length ? (
              <span aria-hidden="true" className="mx-1 text-border">—</span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

/* ------------------------------------------------------------------ */
/* Step 1 — template                                                    */
/* ------------------------------------------------------------------ */

function TemplateStep({ onContinue }: { onContinue: () => void }) {
  return (
    <Card>
      <CardHeader
        title="Template"
        description="Required participant code, community, group, audience, language and status — IDs are validated against configuration"
        actions={
          <Button
            variant="primary"
            onClick={() =>
              downloadText("participant_upload_template.csv", buildTemplateCsv())
            }
          >
            Download template
          </Button>
        }
      />
      <div className="grid gap-x-6 gap-y-4 px-5 py-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Required columns</p>
          <ul className="mt-1.5 space-y-1 text-sm text-teal-dark">
            <li>participant_code — opaque stable ID (or generated at import)</li>
            <li>community — configured community name</li>
            <li>group — configured group ID</li>
            <li>audience — MIL, HUSBAND or PBW</li>
            <li>language — en, sw, samburu, turkana or maasai</li>
            <li>status — active or inactive</li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Optional / prohibited</p>
          <ul className="mt-1.5 space-y-1 text-sm text-teal-dark">
            <li>ivr_phone — participant-approved; stored masked, consent recorded separately</li>
            <li>internal_reference — approved internal reference (codes only, no personal names)</li>
            <li className="text-rose">pin — prohibited. No PIN in donor exports; credentials are provisioned separately after commit</li>
          </ul>
        </div>
      </div>
      <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
        Duplicate IDs, invalid audience or language, and unknown groups produce
        row-level errors at validation. Shared household phone numbers are
        flagged for verification, never auto-rejected.
      </p>
      <div className="flex justify-end border-t border-border/70 px-5 py-4">
        <Button variant="primary" onClick={onContinue}>
          Continue to upload
        </Button>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Step 2 — upload (visual, demo)                                      */
/* ------------------------------------------------------------------ */

function UploadStep({
  fileName,
  rowCount,
  demoFallback,
  parseNote,
  onFileChange,
  onUseDemo,
  onBack,
}: {
  fileName: string | null;
  rowCount: number;
  demoFallback: boolean;
  parseNote: string | null;
  onFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onUseDemo: () => void;
  onBack: () => void;
}) {
  return (
    <Card>
      <CardHeader
        title="Upload CSV / XLSX"
        description="Pick the approved roster file — validation runs before anything is written"
        actions={
          <Button variant="secondary" onClick={onUseDemo}>
            Use demo roster ({DEMO_ROSTER_FILE})
          </Button>
        }
      />
      <div className="px-5 py-4">
        <label
          htmlFor="roster-file"
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-mint-soft/40 px-6 py-10 text-center transition-colors hover:border-teal"
        >
          <span className="text-sm font-semibold text-teal-dark">
            Drop a CSV / XLSX roster here, or browse
          </span>
          <span className="max-w-md text-xs text-muted">
            Demo: CSV files are parsed and validated row by row; XLSX (binary)
            picks run against the bundled approved sample of 20 rows. No
            records are written before you confirm.
          </span>
        </label>
        <input
          id="roster-file"
          type="file"
          accept=".csv,.xlsx"
          className="hidden"
          onChange={onFileChange}
        />
        {parseNote ? (
          <p className="mt-3 rounded-lg bg-amber-soft px-3 py-2 text-xs text-amber">
            {parseNote}
          </p>
        ) : null}
        {fileName ? (
          <p className="mt-3 text-sm text-teal-dark">
            File received: <span className="font-medium">{fileName}</span> ·{" "}
            {rowCount} rows
            {demoFallback ? " (demo sample)" : ""}
          </p>
        ) : null}
      </div>
      <div className="flex justify-between border-t border-border/70 px-5 py-4">
        <Button variant="ghost" onClick={onBack}>
          Back
        </Button>
        <p className="self-center text-xs text-muted">
          Download template first if the column headers are unknown.
        </p>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Step 3 — validation results                                          */
/* ------------------------------------------------------------------ */

function ValidateStep({
  validations,
  summary,
  fileName,
  onBack,
  onContinue,
}: {
  validations: RowValidation[];
  summary: RosterSummary;
  fileName: string;
  onBack: () => void;
  onContinue: () => void;
}) {
  const hasErrors = summary.errorCount > 0;
  return (
    <Card>
      <CardHeader
        title="Validation detail"
        description={`File received: ${fileName} · ${validations.length} rows`}
        actions={
          <Button
            variant="secondary"
            onClick={() =>
              downloadText(
                "roster_corrections.csv",
                buildCorrectionsCsv(validations),
              )
            }
          >
            Download corrections
          </Button>
        }
      />
      <div
        className={`mx-5 mt-4 rounded-lg px-4 py-3 text-sm ${
          hasErrors ? "bg-amber-soft text-amber" : "bg-mint text-teal"
        }`}
        role="status"
      >
        {hasErrors
          ? `${summary.validCount} rows valid • ${summary.errorCount} errors. Correct the errors, or explicitly confirm the permitted partial import at the next step.`
          : `All ${summary.validCount} rows valid — continue to the preview.`}{" "}
        <span className="text-xs">
          ({summary.newCount} new · {summary.updateCount} update candidates
          {summary.flagCount > 0 ? ` · ${summary.flagCount} flagged shared phone` : ""})
        </span>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[860px]">
          <thead className="table-head">
            <tr>
              <th scope="col" className="px-4 py-2.5 text-left">Row</th>
              <th scope="col" className="px-4 py-2.5 text-left">Code</th>
              <th scope="col" className="px-4 py-2.5 text-left">Community</th>
              <th scope="col" className="px-4 py-2.5 text-left">Group</th>
              <th scope="col" className="px-4 py-2.5 text-left">Result</th>
              <th scope="col" className="px-4 py-2.5 text-left">Detail</th>
            </tr>
          </thead>
          <tbody>
            {validations.map((v) => (
              <tr key={v.row.row} className="table-row">
                <td className="table-cell text-muted">{v.row.row}</td>
                <td className="table-cell whitespace-nowrap font-medium">{v.row.participantCode}</td>
                <td className="table-cell whitespace-nowrap">{v.row.community}</td>
                <td className="table-cell whitespace-nowrap text-muted">{v.row.groupId}</td>
                <td className="table-cell">
                  {v.result === "valid" ? (
                    <Badge tone="mint">Valid</Badge>
                  ) : v.result === "flag" ? (
                    <Badge tone="amber">Flagged</Badge>
                  ) : (
                    <Badge tone="rose">Error</Badge>
                  )}
                </td>
                <td className="table-cell">
                  <p className="font-medium">{v.category}</p>
                  <p className="text-xs text-muted">{v.detail}</p>
                  {v.suggestion ? (
                    <p className="text-xs text-teal">Fix: {v.suggestion}</p>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex justify-between border-t border-border/70 px-5 py-4">
        <Button variant="ghost" onClick={onBack}>
          Back
        </Button>
        <Button
          variant="primary"
          onClick={onContinue}
          disabled={summary.validCount === 0}
        >
          Continue to preview
          {summary.validCount === 0
            ? " (no valid rows)"
            : ` (${summary.validCount} valid rows)`}
        </Button>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Step 4 — dry-run preview, explicit confirm, transactional summary   */
/* ------------------------------------------------------------------ */

function ConfirmStep({
  serverResult,
  commitBusy,
  commitError,
  summary,
  validations,
  fileName,
  committed,
  outcome,
  onCommit,
  onRevalidate,
  onRestart,
}: {
  summary: RosterSummary;
  validations: RowValidation[];
  fileName: string;
  committed: boolean;
  outcome: ImportOutcome | null;
  serverResult: BulkImportResult | null;
  commitBusy: boolean;
  commitError: string | null;
  onCommit: () => void;
  onRevalidate: () => void;
  onRestart: () => void;
}) {
  const rejected = validations.filter((v) => v.result === "error");

  if (!committed || (!outcome && !serverResult)) {
    return (
      <Card>
        <CardHeader
          title="Review preview & commit roster"
          description="Explicit dry run — nothing is written until you confirm"
        />
        <div className="space-y-4 px-5 py-4">
          <div className="flex flex-wrap gap-2">
            <Badge tone="mint">Would create {summary.newCount} new</Badge>
            <Badge tone="sky">Would update {summary.updateCount} existing</Badge>
            {summary.flagCount > 0 ? (
              <Badge tone="amber">{summary.flagCount} flagged shared phone</Badge>
            ) : null}
            <Badge tone="rose">Would reject {summary.errorCount}</Badge>
          </div>
          <p className="text-xs text-muted">
            Dry run on <span className="font-medium text-teal-dark">{fileName}</span>{" "}
            ({validations.length} rows). Valid records are imported only after
            you confirm. The import is transactional — all valid rows commit
            together or none do. Participant codes are upsert keys: importing
            the same file again updates in place and creates zero duplicates.
            The committed roster publishes to assigned devices at the next
            sync (affected cohort records only).
          </p>
          {rejected.length > 0 ? (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Rows that will be rejected
              </p>
              <ul className="mt-1.5 space-y-1 text-sm">
                {rejected.map((v) => (
                  <li key={`reject-${v.row.row}`} className="text-teal-dark">
                    <span className="font-medium">Row {v.row.row}</span>{" "}
                    ({v.row.participantCode}) —{" "}
                    <span className="text-rose">{v.category}</span>
                    <span className="text-muted"> · {v.detail}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-amber">
                Confirming imports the {summary.validCount} valid rows only —
                this is the permitted partial import and it is recorded as such
                in the import history.
              </p>
            </div>
          ) : null}
        </div>
        <div className="flex justify-between border-t border-border/70 px-5 py-4">
          <p className="self-center text-xs text-muted">
            No records written before confirmation.
          </p>
          <span className="flex flex-col items-end gap-2">
          {commitError ? (
            <p role="alert" className="max-w-md text-right text-xs font-medium text-warning">
              {commitError}
            </p>
          ) : null}
          {!DEMO_MODE && csvTextNote(fileName)}
          <Button variant="primary" onClick={() => void onCommit()} disabled={commitBusy}>
            {commitBusy
              ? "Importing…"
              : summary.errorCount > 0
                ? `Confirm import — valid rows only (${summary.validCount})`
                : `Confirm import (${summary.validCount} rows)`}
          </Button>
          </span>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader
        title="Import committed"
        description={
          serverResult
            ? `${serverResult.created_count} row${serverResult.created_count === 1 ? "" : "s"} written · ${serverResult.error_count} rejected`
            : `${outcome?.importId} · ${outcome?.committedAt} (EAT)`
        }
        actions={<Badge tone="mint">Committed</Badge>}
      />
      <div className="space-y-4 px-5 py-4">
        <p className="text-sm text-teal-dark">
          {serverResult ? (
            <>
              <span className="font-semibold">
                {serverResult.created_count} row
                {serverResult.created_count === 1 ? "" : "s"}
              </span>{" "}
              written · {serverResult.error_count} rejected ·{" "}
              <span className="font-semibold">0 duplicates created</span>.
            </>
          ) : (
            <>
              <span className="font-semibold">{outcome?.committed} records</span>{" "}
              written in one transaction · {outcome?.newCount} new ·{" "}
              {outcome?.updateCount} updated · {outcome?.rejected.length} rejected ·{" "}
              <span className="font-semibold">0 duplicates created</span>
              {outcome?.flaggedCount ?? 0 > 0
                ? ` · ${outcome?.flaggedCount} flagged shared phone carried through`
                : ""}
              .
            </>
          )}
        </p>
        {serverResult ? (
          serverResult.error_count > 0 ? (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Rejection reasons
              </p>
              <ul className="mt-1.5 space-y-1 text-sm">
                {serverResult.rows
                  .filter((r) => r.status === "error")
                  .map((r) => (
                    <li key={`reason-${r.row}`} className="text-teal-dark">
                      Row {r.row} ({r.code ?? "—"}) —{" "}
                      <span className="text-rose">{r.error}</span>
                    </li>
                  ))}
              </ul>
            </div>
          ) : null
        ) : outcome && outcome.rejected.length > 0 ? (
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Rejection reasons
            </p>
            <ul className="mt-1.5 space-y-1 text-sm">
              {outcome.rejected.map((r) => (
                <li key={`reason-${r.row}`} className="text-teal-dark">
                  Row {r.row} ({r.code}) — <span className="text-rose">{r.reason}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <p className="text-xs text-muted">
          Roster version queued — assigned devices receive the affected cohort
          records at next sync. PIN credentials were not touched: provisioning
          and resets happen separately on each participant’s consent &
          credentials page.
        </p>
        <p className="rounded-lg bg-mint px-3 py-2 text-xs text-teal">
          Duplicate-import guard: participant codes are upsert keys, so
          re-importing {fileName} now updates in place — zero duplicates. Run
          the validation again to see every row as an update candidate.
        </p>
      </div>
      <div className="flex flex-wrap justify-between gap-2 border-t border-border/70 px-5 py-4">
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onRevalidate}>
            Re-validate same file (guard check)
          </Button>
          <Button variant="ghost" onClick={onRestart}>
            Start new import
          </Button>
        </div>
        <LinkButton href="/participants" variant="primary">
          View participant register
        </LinkButton>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Import history (totals + rejection reasons, dry runs kept separate)  */
/* ------------------------------------------------------------------ */

function ImportHistory({ history }: { history: ImportHistoryEntry[] }) {
  return (
    <Card>
      <CardHeader
        title="Import history"
        description="Totals and rejection reasons are retained for every run — dry runs are recorded separately and commit nothing"
      />
      {history.length === 0 ? (
        <EmptyState
          title="No imports yet"
          description="Completed a wizard run to see it recorded here with totals and rejection reasons."
        />
      ) : (
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[960px]">
            <thead className="table-head">
              <tr>
                <th scope="col" className="px-4 py-2.5 text-left">Import</th>
                <th scope="col" className="px-4 py-2.5 text-left">Date</th>
                <th scope="col" className="px-4 py-2.5 text-left">File</th>
                <th scope="col" className="px-4 py-2.5 text-left">Rows</th>
                <th scope="col" className="px-4 py-2.5 text-left">Result</th>
                <th scope="col" className="px-4 py-2.5 text-left">Rejection reasons</th>
                <th scope="col" className="px-4 py-2.5 text-left">By</th>
              </tr>
            </thead>
            <tbody>
              {history.map((entry, i) => (
                <tr key={`${entry.id}-${entry.file}-${i}`} className="table-row">
                  <td className="table-cell whitespace-nowrap font-medium">
                    {entry.id}
                  </td>
                  <td className="table-cell whitespace-nowrap">{entry.date}</td>
                  <td className="table-cell whitespace-nowrap text-muted">{entry.file}</td>
                  <td className="table-cell">{entry.totalRows}</td>
                  <td className="table-cell">
                    <p className="whitespace-nowrap">
                      {entry.newCount + entry.updateCount} written ({entry.newCount} new ·{" "}
                      {entry.updateCount} updated)
                    </p>
                    <p className="text-xs text-muted">
                      {entry.rejectedCount} rejected · 0 duplicates
                    </p>
                  </td>
                  <td className="table-cell">
                    {entry.rejectionReasons.length === 0 ? (
                      <span className="text-muted">—</span>
                    ) : (
                      <ul className="space-y-0.5 text-xs text-muted">
                        {entry.rejectionReasons.map((reason) => (
                          <li key={reason}>{reason}</li>
                        ))}
                      </ul>
                    )}
                  </td>
                  <td className="table-cell whitespace-nowrap text-muted">
                    <p>{entry.committedBy}</p>
                    <p className="mt-0.5">
                      {entry.status === "Committed" ? (
                        <Badge tone="mint">Committed</Badge>
                      ) : (
                        <Badge tone="gray">Dry run only</Badge>
                      )}
                    </p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
        Re-importing a previously committed file never creates duplicates —
        codes are upsert keys. Authorised internal rosters are exported
        separately from de-identified WFP metrics.{" "}
        <Link href="/participants" className="text-teal hover:underline">
          Back to participant register
        </Link>
        .
      </p>
    </Card>
  );
}
