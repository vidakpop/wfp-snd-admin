"use client";

/**
 * Downloads a roster as a workbook. A plain link cannot carry the sign-in
 * header, so the file is fetched and saved from memory.
 */
import { useState } from "react";
import { Button } from "@/components/ui";
import { downloadRosterExport, type RosterExportEntity } from "@/lib/api";
import { notify } from "@/lib/notify";

export function ExportXlsxButton({
  entity,
  fileName,
  label = "Export .xlsx",
}: {
  entity: RosterExportEntity;
  fileName: string;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      const url = URL.createObjectURL(await downloadRosterExport(entity));
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(url);
      notify.success(`${fileName} downloaded`);
    } catch (cause) {
      notify.error("The export was not downloaded", cause);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button variant="secondary" onClick={() => void run()} disabled={busy}>
      {busy ? "Generating…" : label}
    </Button>
  );
}
