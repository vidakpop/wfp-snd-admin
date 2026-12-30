"use client";

/**
 * Export button — the one-click XLSX download for a register. The
 * backend streams a styled one-sheet workbook (GET /admin/<entity>/
 * export.xlsx, audited server-side); this button just fetches it with
 * the portal token, hands the blob to the browser, and reports the
 * outcome through the toast channel like every other mutation.
 *
 * Exports are role-gated server-side (admin or M&E read-only) — the
 * button never guesses; a 403 comes back as an honest toast.
 */
import { useState } from "react";
import { toast } from "sonner";
import { apiDownload } from "@/lib/api";

export function ExportButton({
  entity,
  label,
  fallbackName,
  className = "",
}: {
  /** Route segment under /admin (e.g. "participants"). */
  entity: string;
  label: string;
  fallbackName: string;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      const { blob, filename } = await apiDownload(
        `/admin/${entity}/export.xlsx`,
        fallbackName,
      );
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success(`${filename} downloaded`, {
        description: "The export is recorded in the audit log.",
      });
    } catch (cause) {
      const detail =
        (cause as { detail?: string | null }).detail
        ?? (cause instanceof Error ? cause.message : "The request failed.");
      toast.error("The export was not downloaded", {
        description: detail,
        duration: 8000,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void download()}
      disabled={busy}
      className={`ml-auto inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium text-teal transition-colors hover:border-primary/50 hover:bg-secondary/60 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-4 w-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
      {busy ? "Exporting…" : label}
    </button>
  );
}
