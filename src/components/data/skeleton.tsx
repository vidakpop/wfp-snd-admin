/**
 * Page-level loading skeletons (built on the vendored shadcn Skeleton).
 * Each mirrors a real page layout — stat card row, then table or detail
 * cards — so live loading never shifts layout once data lands.
 */
import { Skeleton } from "@/components/ui/skeleton";

/* Literal class strings so Tailwind's scanner sees them. */
const STAT_GRID: Record<number, string> = {
  2: "xl:grid-cols-2",
  3: "xl:grid-cols-3",
  4: "xl:grid-cols-4",
};

export function StatRowSkeleton({ count = 4 }: { count?: number }) {
  const gridClass = STAT_GRID[Math.min(Math.max(count, 1), 4)] ?? STAT_GRID[4];
  return (
    <div
      className={`mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 ${gridClass}`}
      aria-hidden
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-lg border border-border bg-card px-4 py-4">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-3 h-7 w-16" />
          <Skeleton className="mt-2 h-3 w-32" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({
  rows = 8,
  cols = 6,
  filterBar = true,
}: {
  rows?: number;
  cols?: number;
  filterBar?: boolean;
}) {
  return (
    <div aria-hidden>
      {filterBar ? <Skeleton className="mb-4 h-10 w-full rounded-lg" /> : null}
      <div className="rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between px-5 py-4">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="border-t border-border/70">
          {Array.from({ length: rows }, (_, r) => (
            <div
              key={r}
              className="flex items-center gap-4 border-b border-border/50 px-5 py-3 last:border-b-0"
            >
              {Array.from({ length: cols }, (_, c) => (
                <Skeleton
                  key={c}
                  className={`h-4 ${c === 0 ? "w-28" : c === cols - 1 ? "ml-auto w-16" : "w-20"}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Default for register pages: stat row + filter bar + table. */
export function ListSkeleton({
  statCount = 4,
  rows = 10,
  cols = 6,
}: {
  statCount?: number;
  rows?: number;
  cols?: number;
}) {
  return (
    <>
      <StatRowSkeleton count={statCount} />
      <TableSkeleton rows={rows} cols={cols} />
    </>
  );
}

/** Detail pages: header strip + stat row + content cards. */
export function DetailSkeleton() {
  return (
    <div aria-hidden>
      <Skeleton className="mb-4 h-20 w-full rounded-xl" />
      <StatRowSkeleton count={4} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="rounded-xl border border-border bg-card p-5">
            <Skeleton className="h-4 w-32" />
            <div className="mt-4 space-y-3">
              {Array.from({ length: 4 }, (_, j) => (
                <Skeleton key={j} className="h-3.5 w-full" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** KPI-grid pages (dashboard): filter bar + KPI cards + panels. */
export function DashboardSkeleton() {
  return (
    <div aria-hidden>
      <Skeleton className="mb-6 h-10 w-full rounded-lg" />
      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="rounded-lg border border-border bg-card px-4 py-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-3 h-7 w-14" />
            <Skeleton className="mt-2 h-3 w-28" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="rounded-xl border border-border bg-card p-5">
            <Skeleton className="h-4 w-36" />
            <div className="mt-4 space-y-3">
              {Array.from({ length: 5 }, (_, j) => (
                <Skeleton key={j} className="h-3.5 w-full" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
