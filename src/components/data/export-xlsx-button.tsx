"use client";

/**
 * Roster export button — downloads the backend's one-sheet workbook
 * (GET /admin/{entity}/export.xlsx). A plain <a href> cannot carry the
 * Authorization header, so the file is fetched as an authenticated blob
 * and saved from an object URL. Status is announced politely; failures
 * show the server's own detail.
 */
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import {
  downloadRosterExport,
  type RosterExportEntity,
} from "@/lib/api";

export function ExportXlsxButton({
  entity,
  fileName,
  label = "Export .xlsx",
}: {
  entity: RosterExportEntity;
  /** What the browser saves the download as (the blob has no
   * Content-Disposition of its own once object-URL'd). */
  fileName: string;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const blob = await downloadRosterExport(entity);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(url);
      setDone(`${fileName} downloaded.`);
      toast.success(`${fileName} downloaded.`);
    } catch (cause) {
      setError(
        (cause as { detail?: string | null }).detail
          ?? (cause instanceof Error ? cause.message : "The download failed."),
      );
      toast.error("The export did not download", {
        description:
          (cause as { detail?: string | null }).detail
          ?? (cause instanceof Error ? cause.message : "The download failed."),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="flex flex-wrap items-center gap-2">
      <Button variant="secondary" onClick={() => void run()} disabled={busy}>
        {busy ? "Generating…" : label}
      </Button>
      {done ? (
        <span role="status" aria-live="polite" className="text-xs font-medium text-teal">
          {done}
        </span>
      ) : null}
      {error ? (
        <span role="alert" className="max-w-xs text-xs font-medium text-warning">
          {error}
        </span>
      ) : null}
    </span>
  );
}
