"use client";

/**
 * Live Excel exports, the real backend workbooks
 * (GET /reports/wfp-simplified.xlsx, /reports/me-comprehensive.xlsx,
 * plus the cohort roster sheet from /admin/cohorts/export.xlsx, the
 * one roster register without its own list page). Fetched with the
 * admin token and saved as a browser download; outcomes announce
 * through the toast channel like every other mutation surface.
 */
import { useState } from "react";
import { Button, Card } from "@/components/ui";
import { ExportXlsxButton } from "@/components/data/export-xlsx-button";
import {
  downloadMeComprehensiveWorkbook,
  downloadWfpSimplifiedWorkbook,
} from "@/lib/api";
import { notify } from "@/lib/notify";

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
      notify.success(`${fileName} downloaded`, {
        description: "The export is recorded in the audit log.",
      });
    } catch (cause) {
      notify.error("The export was not downloaded", cause);
    } finally {
      setBusy(null);
    }
  };

  const exports = [
    {
      key: "wfp",
      title: "WFP workbook",
      about: "Programme totals, and a list of every participant by code with group, community and IVR consent. No names or phone numbers.",
      fetcher: downloadWfpSimplifiedWorkbook,
      fileName: "wfp-simplified-participant-metrics.xlsx",
    },
    {
      key: "me",
      title: "M&E workbook",
      about: "Communities, groups, facilitators by name, participants by code, tablets and alerts. For internal use.",
      fetcher: downloadMeComprehensiveWorkbook,
      fileName: "me-comprehensive-workbook.xlsx",
    },
  ] as const;

  return (
    <>
      <Card>
        <ul className="divide-y divide-border">
          {exports.map((x) => (
            <li key={x.key} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-foreground">{x.title}</h2>
                <p className="text-sm text-muted-foreground">{x.about}</p>
              </div>
              <Button
                variant="secondary"
                disabled={busy !== null}
                onClick={() => void run(x.key, x.fetcher, x.fileName)}
              >
                {busy === x.key ? "Preparing…" : "Download"}
              </Button>
            </li>
          ))}
          <li className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Group list</h2>
              <p className="text-sm text-muted-foreground">Every group and its facilitator.</p>
            </div>
            <ExportXlsxButton entity="cohorts" fileName="cohorts-export.xlsx" label="Download" />
          </li>
        </ul>
      </Card>
      <p className="mt-3 text-sm text-muted-foreground">
        Each download is recorded in the audit log. Other lists download from their own pages.
      </p>
    </>
  );
}
