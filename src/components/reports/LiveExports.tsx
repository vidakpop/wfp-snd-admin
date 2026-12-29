"use client";

/**
 * Live Excel exports — the real backend workbooks
 * (GET /reports/wfp-simplified.xlsx, /reports/me-comprehensive.xlsx).
 * Fetched with the admin token and saved as a browser download.
 */
import { useState } from "react";
import { Badge, Button, Card, CardHeader } from "@/components/ui";
import {
  downloadMeComprehensiveWorkbook,
  downloadWfpSimplifiedWorkbook,
} from "@/lib/api";

function saveWorkbook(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export function LiveExports() {
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (
    key: string,
    fetcher: () => Promise<Blob>,
    fileName: string,
  ) => {
    setBusy(key);
    setError(null);
    setDone(null);
    try {
      const blob = await fetcher();
      saveWorkbook(blob, fileName);
      setDone(`${fileName} downloaded.`);
    } catch (cause) {
      setError(
        (cause as { detail?: string | null }).detail
          ?? (cause instanceof Error ? cause.message : "The download failed."),
      );
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card>
      <CardHeader
        title="Live exports"
        description="Generated from the live database at the moment of download — WFP receives reviewed aggregates only."
        actions={<Badge tone="mint">Live data</Badge>}
      />
      <div className="flex flex-wrap items-center gap-3 px-5 py-4">
        <Button
          variant="secondary"
          disabled={busy !== null}
          onClick={() =>
            run(
              "wfp",
              downloadWfpSimplifiedWorkbook,
              "wfp-simplified-participant-metrics.xlsx",
            )
          }
        >
          {busy === "wfp" ? "Generating…" : "WFP workbook (simplified)"}
        </Button>
        <Button
          variant="secondary"
          disabled={busy !== null}
          onClick={() =>
            run(
              "me",
              downloadMeComprehensiveWorkbook,
              "me-comprehensive-workbook.xlsx",
            )
          }
        >
          {busy === "me" ? "Generating…" : "Full M&E workbook"}
        </Button>
        {done ? (
          <p role="status" aria-live="polite" className="text-xs font-medium text-teal">
            {done}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="text-xs font-medium text-warning">
            {error}
          </p>
        ) : null}
      </div>
    </Card>
  );
}
