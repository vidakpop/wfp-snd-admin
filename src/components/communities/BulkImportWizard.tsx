"use client";

/**
 * Bulk community import — three-step wizard over the live bulk endpoint
 * (POST /admin/communities/bulk): Template → Upload & preview → Result.
 *
 * Contract (mirrors wfp-snd-backend/app/api/v1/admin_bulk.py):
 * - Header contract: community_id and display_name are required; ward
 *   and active are optional (active defaults to true when absent).
 * - Create-only: an existing community code is a per-row error, never a
 *   silent overwrite — communities anchor cohorts and devices.
 * - One row never blocks the file: every row comes back as
 *   created/error with the server's own reason, rendered verbatim here.
 * The server is the single source of truth for row validity; the client
 * only checks the header contract so a doomed file never leaves the
 * browser.
 */
import Link from "next/link";
import { toast } from "sonner";
import { useState, type ChangeEvent } from "react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
} from "@/components/ui";
import { downloadText } from "@/components/participants/download";
import {
  bulkCommunities,
  type BulkImportResult,
  type BulkRowResult,
} from "@/lib/api";

/** _COMM_REQUIRED in admin_bulk.py — the header the server enforces. */
const REQUIRED_COLUMNS = ["community_id", "display_name"] as const;
const TEMPLATE_HEADER = ["community_id", "display_name", "ward", "active"];

interface ParsedRow {
  /** Spreadsheet line number (header is row 1, data starts at 2) — the
   * server reports row numbers against the same file. */
  row: number;
  community_id: string;
  display_name: string;
  ward: string;
  active: string;
}

/** Quote-aware CSV parser (display names may contain commas). */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let field = "";
  let row: string[] = [];
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((cell) => cell !== "")) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  row.push(field);
  if (row.some((cell) => cell !== "")) rows.push(row);
  return rows;
}

/** Map a parsed grid onto template columns (extra columns ignored, same
 * as the server's DictReader). */
function toTemplateRows(grid: string[][]): {
  rows: ParsedRow[];
  missing: string[];
} {
  const header = (grid[0] ?? []).map((h) => h.trim().toLowerCase());
  const missing = REQUIRED_COLUMNS.filter(
    (column) => !header.includes(column),
  );
  const indexOf = (column: string): number => header.indexOf(column);
  const idAt = indexOf("community_id");
  const nameAt = indexOf("display_name");
  const wardAt = indexOf("ward");
  const activeAt = indexOf("active");
  const rows: ParsedRow[] = [];
  for (let i = 1; i < grid.length; i++) {
    const cells = grid[i];
    rows.push({
      row: i + 1,
      community_id: idAt >= 0 ? (cells[idAt] ?? "").trim() : "",
      display_name: nameAt >= 0 ? (cells[nameAt] ?? "").trim() : "",
      ward: wardAt >= 0 ? (cells[wardAt] ?? "").trim() : "",
      active: activeAt >= 0 ? (cells[activeAt] ?? "").trim() : "",
    });
  }
  return { rows, missing };
}

