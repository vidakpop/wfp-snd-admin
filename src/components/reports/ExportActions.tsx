"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

type Busy = "xlsx" | "csv" | null;

/**
 * Generate XLSX / CSV buttons on the report preview page (walkthrough p. 33).
 * Demo: button states are real (idle → generating → done) but no file is
 * produced; the note states exactly what production would emit and audit.
 */
export function ExportActions({
  fileNameXlsx,
  fileNameCsv,
}: {
  fileNameXlsx: string;
  fileNameCsv: string;
}) {
  const [busy, setBusy] = useState<Busy>(null);
  const [done, setDone] = useState<string | null>(null);

  const run = (kind: Exclude<Busy, null>, file: string) => {
    setBusy(kind);
    setDone(null);
    window.setTimeout(() => {
      setBusy(null);
      setDone(file);
    }, 900);
  };

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          onClick={() => run("xlsx", fileNameXlsx)}
          disabled={busy !== null}
        >
          {busy === "xlsx" ? "Generating…" : "Download XLSX"}
        </Button>
        <Button
          variant="secondary"
          onClick={() => run("csv", fileNameCsv)}
          disabled={busy !== null}
        >
          {busy === "csv" ? "Generating…" : "Download CSV"}
        </Button>
      </div>
      <div aria-live="polite" className="max-w-md text-right">
        {done ? (
          <p className="text-[11px] leading-snug text-muted">
            Demo — no file is produced. In production: {done} (UTF-8, metadata
            tab, formula-injection sanitised) generated from the pinned
            snapshot, and the audit trail records the export.
          </p>
        ) : (
          <p className="text-[11px] text-muted">
            XLSX workbook with metadata tab · CSV extract (UTF-8) · demo mode
            simulates generation
          </p>
        )}
      </div>
    </div>
  );
}
