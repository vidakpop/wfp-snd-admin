/**
 * Trends — weekly completions (sparkline-style divs) plus a per-module table
 * of completion, active time, replay/skip and first-attempt accuracy. No
 * chart libraries; bars are plain divs and every value stays readable as text.
 */
import { Badge, Card, CardHeader, EmptyState } from "@/components/ui";
import { formatMinutes, type ModuleTrend, type WeeklyCompletion } from "./metrics";

export function TrendsPanel({
  weekly,
  trends,
}: {
  weekly: WeeklyCompletion[];
  trends: ModuleTrend[];
}) {
  const max = Math.max(...weekly.map((w) => w.completed ?? 0), 1);
  return (
    <Card>
      <CardHeader
        title="Learning trends by module"
        description="Completion, active learning time, replay/skip and first-attempt accuracy · compare audiences and languages only where comparable."
      />
      <p className="px-5 pt-5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Completions recorded per week
      </p>
      <div className="flex items-end gap-3 px-5 pt-2">
        {weekly.map((week) => (
          <div key={week.week} className="min-w-0 flex-1">
            <p className="text-xs font-semibold tabular-nums text-foreground">
              {week.completed === null ? "—" : week.completed}
            </p>
            <div className="mt-1 h-16 rounded-md bg-secondary/60">
              {week.completed === null ? (
                <div className="h-full w-full rounded-md border border-dashed border-border" />
              ) : (
                <div className="flex h-full items-end">
                  <div
                    className="w-full rounded-md bg-primary transition-[height]"
                    style={{
                      height: `${Math.max(Math.round((week.completed / max) * 100), 6)}%`,
                    }}
                  />
                </div>
              )}
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">{week.label}</p>
          </div>
        ))}
      </div>
      {trends.length === 0 ? (
        <EmptyState
          title="No module activity for the current filters"
          description="Nothing has been received for this slice yet — pending sync or outside the selected scope."
        />
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[680px]">
            <thead className="table-head">
              <tr>
                <th scope="col" className="px-4 py-2.5 text-left">Module</th>
                <th scope="col" className="px-4 py-2.5 text-left">Audience</th>
                <th scope="col" className="px-4 py-2.5 text-left">Completion</th>
                <th scope="col" className="px-4 py-2.5 text-left">Active time</th>
                <th scope="col" className="px-4 py-2.5 text-left">Replays</th>
                <th scope="col" className="px-4 py-2.5 text-left">Skips</th>
                <th scope="col" className="px-4 py-2.5 text-left">First-attempt accuracy</th>
              </tr>
            </thead>
            <tbody>
              {trends.map((trend) => (
                <tr key={trend.module} className="table-row">
                  <td className="table-cell font-medium">{trend.module}</td>
                  <td className="table-cell">
                    <Badge tone="mint">{trend.audienceLabel}</Badge>
                  </td>
                  <td className="table-cell">
                    <div className="flex items-center gap-2">
                      <span className="w-16 shrink-0 font-medium tabular-nums">
                        {trend.started === 0 ? "—" : `${trend.completed} / ${trend.started}`}
                      </span>
                      <div
                        className="h-1.5 w-24 rounded-full bg-secondary"
                        aria-hidden="true"
                      >
                        {trend.completionPct === null ? null : (
                          <div
                            className="h-1.5 rounded-full bg-primary"
                            style={{ width: `${trend.completionPct}%` }}
                          />
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="table-cell">{formatMinutes(trend.activeMinutes)}</td>
                  <td className="table-cell">{trend.replays}</td>
                  <td className="table-cell">{trend.skips}</td>
                  <td className="table-cell">
                    <div className="flex items-center gap-2">
                      <span className="w-10 shrink-0 font-medium tabular-nums">
                        {trend.accuracyPct === null ? "—" : `${trend.accuracyPct}%`}
                      </span>
                      <div
                        className="h-1.5 w-20 rounded-full bg-secondary"
                        aria-hidden="true"
                      >
                        {trend.accuracyPct === null ? null : (
                          <div
                            className="h-1.5 rounded-full bg-primary"
                            style={{ width: `${trend.accuracyPct}%` }}
                          />
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
