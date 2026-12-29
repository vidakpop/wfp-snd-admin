"use client";

/**
 * Dashboard — LIVE view (GET /admin/overview + the small list endpoints).
 *
 * Field mapping demo ↔ live (DASHBOARD_DEMO → ProgrammeOverview & lists):
 *   demo deviceFacts            → /admin/overview devices{total,synced_30d,by_band} + /admin/devices
 *   demo communities            → overview communities{total,active} + /admin/communities
 *   demo cohortCounts           → overview cohorts{total,by_audience} + /admin/cohorts
 *   demo participantFacts       → overview participants{total,active,ivr_opted_in}
 *   demo alertFacts             → overview alerts{open,acknowledged,resolved,critical_open} + /admin/alerts
 *   demo facilitator roster     → /admin/facilitators
 *   demo moduleFacts/ivrFacts (learning series) → NO live equivalent:
 *     the panel is replaced by honest coverage/band panels computed from the
 *     endpoints above — never a fabricated learning series.
 */
import Link from "next/link";
import { useMemo } from "react";
import { Badge, Card, CardHeader, EmptyState, StatCard } from "@/components/ui";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { DASHBOARD_DEMO } from "@/lib/demo/dashboard";
import {
  getAlerts,
  getCohorts,
  getDevices,
  getFacilitators,
  getProgrammeOverview,
  type AlertOut,
  type CohortListItem,
  type DeviceOut,
  type FacilitatorListItem,
  type ProgrammeOverview,
} from "@/lib/api";
import { LiveSection } from "@/components/data/live-section";
import { useLiveResource } from "@/components/data/use-live-resource";
import { DashboardSkeleton } from "@/components/data/skeleton";
import { formatUtcDateTime } from "@/components/data/format";

interface DashboardLiveData {
  overview: ProgrammeOverview;
  devices: DeviceOut[];
  alerts: AlertOut[];
  cohorts: CohortListItem[];
  facilitators: FacilitatorListItem[];
}

/** Wire the dashboard: live API when configured, demo registry otherwise. */
export function DashboardLive() {
  const resource = useLiveResource<DashboardLiveData>(() =>
    Promise.all([
      getProgrammeOverview(),
      getDevices(),
      getAlerts(),
      getCohorts(),
      getFacilitators(),
    ]).then(([overview, devices, alerts, cohorts, facilitators]) => ({
      overview,
      devices,
      alerts,
      cohorts,
      facilitators,
    })),
  );

  return (
    <LiveSection
      resource={resource}
      label="dashboard"
      listHref="/dashboard"
      skeleton={<DashboardSkeleton />}
      renderLive={(data) => <DashboardLiveContent data={data} />}
      renderDemo={() => <DashboardView data={DASHBOARD_DEMO} />}
    />
  );
}

/* ------------------------------------------------------------------ KPIs -- */

