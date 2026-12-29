"use client";

/**
 * Inline load-failure banner for live sections that must NOT fall back to
 * demo fixtures — the staff roster and the audit trail. Administration
 * data is security-sensitive: a failed fetch shows an honest "could not
 * be loaded" banner with Retry, never fabricated rows. (The shared
 * ErrorPanel assumes demo data beneath it, so it is deliberately not
 * used here.)
 */
import { Button } from "@/components/ui";
import type { ApiError } from "@/lib/api";

export function LoadErrorBanner({
  label,
  error,
  onRetry,
}: {
  /** What failed, e.g. "The staff list". */
  label: string;
  error: ApiError;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/40 bg-secondary/70 px-5 py-4"
    >
      <div className="max-w-3xl">
        <p className="text-sm font-semibold text-teal-dark">
          {label} could not be loaded
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          {error.isUnreachable
            ? `Could not reach the server — ${error.message}.`
            : `The request failed — ${error.message}${error.detail ? `: ${error.detail}` : ""}.`}
          {" "}
          Nothing here is invented — Retry reloads the real data once the
          server responds.
        </p>
      </div>
      <Button variant="secondary" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}