export function BulkImportWizard() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [csvText, setCsvText] = useState<string | null>(null);
  const [rows, setRows] = useState<ParsedRow[] | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [serverResult, setServerResult] = useState<BulkImportResult | null>(null);
  const [commitBusy, setCommitBusy] = useState(false);
  const [commitError, setCommitError] = useState<string | null>(null);

  const downloadTemplate = () =>
    downloadText("communities_upload_template.csv", `${TEMPLATE_HEADER.join(",")}\n`);

  const onFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setServerResult(null);
    setCommitError(null);
    setParseError(null);
    setRows(null);
    setCsvText(null);
    setFileName(file.name);
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setParseError(
        "Only CSV files are imported — save the workbook as CSV and re-upload.",
      );
      return;
    }
    const text = await file.text();
    const grid = parseCsv(text.trim());
    if (grid.length === 0) {
      setParseError("The file has no header row.");
      return;
    }
    const parsed = toTemplateRows(grid);
    if (parsed.missing.length > 0) {
      setParseError(
        `Template mismatch — missing required column(s): ${parsed.missing.join(", ")}. Download the template and use its column headers.`,
      );
      return;
    }
    if (parsed.rows.length === 0) {
      setParseError("No data rows found under the header row.");
      return;
    }
    setCsvText(text);
    setRows(parsed.rows);
  };

  const commit = async () => {
    if (csvText === null) return;
    setCommitBusy(true);
    setCommitError(null);
    try {
      const result = await bulkCommunities(csvText);
      setServerResult(result);
      window.dispatchEvent(new Event("wfp:roster-changed"));
      const created = result.rows.filter((r) => r.status === "created").length;
      const failed = result.rows.length - created;
      if (failed === 0) {
        toast.success(`Imported ${created} community${created === 1 ? "" : "ies"}.`);
      } else {
        toast.warning(`Imported ${created}, ${failed} not imported`, {
          description: "The result card lists each row with the server's own reason.",
        });
      }
    } catch (cause) {
      setCommitError(
        (cause as { detail?: string | null }).detail
          ?? (cause instanceof Error ? cause.message : "The import failed."),
      );
      toast.error("The import did not complete", {
        description:
          (cause as { detail?: string | null }).detail
          ?? (cause instanceof Error ? cause.message : "The import failed."),
        duration: 8000,
      });
    } finally {
      setCommitBusy(false);
    }
  };

  const restart = () => {
    setFileName(null);
    setCsvText(null);
    setRows(null);
    setParseError(null);
    setServerResult(null);
    setCommitError(null);
  };

  if (serverResult) {
    return (
      <ResultCard result={serverResult} onRestart={restart} />
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Template"
          description="Required community code and display name; ward and active are optional. Codes are permanent — 3–32 uppercase letters, digits or hyphens."
          actions={
            <Button variant="primary" onClick={downloadTemplate}>
              Download template
            </Button>
          }
        />
        <div className="grid gap-x-6 gap-y-3 px-5 py-4 text-sm text-teal-dark sm:grid-cols-2">
          <p>
            <span className="font-semibold">community_id</span> — required.
            Permanent unique code, e.g. COM-TESTCRUD-01. An existing code
            is a row error, never an overwrite.
          </p>
          <p>
            <span className="font-semibold">display_name</span> — required.
            The community&apos;s display name.
          </p>
          <p>
            <span className="font-semibold">ward</span> — optional. Ward
            name, kept on the community record.
          </p>
          <p>
            <span className="font-semibold">active</span> — optional.
            true/false (default true when the column is empty or absent).
          </p>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Upload CSV"
          description="The header row is validated against the template before anything is sent."
        />
        <div className="space-y-3 px-5 py-4">
          <label className="flex flex-wrap items-center gap-3 text-sm">
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={onFileChange}
              className="max-w-md text-sm text-teal-dark file:mr-4 file:rounded-lg file:border-0 file:bg-teal file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-teal-deep"
            />
            <span className="text-xs text-muted">
              {fileName ? `Selected: ${fileName}` : "No file selected yet"}
            </span>
          </label>
          {parseError ? (
            <p role="alert" className="rounded-lg bg-rose-soft px-3 py-2 text-sm text-rose">
              {parseError}
            </p>
          ) : null}
        </div>
      </Card>

      {rows && csvText ? (
        <Card>
          <CardHeader
            title="Preview"
            description={`${rows.length} row${rows.length === 1 ? "" : "s"} parsed — every row is imported independently; failures are reported per row, never silently skipped.`}
          />
          <div className="max-w-full overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <caption className="sr-only">
                Communities about to be imported from {fileName}
              </caption>
              <thead className="table-head">
                <tr>
                  <th scope="col" className="px-4 py-2.5">Row</th>
                  <th scope="col" className="px-4 py-2.5">community_id</th>
                  <th scope="col" className="px-4 py-2.5">display_name</th>
                  <th scope="col" className="px-4 py-2.5">ward</th>
                  <th scope="col" className="px-4 py-2.5">active</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.row} className="table-row">
                    <td className="table-cell tabular-nums text-muted">{r.row}</td>
                    <td className="table-cell font-mono text-xs font-semibold">
                      {r.community_id || "—"}
                    </td>
                    <td className="table-cell">{r.display_name || "—"}</td>
                    <td className="table-cell">{r.ward || "—"}</td>
                    <td className="table-cell">{r.active || "true (default)"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-5 py-4">
            <p className="text-xs text-muted">
              Importing creates the listed communities immediately and
              records one audit entry for the run.
            </p>
            <Button onClick={() => void commit()} disabled={commitBusy}>
              {commitBusy ? "Importing…" : `Import ${rows.length} row${rows.length === 1 ? "" : "s"}`}
            </Button>
          </div>
          {commitError ? (
            <p
              role="alert"
              className="mx-5 mb-4 whitespace-pre-wrap break-words rounded-lg border border-rose/40 bg-rose-soft px-3 py-2 text-xs font-medium text-rose"
            >
              {commitError}
            </p>
          ) : null}
        </Card>
      ) : null}
    </div>
  );
}

/** Per-row server results — created and not-imported, with the
 * server's own reason, verbatim. */
function ResultCard({
  result,
  onRestart,
}: {
  result: BulkImportResult;
  onRestart: () => void;
}) {
  const created: BulkRowResult[] = result.rows.filter(
    (r) => r.status === "created",
  );
  return (
    <Card>
      <CardHeader
        title="Import result"
        description="Every row was processed independently — nothing was silently skipped; failures show the reason the server gave."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="mint">
              {result.created_count} created
            </Badge>
            {result.error_count > 0 ? (
              <Badge tone="rose">{result.error_count} not imported</Badge>
            ) : null}
          </div>
        }
      />
      <div className="px-5 py-4">
        {result.rows.length === 0 ? (
          <EmptyState
            title="No rows in the file"
            description="The file had a header but no data rows."
          />
        ) : (
          <ul className="divide-y divide-border/70 rounded-lg border border-border/70">
            {result.rows.map((r) => (
              <li
                key={r.row}
                className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-4 py-2.5 text-sm"
              >
                <span className="font-medium text-teal-dark">
                  Row {r.row} · {r.code ?? "(no code)"}
                </span>
                {r.status === "created" ? (
                  <Badge tone="mint">Created</Badge>
                ) : (
                  <span className="max-w-xl break-words text-right text-xs text-rose">
                    <span className="font-semibold">Not imported:</span>{" "}
                    {r.error}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-4 text-xs text-muted">
          {created.length} of {result.rows.length} row
          {result.rows.length === 1 ? "" : "s"} created. Communities anchor
          cohorts and devices — re-importing a created code is refused as
          a duplicate, never an overwrite.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button variant="secondary" onClick={onRestart}>
            Start new import
          </Button>
          <Link
            href="/communities"
            className="inline-flex items-center rounded-lg px-4 py-2 text-sm font-medium text-teal hover:underline"
          >
            Back to communities
          </Link>
        </div>
      </div>
    </Card>
  );
}
