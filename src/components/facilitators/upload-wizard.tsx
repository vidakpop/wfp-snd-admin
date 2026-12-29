"use client";

/**
 * Bulk facilitator upload — wizard (walkthrough: "Bulk facilitator upload").
 * Pattern: Template → Upload → Validate (preview) → Confirm → publish roster
 * for sync. This is a facilitator-feature-local component (same wizard pattern
 * as the participants upload; nothing is imported from that feature folder).
 *
 * Demo mode: CSV files are genuinely parsed and validated against the demo
 * reference data; the bundled demo staff file reproduces the walkthrough
 * scenario (4 rows, 3 valid, 1 error). No records are written before the
 * explicit confirm step.
 */
import { useMemo, useState } from "react";
import { Badge, Button, Card, CardHeader, EmptyState } from "@/components/ui";
import { DEMO_MODE, bulkFacilitators, type BulkImportResult } from "@/lib/api";
import {
  DEMO_UPLOAD_FILE,
  DEMO_UPLOAD_ROWS,
  type Community,
  type Facilitator,
  type FacilitatorDevice,
  type Group,
  type RawStaffRow,
} from "@/lib/demo/facilitators";

/* -------------------------------------------------------------------------- */
/* Reference data shape                                                        */
/* -------------------------------------------------------------------------- */

export interface UploadReference {
  facilitators: Facilitator[];
  groups: Group[];
  communities: Community[];
  devices: FacilitatorDevice[];
}

interface RowValidation {
  row: RawStaffRow;
  outcome: "valid" | "error";
  isNew: boolean;
  details: string[];
}

const TEMPLATE_COLUMNS = [
  { key: "facilitator_id", required: true, format: "FAC-###" },
  { key: "staff_reference", required: true, format: "Approved internal reference, e.g. OLM-SMB-110" },
  { key: "community_id", required: true, format: "e.g. COM-MRL" },
  { key: "group_id", required: true, format: "Existing group code, e.g. GRP-SMBC-PBW-03" },
  { key: "languages", required: true, format: "Language codes separated by ; e.g. samburu;sw" },
  { key: "device_id", required: false, format: "Facilitator tablet TAB-SMB-C-###" },
  { key: "status", required: true, format: "active | on_leave | inactive" },
  { key: "valid_from", required: true, format: "YYYY-MM-DD" },
  { key: "valid_to", required: false, format: "YYYY-MM-DD, blank for open-ended" },
] as const;

const TEMPLATE_HEADER: string[] = TEMPLATE_COLUMNS.map((c) => c.key);
const REQUIRED_COLUMNS = TEMPLATE_COLUMNS.filter((c) => c.required).map((c) => c.key);
const KNOWN_LANGUAGES = ["en", "sw", "samburu", "turkana", "maasai"];
const KNOWN_STATUSES = ["active", "on_leave", "inactive"];

/* -------------------------------------------------------------------------- */
/* CSV helpers (browser-only, used inside handlers)                            */
/* -------------------------------------------------------------------------- */

function escapeCsv(value: string): string {
  return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function downloadCsv(filename: string, table: string[][]): void {
  const csv = table.map((r) => r.map(escapeCsv).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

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
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      field = "";
      row = [];
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0].trim() === ""));
}

function cellAt(header: string[], cells: string[], key: string): string {
  const idx = header.indexOf(key);
  return idx >= 0 && idx < cells.length ? cells[idx].trim() : "";
}

/* -------------------------------------------------------------------------- */
/* Validation (admin brief §04 import workflow, walkthrough validation scope) */
/* -------------------------------------------------------------------------- */

