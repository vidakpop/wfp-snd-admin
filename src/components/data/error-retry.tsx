"use client";

/**
 * Error and not-found panels for live-wired pages.
 *
 * ErrorPanel: a live fetch failed (unreachable host, 5xx…) — the page keeps
 * rendering the demo registry beneath this banner so the screen is never a
 * blank hole, and Retry re-attempts the live endpoint.
 *
 * NotFoundPanel: the live API answered 404 for a real code — shown instead
 * of any demo fallback, because the code genuinely does not exist.
 */
import Link from "next/link";
import { Button } from "@/components/ui";
import type { ApiError } from "@/lib/api";

export function ErrorPanel({
  error,
  onRetry,
  label,
}: {
  error: ApiError;
  onRetry: () => void;
  /** What the page calls its data, e.g. "device inventory". */
  label: string;
}) {
  return (
    <div
      role="alert"
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/40 bg-secondary/70 px-5 py-4"
    >
      <div className="max-w-3xl">
        <p className="text-sm font-semibold text-teal-dark">
          Live {label} unavailable — showing demo data below
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          {error.isUnreachable
            ? `Could not reach the API — ${error.message}.`
            : `The live API request failed — ${error.message}${
                error.detail ? `: ${error.detail}` : ""
              }.`}{" "}
          Nothing below is live programme data; retry restores the live view
          when the API responds.
        </p>
      </div>
      <Button variant="secondary" onClick={onRetry}>
        Retry live fetch
      </Button>
    </div>
  );
}

export function NotFoundPanel({
  code,
  label,
  backHref,
}: {
  code: string;
  /** Feature name, e.g. "device". */
  label: string;
  backHref: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-white px-6 py-10 text-center">
      <p className="text-sm font-semibold text-teal-dark">
        No {label} matches {code} in the live API
      </p>
      <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-muted">
        The backend returned 404 for this code. It may be mistyped, or the
        record was never provisioned. Demo fixtures are not shown for
        unknown live codes.
      </p>
      <p className="mt-4">
        <Link
          href={backHref}
          className="text-sm font-medium text-teal hover:underline"
        >
          ← Back to the {label} list
        </Link>
      </p>
    </div>
  );
}
