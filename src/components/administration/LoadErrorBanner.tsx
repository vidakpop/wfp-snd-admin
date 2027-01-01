"use client";

/**
 * A section that could not load, with why and a way to try again. Never
 * falls back to sample rows.
 */
import { Button } from "@/components/ui";
import type { ApiError } from "@/lib/api";
import { errorText } from "@/lib/notify";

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
        <p className="mt-1 text-sm text-muted-foreground">
          {errorText(error)}
        </p>
      </div>
      <Button variant="secondary" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}
