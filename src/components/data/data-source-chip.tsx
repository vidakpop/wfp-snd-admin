/**
 * Data-source chip — the honest label for the demo and degraded states.
 * A live production fetch is the normal state and says nothing: no chip
 * in the production chrome. "Demo data" (amber) renders when the page
 * serves the demo registry (no API base configured), and the connecting
 * state renders while the first live fetch is in flight.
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
  if (source === "live" && !note) {
    // Production chrome carries no mode announcement.
    return null;
  }
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1 text-xs font-medium text-teal-dark"
      title={note ?? (source === "live" ? "Rows come from the live server" : "Demo data — not live programme records")}
    >
      <span className={`h-2 w-2 rounded-full ${DOT_CLASS[source]}`} aria-hidden />
      {LABEL[source]}
      {note ? (
        <span className="font-normal text-muted">· {note}</span>
      ) : null}
    </span>
  );
}
