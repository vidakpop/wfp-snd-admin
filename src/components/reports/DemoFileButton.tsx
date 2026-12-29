"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

/**
 * Demo-only download control for export-history rows. Clicking reveals an
 * inline note instead of a file: historical exports are illustrative in demo
 * mode and no participant data exists to attach.
 */
export function DemoFileButton({
  file,
  label = "Download",
}: {
  file: string;
  label?: string;
}) {
  const [revealed, setRevealed] = useState(false);

  return (
    <div className="flex flex-col items-start gap-1">
      <Button variant="ghost" onClick={() => setRevealed(true)}>
        {label}
      </Button>
      {revealed ? (
        <span role="status" className="max-w-52 text-[11px] leading-snug text-muted">
          Demo — {file} is not attached in demo mode.
        </span>
      ) : null}
    </div>
  );
}
