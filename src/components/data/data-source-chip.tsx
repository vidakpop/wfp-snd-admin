/**
 * Data-source chip — the honest label every wired page must carry.
 * "Live data" (teal) when rows come from the FastAPI backend; "Demo data"
 * when the page serves the demo registry (no API base configured, or a
 * live fetch failed). Hook-free on purpose: server demo pages render it
 * statically, client live sections render it from resource state.
 */

export type DataSource = "live" | "demo" | "connecting";

const DOT_CLASS: Record<DataSource, string> = {
  live: "bg-teal",
  demo: "bg-amber",
  connecting: "bg-muted",
};

const LABEL: Record<DataSource, string> = {
  live: "Live data",
  demo: "Demo data",
  connecting: "Connecting to live data…",
};

export function DataSourceChip({
  source,
  note,
}: {
  source: DataSource;
  /** Extra honesty for the degraded case, e.g. "live fetch failed — showing demo fixtures". */
  note?: string | null;
}) {
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1 text-xs font-medium text-teal-dark"
      title={note ?? (source === "live" ? "Rows come from the live FastAPI backend" : "Deterministic demo fixtures — not live programme data")}
    >
      <span className={`h-2 w-2 rounded-full ${DOT_CLASS[source]}`} aria-hidden />
      {LABEL[source]}
      {note ? (
        <span className="font-normal text-muted">· {note}</span>
      ) : null}
    </span>
  );
}
