"use client";

/**
 * LiveSection — renders a page's three designed states from a
 * useLiveResource and guarantees the honest data-source chip:
 *
 *   demo      → demo registry content + "Demo data" chip
 *   loading   → skeleton + "Connecting…" chip
 *   live      → live content + "Live data" chip (teal)
 *   error     → ErrorPanel (Retry) + demo registry beneath + "Demo data"
 *              chip with the failed-fetch note — never a blank page, and
 *              never live+demo rows in one table.
 *   404       → NotFoundPanel instead of a demo fallback: the code simply
 *              does not exist in the live API.
 */
import type { ReactNode } from "react";
import { DataSourceChip } from "./data-source-chip";
import { ErrorPanel, NotFoundPanel } from "./error-retry";
import { ListSkeleton } from "./skeleton";
import type { LiveResource } from "./use-live-resource";

export function LiveSection<T>({
  resource,
  label,
  listHref,
  notFoundCode,
  skeleton,
  renderLive,
  renderDemo,
}: {
  resource: LiveResource<T>;
  /** Feature name for messages, e.g. "device inventory". */
  label: string;
  /** List route, used by the not-found panel ("device" → "/devices"). */
  listHref: string;
  /** Detail pages: the real code requested (shown on live 404). */
  notFoundCode?: string;
  skeleton?: ReactNode;
  renderLive: (data: T) => ReactNode;
  /** Demo registry fallback; return null when the demo data has no such code. */
  renderDemo: () => ReactNode | null;
}) {
  if (resource.phase === "loading") {
    // A re-fetch with the previous data still in hand keeps the page
    // mounted (stale-while-revalidate): the toolbar never flashes away
    // mid-filter, and the connecting chip tells the truth. Only a true
    // first load (no data yet) shows the skeleton.
    if (resource.data !== null) {
      return (
        <>
          <div className="mb-3 flex justify-end">
            <DataSourceChip source="connecting" />
          </div>
          {renderLive(resource.data)}
        </>
      );
    }
    return (
      <>
        <div className="mb-3 flex justify-end">
          <DataSourceChip source="connecting" />
        </div>
        {skeleton ?? <ListSkeleton />}
      </>
    );
  }

  if (resource.phase === "live" && resource.data !== null) {
    return (
      <>
        <div className="mb-3 flex justify-end">
          <DataSourceChip source="live" />
        </div>
        {renderLive(resource.data)}
      </>
    );
  }

  if (resource.phase === "error" && resource.error !== null) {
    if (resource.error.isNotFound) {
      return (
        <NotFoundPanel
          code={notFoundCode ?? label}
          label={label}
          backHref={listHref}
        />
      );
    }
    const demo = renderDemo();
    return (
      <>
        <div className="mb-3 flex justify-end">
          <DataSourceChip
            source="demo"
            note="live fetch failed — showing demo fixtures"
          />
        </div>
        <ErrorPanel
          error={resource.error}
          onRetry={resource.retry}
          label={label}
        />
        {demo}
      </>
    );
  }

  // Demo mode (no API base configured) — and the settled fallback.
  return (
    <>
      <div className="mb-3 flex justify-end">
        <DataSourceChip source="demo" />
      </div>
      {renderDemo()}
    </>
  );
}
