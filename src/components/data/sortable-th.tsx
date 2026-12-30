"use client";

/**
 * Sortable table header — the register tables' column sort. Click cycles
 * asc → desc; the active column carries aria-sort and a chevron so screen
 * readers and scanners both see the order. Sorting is client-side over the
 * loaded rows (the registers hold full row sets), so it needs no backend
 * support and stays instant.
 */
import { ChevronsUpDown, ChevronUp, ChevronDown } from "lucide-react";
import { cn } from "cn";

export type SortState = { key: string; dir: "asc" | "desc" } | null;

/** Click handler contract: toggle the column (asc first, then desc). */
export function toggleSort(
  sort: SortState,
  key: string,
): SortState {
  if (sort?.key === key) {
    return sort.dir === "asc" ? { key, dir: "desc" } : null;
  }
  return { key, dir: "asc" };
}

/** Locale-aware comparator for the common string/number cell types. */
export function compareCells(
  a: string | number | null | undefined,
  b: string | number | null | undefined,
): number {
  const na = a === null || a === undefined || a === "" ? null : a;
  const nb = b === null || b === undefined || b === "" ? null : b;
  if (na === null && nb === null) return 0;
  if (na === null) return 1; // empties last regardless of direction
  if (nb === null) return -1;
  if (typeof na === "number" && typeof nb === "number") return na - nb;
  return String(na).localeCompare(String(nb), "en", { numeric: true });
}

export function SortableTh({
  label,
  sortKey,
  sort,
  onSort,
  className = "",
}: {
  label: string;
  /** Row field identifier for this column. */
  sortKey: string;
  sort: SortState;
  onSort: (sort: SortState) => void;
  className?: string;
}) {
  const active = sort?.key === sortKey;
  return (
    <th
      scope="col"
      aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
      className={cn("px-4 py-3 text-left", className)}
    >
      <button
        type="button"
        onClick={() => onSort(toggleSort(sort, sortKey))}
        className={cn(
          "inline-flex items-center gap-1 rounded text-xs font-semibold uppercase tracking-wide transition-colors hover:text-teal",
          active ? "text-teal" : "text-muted",
        )}
      >
        {label}
        {active ? (
          sort.dir === "asc" ? (
            <ChevronUp className="size-3.5" aria-hidden />
          ) : (
            <ChevronDown className="size-3.5" aria-hidden />
          )
        ) : (
          <ChevronsUpDown className="size-3.5 opacity-50" aria-hidden />
        )}
      </button>
    </th>
  );
}
