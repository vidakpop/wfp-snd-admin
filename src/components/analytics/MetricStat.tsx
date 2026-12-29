import type { ReactNode } from "react";

export type StatTone = "teal" | "amber" | "rose" | "sky" | "gray";

const TONE_TEXT: Record<StatTone, string> = {
  teal: "text-teal",
  amber: "text-amber",
  rose: "text-rose",
  sky: "text-sky",
  gray: "text-teal-dark",
};

/**
 * Compact in-card metric: value with denominator plus inline denominator and
 * exclusion lines (admin brief §10: every metric states its denominator and
 * exclusions inline). Pure presentational — server and client safe.
 */
export function MetricStat({
  label,
  value,
  denominator,
  lines,
  tone = "teal",
}: {
  label: string;
  value: string;
  denominator?: string;
  lines?: string[];
  tone?: StatTone;
}) {
  return (
    <div className="rounded-lg border border-border/70 bg-offwhite px-4 py-3">
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted">{label}</p>
      <p className={`mt-1 text-xl font-semibold ${TONE_TEXT[tone]}`}>
        {value}
        {denominator ? <span className="text-sm font-normal text-muted"> / {denominator}</span> : null}
      </p>
      {lines && lines.length > 0 ? (
        <div className="mt-1 space-y-0.5">
          {lines.map((l) => (
            <p key={l} className="text-[11px] leading-snug text-muted">
              {l}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Interpretation / definition note block (walkthrough DEVELOPER NOTES). */
export function NoteCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-border/70 bg-mint-soft/60 px-4 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-teal">{label}</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">{children}</p>
    </div>
  );
}

/** Effectiveness caveat (admin brief §10: engagement proxies ≠ behaviour change). */
export function EffectivenessNote() {
  return (
    <section className="rounded-xl border border-sky-soft bg-sky-soft px-5 py-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-sky">
        Effectiveness — engagement proxies, not behaviour change
      </p>
      <p className="mt-1.5 max-w-4xl text-xs leading-relaxed text-teal-dark">
        Engagement, accuracy and completion are use and comprehension proxies. Report learning change only
        with approved comparable pre/post or follow-up measures. Repeated attempts, long duration or IVR
        pickup are not evidence of behaviour change.
      </p>
    </section>
  );
}
