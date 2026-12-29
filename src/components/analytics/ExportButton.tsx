"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { ANALYTICS_AS_OF } from "@/lib/demo/analytics";

/**
 * Export action for analytics pages. The demo build does not generate files;
 * it shows the cut-off and filter scope a real export would inherit so the
 * control is reviewable end-to-end (generation belongs to Reports & exports).
 */
export function ExportButton({ label, scope }: { label: string; scope: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <Button variant="secondary" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        {label}
      </Button>
      {open ? (
        <div className="absolute right-0 top-11 z-20 w-80 rounded-xl border border-border bg-white p-4 shadow-[0_8px_24px_rgba(36,59,53,0.12)]">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Demo build — export preview</p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Reports are generated from Reports &amp; exports with the same cut-off and inherit the active
            filters:
          </p>
          <ul className="mt-2 space-y-1 text-xs text-teal-dark">
            {scope.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <p className="mt-2 border-t border-border/70 pt-2 text-[11px] leading-relaxed text-muted">
            Data received through {ANALYTICS_AS_OF} (EAT) · attempt-level extracts use coded IDs only, never
            names, PINs or phone numbers.
          </p>
        </div>
      ) : null}
    </div>
  );
}
