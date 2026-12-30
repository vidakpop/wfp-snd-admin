"use client";

/**
 * Live Excel exports — the real backend workbooks
 * (GET /reports/wfp-simplified.xlsx, /reports/me-comprehensive.xlsx,
 * plus the cohort roster sheet from /admin/cohorts/export.xlsx — the
 * one roster register without its own list page). Fetched with the
 * admin token and saved as a browser download; outcomes announce
 * through the toast channel like every other mutation surface.
 */
import { useState } from "react";
import { toast } from "sonner";
import { Badge, Card, CardHeader } from "@/components/ui";
import { ExportXlsxButton } from "@/components/data/export-xlsx-button";
import {
  downloadMeComprehensiveWorkbook,
  downloadWfpSimplifiedWorkbook,
} from "@/lib/api";
import { Button } from "@/components/ui";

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

  const run = async (
    key: string,
    fetcher: () => Promise<Blob>,
    fileName: string,
  ) => {
    setBusy(key);
    try {
      const blob = await fetcher();
      saveWorkbook(blob, fileName);
      toast.success(`${fileName} downloaded`, {
        description: "The export is recorded in the audit log.",
      });
    } catch (cause) {
      const detail =
        (cause as { detail?: string | null }).detail
        ?? (cause instanceof Error ? cause.message : "The download failed.");
      toast.error("The export was not downloaded", {
        description: detail,
        duration: 8000,
      });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card>
      <CardHeader
        title="Live exports"
        description="Generated from the live database at the moment of download — WFP receives reviewed aggregates only. Roster sheets for communities, participants, facilitators and devices download from their registers."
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
        <ExportXlsxButton
          entity="cohorts"
          fileName="cohorts-export.xlsx"
          label="Cohort roster"
        />
      </div>
    </Card>
  );
}
