"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

/**
 * "Export summary" action (design p27). Demo mode: exports run in the
 * connected environment; the portal shows the export policy instead of
 * pretending to download — aggregated by default, no contact numbers, no PIN.
 */
export function ExportSummaryButton({ campaignId }: { campaignId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <Button variant="secondary" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        Export summary
      </Button>
      {open ? (
        <div
          className="absolute right-0 top-full z-10 mt-2 w-80 rounded-xl border border-border bg-white p-4 text-xs leading-relaxed text-muted shadow-[0_8px_24px_rgba(36,59,53,0.12)]"
        >
          <p className="font-semibold text-teal-dark">
            Aggregated campaign export
          </p>
          <p className="mt-1">
            Demo mode — the export generates in the connected environment
            against approved report templates (IVR report, brief §12).
          </p>
          <p className="mt-2">
            By default the campaign summary is aggregated: no contact numbers,
            no PIN, no names. Detail views stay internal; the export is
            logged in the audit trail for{" "}
            <span className="font-medium text-teal-dark">{campaignId}</span>.
          </p>
        </div>
      ) : null}
    </div>
  );
}