function DashboardLiveContent({ data }: { data: DashboardLiveData }) {
  const { overview, devices, alerts, cohorts, facilitators } = data;

  const activeFacilitators = facilitators.filter(
    (f) => f.status.toLowerCase() === "active",
  ).length;
  const communitiesCovered = new Set(
    facilitators
      .map((f) => f.community_name)
      .filter((name): name is string => name !== null),
  ).size;
  const latestSeen = devices.reduce<string | null>(
    (max, d) =>
      d.last_seen_at_utc !== null && (max === null || d.last_seen_at_utc > max)
        ? d.last_seen_at_utc
        : max,
    null,
  );

  const kpis = [
    {
      key: "devices",
      label: "Devices synced · 30 d",
      value: String(overview.devices.synced_30d),
      denominator: String(overview.devices.total),
      hint: `${overview.devices.by_band.active} active ≤ 7 d · ${overview.devices.by_band.expected} expected · ${overview.devices.by_band.stale} stale`,
      tone: "teal" as const,
      href: "/devices",
    },
    {
      key: "communities",
      label: "Communities",
      value: String(overview.communities.active),
      denominator: String(overview.communities.total),
      hint: "Active communities in the approved hierarchy",
      tone: "teal" as const,
      href: "/communities",
    },
    {
      key: "cohorts",
      label: "Cohorts",
      value: String(overview.cohorts.total),
      hint: audienceHint(overview.cohorts.by_audience),
      tone: "teal" as const,
      href: "/communities",
    },
    {
      key: "participants",
      label: "Participants active",
      value: String(overview.participants.active),
      denominator: String(overview.participants.total),
      hint: `${overview.participants.ivr_opted_in} opted in to IVR`,
      tone: "sky" as const,
      href: "/participants",
    },
    {
      key: "alerts",
      label: "Open alerts",
      value: String(overview.alerts.open),
      hint: `${overview.alerts.critical_open} critical open · ${overview.alerts.acknowledged} acknowledged`,
      tone: overview.alerts.critical_open > 0 ? ("rose" as const) : ("teal" as const),
      href: "/alerts",
    },
    {
      key: "facilitators",
      label: "Facilitators on roster",
      value: String(facilitators.length),
      hint: `${activeFacilitators} active · covering ${communitiesCovered} communities`,
      tone: "teal" as const,
      href: "/facilitators",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi) => (
          <Link
            key={kpi.key}
            href={kpi.href}
            className="block rounded-xl transition-transform duration-200 hover:-translate-y-0.5"
          >
            <StatCard
              label={kpi.label}
              value={kpi.value}
              denominator={kpi.denominator}
              hint={kpi.hint}
              tone={kpi.tone}
            />
          </Link>
        ))}
      </div>

      <LiveFreshnessCard
        overview={overview}
        devices={devices}
        latestSeen={latestSeen}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <RosterCoveragePanel overview={overview} cohorts={cohorts} />
        <LiveOperationalList alerts={alerts} devices={devices} cohorts={cohorts} />
      </div>

      <FleetAndCohortsPanel overview={overview} cohorts={cohorts} />
    </div>
  );
}

function audienceHint(byAudience: Record<string, number>): string {
  const audiences = Object.keys(byAudience).sort();
  return (
    audiences
      .map((audience) => `${byAudience[audience]} ${audience}`)
      .join(" · ") || "No cohorts"
  );
}

/* ----------------------------------------------------------- freshness --- */

function LiveFreshnessCard({
  overview,
  devices,
  latestSeen,
}: {
  overview: ProgrammeOverview;
  devices: DeviceOut[];
  latestSeen: string | null;
}) {
  const staleDevices = devices.filter((d) => d.sync_band === "stale");
  const staleCommunities = [
    ...new Set(
      staleDevices.map((d) => d.community_name).filter((name): name is string => name !== null),
    ),
  ].sort();
  const lastSync = devices.reduce<string | null>(
    (max, d) =>
      d.last_sync_at_utc !== null && (max === null || d.last_sync_at_utc > max)
        ? d.last_sync_at_utc
        : max,
    null,
  );

  return (
    <Card>
      <CardHeader
        title="Data freshness"
        description="The live API reports only data actually received — never presumed live activity. All timestamps are UTC."
      />
      <div className="flex flex-col gap-4 px-5 py-5">
        <p className="text-xs text-muted-foreground">
          Latest device check-in{" "}
          <span className="font-medium text-foreground">
            {formatUtcDateTime(latestSeen)}
          </span>{" "}
          · offline tablets may hold unsynced records
        </p>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <FreshnessFact label="Devices received · last 30 d">
            {overview.devices.synced_30d} / {overview.devices.total}
          </FreshnessFact>
          <FreshnessFact label="Stale devices">
            {staleDevices.length === 0 ? (
              "None"
            ) : (
              <span className="flex items-center gap-2">
                {staleDevices.length}
                <Badge tone="rose">Data incomplete</Badge>
              </span>
            )}
          </FreshnessFact>
          <FreshnessFact label="Last successful sync (fleet)">
            {formatUtcDateTime(lastSync)}
          </FreshnessFact>
          <FreshnessFact label="Late-arrival status">
            {staleCommunities.length === 0
              ? "None — coverage complete for the window"
              : `Possible from ${staleCommunities.join(", ")} — rerun reports when late events arrive`}
          </FreshnessFact>
        </div>
      </div>
    </Card>
  );
}