function validateRows(rows: RawStaffRow[], ref: UploadReference): RowValidation[] {
  return rows.map((raw) => {
    const row: RawStaffRow = {
      ...raw,
      facilitator_id: raw.facilitator_id.trim(),
      staff_reference: raw.staff_reference.trim(),
      community_id: raw.community_id.trim(),
      group_id: raw.group_id.trim(),
      device_id: raw.device_id.trim(),
      status: raw.status.trim(),
    };
    const errors: string[] = [];
    const existing = ref.facilitators.find((f) => f.facilitator_id === row.facilitator_id);

    /* Facilitator ID: required, format, duplicates */
    if (row.facilitator_id === "") {
      errors.push("Missing facilitator ID");
    } else if (!/^FAC-\d{3}$/.test(row.facilitator_id)) {
      errors.push("Invalid facilitator ID format (expected FAC-###)");
    } else if (
      rows.filter((r) => r.facilitator_id.trim() === row.facilitator_id).length > 1
    ) {
      errors.push("Duplicate in import");
    }

    /* Staff reference */
    if (row.staff_reference === "") errors.push("Missing approved staff reference");

    /* Community / group: existence, consistency, current facilitator */
    const group = ref.groups.find((g) => g.group_id === row.group_id);
    if (row.community_id === "" || !ref.communities.some((c) => c.community_id === row.community_id)) {
      errors.push("Unknown community");
    }
    if (row.group_id === "" || !group) {
      errors.push("Group not found");
    } else if (group.community_id !== row.community_id) {
      errors.push("Community does not match the group's community");
    } else if (group.facilitator_id !== null && group.facilitator_id !== row.facilitator_id) {
      errors.push(`Group already assigned to ${group.facilitator_id}`);
    }

    /* Language skills */
    const languages = row.languages
      .split(";")
      .map((l) => l.trim())
      .filter(Boolean);
    if (languages.length === 0) {
      errors.push("No language skills listed");
    } else {
      for (const code of languages) {
        if (!KNOWN_LANGUAGES.includes(code)) errors.push(`Unknown language: ${code}`);
      }
    }

    /* Device assignment: facilitator tablets only, no conflicts */
    if (row.device_id !== "") {
      if (!/^TAB-SMB-C-\d{3}$/.test(row.device_id)) {
        errors.push("Invalid device ID (facilitator tablets are TAB-SMB-C-###)");
      } else {
        const owner = ref.facilitators.find(
          (f) => f.device !== null && f.device.device_id === row.device_id && f.facilitator_id !== row.facilitator_id
        );
        if (owner) errors.push(`Device conflict: assigned to ${owner.facilitator_id}`);
      }
    }

    /* Status */
    if (!KNOWN_STATUSES.includes(row.status)) errors.push("Invalid status");

    /* Assignment dates */
    const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(row.valid_from) && !Number.isNaN(Date.parse(row.valid_from));
    if (!dateOk) {
      errors.push("Missing or invalid valid-from date");
    } else if (
      row.valid_to !== "" &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(row.valid_to) || Date.parse(row.valid_to) < Date.parse(row.valid_from))
    ) {
      errors.push("Assignment end date before start");
    }

    if (errors.length > 0) {
      return { row, outcome: "error" as const, isNew: existing === undefined, details: errors };
    }
    return {
      row,
      outcome: "valid" as const,
      isNew: existing === undefined,
      details: [
        existing
          ? "Existing ID: update candidate"
          : `New authorised assignment${row.device_id !== "" ? ` · device ${row.device_id}` : ""}`,
      ],
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Wizard                                                                      */
/* -------------------------------------------------------------------------- */

const STEPS = [
  { n: 1, label: "Template", sub: "Download" },
  { n: 2, label: "Upload", sub: "Staff file" },
  { n: 3, label: "Validate", sub: "Review rows" },
  { n: 4, label: "Confirm", sub: "Create roster" },
];

export function UploadWizard({ reference }: { reference: UploadReference }) {
  const [step, setStep] = useState(1);
  const [fileLabel, setFileLabel] = useState<string | null>(null);
  const [rows, setRows] = useState<RawStaffRow[] | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [committed, setCommitted] = useState(false);
  const [csvText, setCsvText] = useState<string | null>(null);
  const [serverResult, setServerResult] = useState<BulkImportResult | null>(null);
  const [commitBusy, setCommitBusy] = useState(false);
  const [commitError, setCommitError] = useState<string | null>(null);

  const results = useMemo(
    () => (rows === null ? null : validateRows(rows, reference)),
    [rows, reference]
  );
  const validRows = results?.filter((r) => r.outcome === "valid") ?? [];
  const errorRows = results?.filter((r) => r.outcome === "error") ?? [];

  const loadCsvText = (text: string, label: string) => {
    setCsvText(text);
    const table = parseCsv(text);
    if (table.length < 2) {
      setParseError("The file has no data rows under the header.");
      setRows(null);
      setFileLabel(null);
      return;
    }
    const header = table[0].map((h) => h.trim().toLowerCase());
    const missing = REQUIRED_COLUMNS.filter((c) => !header.includes(c));
    if (missing.length > 0) {
      setParseError(`Missing required columns: ${missing.join(", ")}. Download the template for the expected header.`);
      setRows(null);
      setFileLabel(null);
      return;
    }
    setParseError(null);
    setRows(
      table.slice(1).map((cells, i) => ({
        row: i + 2,
        facilitator_id: cellAt(header, cells, "facilitator_id"),
        staff_reference: cellAt(header, cells, "staff_reference"),
        community_id: cellAt(header, cells, "community_id"),
        group_id: cellAt(header, cells, "group_id"),
        languages: cellAt(header, cells, "languages"),
        device_id: cellAt(header, cells, "device_id"),
        status: cellAt(header, cells, "status"),
        valid_from: cellAt(header, cells, "valid_from"),
        valid_to: cellAt(header, cells, "valid_to"),
      }))
    );
    setFileLabel(`${label} • ${table.length - 1} rows`);
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    loadCsvText(text, file.name);
  };

  const loadDemoFile = () => {
    setParseError(null);
    setCsvText(DEMO_UPLOAD_ROWS ? null : null); // demo file has no raw text
    setRows(DEMO_UPLOAD_ROWS);
    setFileLabel(`${DEMO_UPLOAD_FILE.name} • ${DEMO_UPLOAD_FILE.rowCount} rows`);
  };

  const downloadTemplate = () => {
    downloadCsv("facilitators_upload_template.csv", [TEMPLATE_HEADER]);
  };

  const downloadErrors = () => {
    if (errorRows.length === 0) return;
    downloadCsv(
      "facilitator_import_errors.csv",
      [
        ["row", ...TEMPLATE_HEADER, "validation_detail"],
        ...errorRows.map((r) => [
          String(r.row.row),
          r.row.facilitator_id,
          r.row.staff_reference,
          r.row.community_id,
          r.row.group_id,
          r.row.languages,
          r.row.device_id,
          r.row.status,
          r.row.valid_from,
          r.row.valid_to,
          r.details.join("; "),
        ]),
      ]
    );
  };

  const reset = () => {
    setStep(1);
    setFileLabel(null);
    setRows(null);
    setParseError(null);
    setCommitted(false);
    setServerResult(null);
    setCsvText(null);
    setCommitError(null);
  };

  return (
    <div>
      {/* Step indicator */}
      <ol className="mb-6 flex flex-wrap gap-x-8 gap-y-3 rounded-xl border border-border bg-white px-5 py-4">
        {STEPS.map((s) => {
          const state = committed || step > s.n ? "done" : step === s.n ? "current" : "upcoming";
          return (
            <li key={s.n} className="flex items-center gap-3" aria-current={step === s.n ? "step" : undefined}>
              <span
                className={`grid h-7 w-7 place-items-center rounded-full text-xs font-semibold ${
                  state === "current"
                    ? "bg-teal text-white"
                    : state === "done"
                      ? "bg-mint text-teal"
                      : "border border-border text-muted"
                }`}
              >
                {s.n}
              </span>
              <span className="leading-tight">
                <span className={`block text-sm font-medium ${state === "current" ? "text-teal-dark" : "text-muted"}`}>
                  {s.label}
                </span>
                <span className="block text-xs text-muted">{s.sub}</span>
              </span>
            </li>
          );
        })}
      </ol>

      {committed ? (
        <Card>
          <CardHeader title="Roster created" description="Import result and publish status." />
          <div className="grid gap-4 px-5 py-4">
            <div className="flex flex-wrap items-center gap-3">
              <Badge tone="mint">
                {(serverResult?.created_count ?? validRows.length)} facilitator
                {(serverResult?.created_count ?? validRows.length) === 1 ? "" : "s"} imported
              </Badge>
              {(serverResult?.error_count ?? errorRows.length) > 0 ? (
                <Badge tone="rose">
                  {serverResult?.error_count ?? errorRows.length} row
                  {(serverResult?.error_count ?? errorRows.length) === 1 ? "" : "s"} rejected — not imported
                </Badge>
              ) : null}
              <Badge tone="amber">Login provisioning: pending code issue</Badge>
            </div>
            <ul className="divide-y divide-border/70 rounded-lg border border-border/70">
              {(serverResult
                ? serverResult.rows
                    .filter((r) => r.status === "created")
                    .map((r) => ({
                      key: r.code ?? String(r.row),
                      code: r.code ?? "—",
                      sub: `row ${r.row} · provisioning pending`,
                    }))
                : validRows.map((r) => ({
                    key: String(r.row.row),
                    code: r.row.facilitator_id,
                    sub: `${r.row.group_id} · ${r.row.languages.replace(/;/g, ", ")}${r.row.device_id !== "" ? ` · ${r.row.device_id}` : ""} · provisioning pending`,
                  }))
              ).map((item) => (
                <li key={item.key} className="flex flex-wrap justify-between gap-2 px-4 py-2.5 text-sm">
                  <span className="font-medium text-teal">{item.code}</span>
                  <span className="text-xs text-muted">{item.sub}</span>
                </li>
              ))}
            </ul>
            {serverResult && serverResult.error_count > 0 ? (
              <ul className="divide-y divide-border/70 rounded-lg border border-warning/50">
                {serverResult.rows
                  .filter((r) => r.status === "error")
                  .map((r) => (
                    <li key={`e-${r.row}`} className="flex flex-wrap justify-between gap-2 px-4 py-2.5 text-sm">
                      <span className="font-medium text-warning">{r.code ?? `row ${r.row}`}</span>
                      <span className="text-xs text-muted">{r.error}</span>
                    </li>
                  ))}
              </ul>
            ) : null}
            <p className="text-xs text-muted">
              Import is not an active login until authorised account/code provisioning
              succeeds. Roster and permissions must reach only assigned tablets on
              next successful sync — roster version ROST-2026-12-28-02 queued.
            </p>
            <div>
              <Button variant="ghost" onClick={reset}>
                Start new import
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <>
          {/* Step 1 — Template */}
          {step === 1 ? (
            <Card>
              <CardHeader
                title="Template"
                description="Facilitator ID, approved staff reference, groups, community, language and status."
              />
              <ul className="divide-y divide-border/70">
                {TEMPLATE_COLUMNS.map((c) => (
                  <li key={c.key} className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-2.5">
                    <span className="font-mono text-sm text-teal-dark">{c.key}</span>
                    <span className="text-xs text-muted">
                      {c.required ? <Badge tone="teal">Required</Badge> : <Badge tone="gray">Optional</Badge>}
                      <span className="ml-2">{c.format}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
                IDs are validated against configuration: group existence, duplicated
                facilitator ID, device conflicts and assignment dates. Contact fields
                are collected only if operationally necessary.
              </p>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-5 py-4">
                <Button variant="secondary" onClick={downloadTemplate}>
                  Download template
                </Button>
                <Button onClick={() => setStep(2)}>Continue to upload</Button>
              </div>
            </Card>
          ) : null}

          {/* Step 2 — Upload */}
          {step === 2 ? (
            <Card>
              <CardHeader
                title="Upload staff file"
                description="Approved CSV roster (XLSX parsing runs in the import service; demo validates the bundled staff file)."
              />
              <div className="grid gap-4 px-5 py-5">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-mint-soft px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal">
                    Select CSV file
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      className="sr-only"
                      onChange={(e) => {
                        void onFile(e.target.files?.[0]);
                      }}
                      aria-label="Select facilitator staff CSV file"
                    />
                  </label>
                  <Button variant="ghost" onClick={loadDemoFile}>
                    Load demo staff file ({DEMO_UPLOAD_FILE.name} • {DEMO_UPLOAD_FILE.rowCount} rows)
                  </Button>
                </div>
                {parseError ? (
                  <p className="rounded-lg bg-rose-soft px-3 py-2 text-sm text-rose">{parseError}</p>
                ) : null}
                {fileLabel !== null && rows !== null ? (
                  <p className="rounded-lg bg-mint px-3 py-2 text-sm text-teal-dark">
                    File received — <span className="font-medium">{fileLabel}</span>
                  </p>
                ) : (
                  <p className="text-xs text-muted">
                    No records are written before validation and explicit confirmation.
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-5 py-4">
                <Button variant="secondary" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button disabled={rows === null} onClick={() => setStep(3)}>
                  Validate rows
                </Button>
              </div>
            </Card>
          ) : null}

          {/* Step 3 — Validate (preview) */}
          {step === 3 && results !== null ? (
            <Card className="overflow-hidden">
              <CardHeader
                title="Validate"
                description="Check group existence, duplicated facilitator ID, device conflicts and assignment dates."
              />
              <div className="max-w-full overflow-x-auto">
                <table className="w-full min-w-[860px] border-collapse text-left">
                  <caption className="sr-only">Row-level validation results</caption>
                  <thead className="table-head">
                    <tr>
                      <th scope="col" className="table-cell text-left">Row</th>
                      <th scope="col" className="table-cell text-left">ID</th>
                      <th scope="col" className="table-cell text-left">Group</th>
                      <th scope="col" className="table-cell text-left">Result</th>
                      <th scope="col" className="table-cell text-left">Validation detail</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((r) => (
                      <tr key={r.row.row} className="table-row">
                        <td className="table-cell text-muted">{r.row.row}</td>
                        <td className="table-cell font-medium text-teal">{r.row.facilitator_id}</td>
                        <td className="table-cell">{r.row.group_id}</td>
                        <td className="table-cell">
                          {r.outcome === "valid" ? (
                            <Badge tone="mint">Valid</Badge>
                          ) : (
                            <Badge tone="rose">Error</Badge>
                          )}
                        </td>
                        <td className="table-cell text-xs">
                          {r.outcome === "error" ? (
                            <span className="text-rose">{r.details.join("; ")}</span>
                          ) : (
                            r.details.join("; ")
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="border-t border-border/70 px-5 py-3 text-sm">
                <span className="font-medium text-teal-dark">{validRows.length} rows valid</span>
                <span className="text-muted">
                  {" "}
                  •{" "}
                  {errorRows.length === 1 ? "1 error" : `${errorRows.length} errors`}.
                  {validRows.length === 0
                    ? " No rows can be imported — resolve conflicts, then upload again."
                    : " Resolve conflicts before provisioning login credentials."}
                </span>
              </p>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-5 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="secondary" onClick={() => setStep(2)}>
                    Back
                  </Button>
                  <Button variant="secondary" onClick={downloadErrors} disabled={errorRows.length === 0}>
                    Download errors
                  </Button>
                </div>
                <Button disabled={validRows.length === 0} onClick={() => setStep(4)}>
                  Confirm {validRows.length} valid row{validRows.length === 1 ? "" : "s"}
                </Button>
              </div>
            </Card>
          ) : null}

          {/* Step 4 — Confirm & publish */}
          {step === 4 && results !== null ? (
            validRows.length === 0 ? (
              <Card>
                <EmptyState
                  title="No valid rows to confirm"
                  description="Every row produced a validation error. Go back to validate, download the errors, correct the file and upload again."
                  action={
                    <Button variant="secondary" onClick={() => setStep(2)}>
                      Back to upload
                    </Button>
                  }
                />
              </Card>
            ) : (
              <Card className="overflow-hidden">
                <CardHeader
                  title="Confirm valid rows"
                  description="No records are written before confirmation — a duplicate import must not create duplicates."
                />
                <div className="max-w-full overflow-x-auto">
                  <table className="w-full min-w-[980px] border-collapse text-left">
                    <caption className="sr-only">Valid rows queued for import</caption>
                    <thead className="table-head">
                      <tr>
                        <th scope="col" className="table-cell text-left">Facilitator ID</th>
                        <th scope="col" className="table-cell text-left">Staff reference</th>
                        <th scope="col" className="table-cell text-left">Community</th>
                        <th scope="col" className="table-cell text-left">Group</th>
                        <th scope="col" className="table-cell text-left">Languages</th>
                        <th scope="col" className="table-cell text-left">Device</th>
                        <th scope="col" className="table-cell text-left">Valid dates</th>
                      </tr>
                    </thead>
                    <tbody>
                      {validRows.map((r) => (
                        <tr key={r.row.row} className="table-row">
                          <td className="table-cell font-medium text-teal">{r.row.facilitator_id}</td>
                          <td className="table-cell">{r.row.staff_reference}</td>
                          <td className="table-cell">{r.row.community_id}</td>
                          <td className="table-cell">{r.row.group_id}</td>
                          <td className="table-cell">{r.row.languages.replace(/;/g, ", ")}</td>
                          <td className="table-cell">{r.row.device_id === "" ? "—" : r.row.device_id}</td>
                          <td className="table-cell text-xs">
                            {r.row.valid_from} → {r.row.valid_to === "" ? "open" : r.row.valid_to}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
                  Import is not an active login until authorised account/code
                  provisioning succeeds. Provisioning codes are issued after
                  approval; the roster reaches only assigned tablets on next
                  successful sync.
                </p>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-5 py-4">
                  <Button variant="secondary" onClick={() => setStep(3)}>
                    Back
                  </Button>
                  {commitError ? (
                    <p role="alert" className="w-full basis-full text-xs font-medium text-warning">
                      {commitError}
                    </p>
                  ) : null}
                  <Button
                    disabled={commitBusy}
                    onClick={async () => {
                      if (DEMO_MODE) {
                        setCommitted(true);
                        return;
                      }
                      if (!csvText) {
                        setCommitError("The original CSV text is unavailable — re-upload the file.");
                        return;
                      }
                      setCommitBusy(true);
                      setCommitError(null);
                      try {
                        const result = await bulkFacilitators(csvText);
                        setServerResult(result);
                        setCommitted(true);
                      } catch (cause) {
                        setCommitError(
                          (cause as { detail?: string | null }).detail
                            ?? (cause instanceof Error ? cause.message : "The import failed."),
                        );
                      } finally {
                        setCommitBusy(false);
                      }
                    }}
                  >
                    {commitBusy ? "Importing…" : "Confirm valid rows — create roster"}
                  </Button>
                </div>
              </Card>
            )
          ) : null}
        </>
      )}
    </div>
  );
}
