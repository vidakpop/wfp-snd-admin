import { fmt } from "@/lib/demo/analytics";

export type BandTone = "teal" | "mint" | "amber" | "rose" | "sky" | "gray";

export interface Band {
  label: string;
  count: number;
  tone: BandTone;
}

const TONE_BG: Record<BandTone, string> = {
  teal: "bg-teal",
  mint: "bg-mint",
  amber: "bg-amber",
  rose: "bg-rose",
  sky: "bg-sky",
  gray: "bg-border",
};

/**
 * Horizontal distribution bar with labelled counts — used for latency bands,
 * attempts-to-correct and active-time distributions. Pure presentational,
 * usable from server and client components.
 */
export function BandBar({ bands, caption }: { bands: Band[]; caption?: string }) {
  const total = bands.reduce((a, b) => a + b.count, 0);
  if (total === 0) {
    return (
      <p className="text-xs text-muted">
        {caption ? `${caption} — ` : ""}No received responses in this scope (—). Pending device data is
        never shown as zero.
      </p>
    );
  }
  return (
    <div>
      {caption ? <p className="mb-1.5 text-xs font-medium text-muted">{caption}</p> : null}
      <div
        role="img"
        aria-label={`${caption ?? "Distribution"}: ${bands
          .map((b) => `${b.label} ${b.count}`)
          .join(", ")}`}
        className="flex h-2.5 w-full overflow-hidden rounded-full bg-offwhite"
      >
        {bands
          .filter((b) => b.count > 0)
          .map((b) => (
            <div
              key={b.label}
              title={`${b.label}: ${fmt(b.count)}`}
              className={TONE_BG[b.tone]}
              style={{ width: `${(b.count / total) * 100}%` }}
            />
          ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {bands.map((b) => (
          <li key={b.label}>
            <span
              aria-hidden="true"
              className={`mr-1.5 inline-block h-2 w-2 rounded-sm align-middle ${TONE_BG[b.tone]}`}
            />
            {b.label}
            <span className="ml-1 font-medium text-teal-dark">{fmt(b.count)}</span>
            <span className="ml-0.5">({Math.round((b.count / total) * 100)}%)</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