function FreshnessFact({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
        {children}
      </p>
    </div>
  );
}

/* ---------------------------------------------------- roster coverage ---- */

/**
 * Replaces the demo learning funnel honestly: the live API exposes real
 * roster counts (registered → active → IVR opted-in) but no learning-event
 * series, so reach/engagement steps are labelled as requiring analytics
 * endpoints instead of being fabricated.
 */
function RosterCoveragePanel({
  overview,
  cohorts,
}: {
  overview: ProgrammeOverview;
  cohorts: CohortListItem[];
}) {
  const participants = overview.participants;
  const rosterDenominator = participants.total;
  const pct = (n: number) =>
    rosterDenominator === 0 ? 0 : Math.round((n / rosterDenominator) * 100);
  const steps = [
    { label: "Registered on roster", value: participants.total },
    { label: "Active", value: participants.active },
    { label: "IVR opted-in (consented)", value: participants.ivr_opted_in },
  ];

  return (
    <Card className="lg:col-span-2">
      <CardHeader
        title="Roster coverage"
        description="Real counts from the live API. Session reach and module completion would require analytics endpoints — they are deliberately not estimated here."
      />
      <div className="flex h-3 overflow-hidden rounded-full bg-secondary/60 mx-5">
        {steps.map((step, i) => {
          const width = Math.max(pct(step.value) - (steps[i + 1] ? pct(steps[i + 1].value) : 0), 0);
          return (
            <div
              key={step.label}
              className={["bg-primary/45", "bg-primary/70", "bg-primary"][i] ?? "bg-primary"}
              style={{ width: `${width}%` }}
              title={`${step.label}: ${step.value}`}
            />
          );
        })}
      </div>
      <dl className="grid grid-cols-1 gap-4 px-5 py-5 sm:grid-cols-3">
        {steps.map((step) => (
          <div key={step.label}>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              {step.label}
            </dt>
            <dd className="mt-1 text-sm font-semibold tabular-nums text-foreground">
              {step.value}
              <span className="ml-1 font-normal text-muted-foreground">
                / {rosterDenominator}
              </span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
        {cohorts.length} cohorts carry rosters in {overview.communities.active}{" "}
        active communities · learning engagement series require analytics
        endpoints and are not shown as numbers.
      </p>
    </Card>
  );
}

/* ------------------------------------------------------- follow-up list -- */

interface LiveOpsItem {
  id: string;
  severity: "critical" | "warning" | "info";
  category: string;
  title: string;
  detail: string;
  href: string;
}

function LiveOperationalList({
  alerts,
  devices,
  cohorts,
}: {
  alerts: AlertOut[];
  devices: DeviceOut[];
  cohorts: CohortListItem[];
}) {
  const items = useMemo<LiveOpsItem[]>(() => {
    const openAlerts: LiveOpsItem[] = alerts
      .filter((a) => a.status === "open")
      .map((a) => ({
        id: a.alert_code,
        severity: a.severity === "critical" ? "critical" : "warning",
        category: a.alert_type,
        title: a.title,
        detail: `Affected ${a.affected_kind} ${a.affected_ref}${a.owner ? ` · owner ${a.owner}` : " · unassigned"}`,
        href: `/alerts/${a.alert_code}`,
      }));
    const staleDevices: LiveOpsItem[] = devices
      .filter((d) => d.sync_band === "stale" && !d.revoked)
      .map((d) => ({
        id: d.tablet_device_id,
        severity: "warning",
        category: "Sync",
        title: `${d.tablet_device_id} overdue for sync`,
        detail: `${d.days_since_sync ?? "—"} days since last sync · ${d.community_name ?? "no community"}`,
        href: `/devices/${d.tablet_device_id}`,
      }));
    const unassignedCohorts: LiveOpsItem[] = cohorts
      .filter((c) => c.active && c.facilitator_code === null)
      .map((c) => ({
        id: c.group_code,
        severity: "info",
        category: "Facilitator assignment",
        title: `${c.group_code} has no facilitator`,
        detail: `Active cohort · roster ${c.roster_size} · ${c.community_name ?? "no community"}`,
        href: `/communities/${c.community_code ?? ""}`,
      }));
    return [...openAlerts, ...staleDevices, ...unassignedCohorts];
  }, [alerts, devices, cohorts]);

  return (
    <Card>
      <CardHeader
        title="Priority follow-up"
        description="Open alerts, stale devices and unassigned active cohorts from the live API — click a row to open its record."
        actions={<Badge tone="rose">{items.length} open</Badge>}
      />
      {items.length === 0 ? (
        <EmptyState
          title="No open items"
          description="Nothing needs follow-up right now."
        />
      ) : (
        <ul>
          {items.map((item) => (
            <li key={item.id} className="border-b border-border last:border-b-0">
              <Link
                href={item.href}
                className="group flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-secondary/50"
              >
                <Badge
                  tone={
                    item.severity === "critical"
                      ? "rose"
                      : item.severity === "warning"
                        ? "amber"
                        : "sky"
                  }
                >
                  {item.severity === "critical"
                    ? "Critical"
                    : item.severity === "warning"
                      ? "Warning"
                      : "Info"}
                </Badge>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-foreground group-hover:text-primary">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {item.detail}
                  </span>
                  <span className="mt-0.5 block text-[11px] uppercase tracking-wide text-muted">
                    {item.category}
                  </span>
                </span>
                <span
                  aria-hidden
                  className="self-center text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                >
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/* -------------------------------------------------- fleet & cohort panel -- */

/**
 * Replaces the demo weekly-completion/module-trend series: real device-band
 * and cohort-audience distributions computed from the live endpoints. The
 * per-module learning table is explicitly marked as requiring analytics
 * endpoints — no numbers are invented.
 */
function FleetAndCohortsPanel({
  overview,
  cohorts,
}: {
  overview: ProgrammeOverview;
  cohorts: CohortListItem[];
}) {
  const bands = [
    { label: "Active ≤ 7 d", value: overview.devices.by_band.active, className: "bg-primary" },
    { label: "Expected 8–28 d", value: overview.devices.by_band.expected, className: "bg-primary/60" },
    { label: "Stale > 28 d", value: overview.devices.by_band.stale, className: "bg-primary/30" },
  ];
  const maxBand = Math.max(...bands.map((b) => b.value), 1);
  const audiences = Object.keys(overview.cohorts.by_audience).sort();
  const cohortRows = audiences.map((audience) => ({
    audience,
    count: overview.cohorts.by_audience[audience],
    roster: cohorts
      .filter((c) => c.audience === audience)
      .reduce((sum, c) => sum + c.roster_size, 0),
  }));

  return (
    <Card>
      <CardHeader
        title="Fleet sync bands & cohort rosters"
        description="Computed live from /admin/overview, /admin/cohorts and /admin/devices — UTC, as received."
      />
      <div className="grid gap-8 px-5 py-5 lg:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Devices by sync band
          </p>
          <div className="mt-3 space-y-3">
            {bands.map((band) => (
              <div key={band.label}>
                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-foreground">{band.label}</span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {band.value} / {overview.devices.total}
                  </span>
                </div>
                <div className="mt-1 h-3 rounded-md bg-secondary/60">
                  <div
                    className={`h-full rounded-md ${band.className}`}
                    style={{
                      width: `${Math.max(Math.round((band.value / maxBand) * 100), 4)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Cohorts & roster size by audience
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full">
              <thead className="table-head">
                <tr>
                  <th scope="col" className="px-2 py-2 text-left">Audience</th>
                  <th scope="col" className="px-2 py-2 text-left">Cohorts</th>
                  <th scope="col" className="px-2 py-2 text-left">Roster</th>
                </tr>
              </thead>
              <tbody>
                {cohortRows.map((row) => (
                  <tr key={row.audience} className="table-row">
                    <td className="table-cell font-medium">{row.audience}</td>
                    <td className="table-cell tabular-nums">{row.count}</td>
                    <td className="table-cell tabular-nums">{row.roster}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted">
            Per-module completion, accuracy and weekly trends require
            analytics endpoints — not yet exposed by the live API, so no
            numbers are shown for them.
          </p>
        </div>
      </div>
    </Card>
  );
}
