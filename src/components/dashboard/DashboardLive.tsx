"use client";

/**
 * Dashboard. LIVE view (GET /admin/overview + the small list endpoints).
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
 *     endpoints above, never a fabricated learning series.
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import { Badge, Card, CardHeader, EmptyState } from "@/components/ui";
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
import { audienceName, formatEatDateTime } from "@/components/data/format";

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

/**
 * Reading order: is the data current, what needs someone today, then the
 * size of the programme. Each fact appears once.
 */
function DashboardLiveContent({ data }: { data: DashboardLiveData }) {
  const { overview, devices, alerts, cohorts, facilitators } = data;

  return (
    <div className="flex flex-col gap-6">
      <FreshnessLine overview={overview} devices={devices} />

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <FollowUpList alerts={alerts} devices={devices} cohorts={cohorts} />
        </div>
        <ProgrammeFacts overview={overview} facilitators={facilitators} />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TabletSync overview={overview} />
        </div>
        <GroupsByAudience overview={overview} cohorts={cohorts} />
      </div>
    </div>
  );
}

/* ----------------------------------------------------------- freshness --- */

function FreshnessLine({
  overview,
  devices,
}: {
  overview: ProgrammeOverview;
  devices: DeviceOut[];
}) {
  const stale = devices.filter((d) => d.sync_band === "stale");
  const places = [
    ...new Set(stale.map((d) => d.community_name).filter((n): n is string => n !== null)),
  ].sort();
  const lastSync = devices.reduce<string | null>(
    (max, d) =>
      d.last_sync_at_utc !== null && (max === null || d.last_sync_at_utc > max)
        ? d.last_sync_at_utc
        : max,
    null,
  );
  return (
    <p className="max-w-[80ch] text-base text-foreground">
      <span className="font-semibold tabular-nums">
        {overview.devices.synced_30d} of {overview.devices.total} tablets
      </span>{" "}
      have sent data in the last 30 days.{" "}
      {stale.length > 0 ? (
        <Link href="/devices" className="font-medium text-warning underline underline-offset-4">
          {stale.length} overdue{places.length > 0 ? `: ${places.join(", ")}` : ""}
        </Link>
      ) : (
        "None are overdue."
      )}
      <span className="block text-sm text-muted-foreground">
        Latest sync {formatEatDateTime(lastSync)}. Tablets send data when they reach
        network, so recent sessions may be missing.
      </span>
    </p>
  );
}

/* ------------------------------------------------------ programme facts -- */

function ProgrammeFacts({
  overview,
  facilitators,
}: {
  overview: ProgrammeOverview;
  facilitators: FacilitatorListItem[];
}) {
  const { participants, communities, cohorts } = overview;
  const activeFacilitators = facilitators.filter(
    (f) => f.status.toLowerCase() === "active",
  ).length;
  const facts = [
    { label: "Active participants", value: participants.active, of: participants.total, href: "/participants" },
    { label: "Agreed to IVR calls", value: participants.ivr_opted_in, of: participants.total, href: "/ivr" },
    { label: "Active facilitators", value: activeFacilitators, of: facilitators.length, href: "/facilitators" },
    { label: "Active communities", value: communities.active, of: communities.total, href: "/communities" },
    { label: "Groups", value: cohorts.total, of: null, href: "/groups" },
  ];
  return (
    <Card>
      <CardHeader title="Programme" />
      <ul className="divide-y divide-border">
        {facts.map((fact) => (
          <li key={fact.label}>
            <Link
              href={fact.href}
              className="flex items-baseline justify-between gap-4 px-5 py-3 transition-colors hover:bg-secondary/50"
            >
              <span className="text-sm text-muted-foreground">{fact.label}</span>
              <span className="text-lg font-semibold tabular-nums text-foreground">
                {fact.value}
                {fact.of !== null ? (
                  <span className="text-sm font-normal text-muted-foreground"> of {fact.of}</span>
                ) : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ------------------------------------------------------- follow-up list -- */

const FOLLOW_UP_PREVIEW = 6;

interface LiveOpsItem {
  id: string;
  severity: "critical" | "warning" | "info";
  title: string;
  detail: string;
  href: string;
}

function FollowUpList({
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
        title: a.title,
        detail: `${a.affected_ref} · ${a.owner ? `with ${a.owner}` : "nobody assigned"}`,
        href: `/alerts/${a.alert_code}`,
      }));
    const staleDevices: LiveOpsItem[] = devices
      .filter(
        (d) =>
          d.sync_band === "stale" &&
          !d.revoked &&
          // An open alert about this tablet already says so.
          !alerts.some((a) => a.status === "open" && a.affected_ref === d.tablet_device_id),
      )
      .map((d) => ({
        id: d.tablet_device_id,
        severity: "warning",
        title: `${d.tablet_device_id} overdue for sync`,
        detail: `${d.days_since_sync ?? "-"} days since last sync · ${d.community_name ?? "no community"}`,
        href: `/devices/${d.tablet_device_id}`,
      }));
    const unassignedCohorts: LiveOpsItem[] = cohorts
      .filter((c) => c.active && c.facilitator_code === null)
      .map((c) => ({
        id: c.group_code,
        severity: "info",
        title: `${c.cohort_name} has no facilitator`,
        detail: `${c.roster_size} participants · ${c.community_name ?? "no community"}`,
        href: `/groups/${c.group_code}`,
      }));
    const rank = { critical: 0, warning: 1, info: 2 };
    return [...openAlerts, ...staleDevices, ...unassignedCohorts].sort(
      (a, b) => rank[a.severity] - rank[b.severity],
    );
  }, [alerts, devices, cohorts]);

  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? items : items.slice(0, FOLLOW_UP_PREVIEW);

  return (
    <Card>
      <CardHeader title={items.length === 0 ? "Needs follow-up" : `Needs follow-up (${items.length})`} />
      {items.length === 0 ? (
        <EmptyState title="Nothing needs follow-up right now" />
      ) : (
        <ul className="divide-y divide-border">
          {shown.map((item) => (
            <li key={item.id}>
              <Link
                href={item.href}
                className="group grid grid-cols-[5rem_1fr_auto] items-start gap-3 px-5 py-3 transition-colors hover:bg-secondary/50"
              >
                <span>
                  <Badge
                    tone={
                      item.severity === "critical"
                        ? "rose"
                        : item.severity === "warning"
                          ? "amber"
                          : "gray"
                    }
                  >
                    {item.severity === "critical"
                      ? "Critical"
                      : item.severity === "warning"
                        ? "Warning"
                        : "To do"}
                  </Badge>
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-foreground group-hover:text-primary">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">{item.detail}</span>
                </span>
                <ChevronRight
                  aria-hidden
                  className="size-4 self-center text-muted-foreground group-hover:text-primary"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {items.length > FOLLOW_UP_PREVIEW ? (
        <button
          type="button"
          aria-expanded={showAll}
          onClick={() => setShowAll((open) => !open)}
          className="w-full border-t border-border px-5 py-3 text-left text-sm font-medium text-primary hover:bg-secondary/50"
        >
          {showAll ? "Show fewer" : `Show all ${items.length}`}
        </button>
      ) : null}
    </Card>
  );
}

/* --------------------------------------------------------- tablet sync --- */

function TabletSync({ overview }: { overview: ProgrammeOverview }) {
  const { by_band: band, total } = overview.devices;
  const bands = [
    { label: "Within a week", value: band.active, className: "bg-primary" },
    { label: "8 to 28 days ago", value: band.expected, className: "bg-primary/45" },
    { label: "Overdue, more than 28 days", value: band.stale, className: "bg-warning" },
  ];
  return (
    <Card>
      <CardHeader title="When tablets last synced" />
      <div className="px-5 py-5">
        <div aria-hidden className="flex h-4 gap-0.5 overflow-hidden rounded-md bg-secondary">
          {bands
            .filter((b) => b.value > 0)
            .map((b) => (
              <div
                key={b.label}
                className={b.className}
                style={{ width: `${(b.value / Math.max(total, 1)) * 100}%` }}
              />
            ))}
        </div>
        <dl className="mt-4 grid gap-4 sm:grid-cols-3">
          {bands.map((b) => (
            <div key={b.label}>
              <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                <span aria-hidden className={`size-2.5 shrink-0 rounded-sm ${b.className}`} />
                {b.label}
              </dt>
              <dd className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">{b.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Card>
  );
}

/* -------------------------------------------------- groups by audience --- */

function GroupsByAudience({
  overview,
  cohorts,
}: {
  overview: ProgrammeOverview;
  cohorts: CohortListItem[];
}) {
  const rows = Object.keys(overview.cohorts.by_audience)
    .sort()
    .map((audience) => ({
      audience,
      groups: overview.cohorts.by_audience[audience],
      people: cohorts
        .filter((c) => c.audience === audience)
        .reduce((sum, c) => sum + c.roster_size, 0),
    }));
  return (
    <Card>
      <CardHeader title="Groups by audience" />
      <table className="w-full">
        <thead className="table-head">
          <tr>
            <th scope="col" className="px-5 py-2 text-left">Audience</th>
            <th scope="col" className="px-3 py-2 text-right">Groups</th>
            <th scope="col" className="px-5 py-2 text-right">People</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.audience} className="border-b border-border text-sm last:border-b-0">
              <td className="px-5 py-2.5">{audienceName(row.audience)}</td>
              <td className="px-3 py-2.5 text-right tabular-nums">{row.groups}</td>
              <td className="px-5 py-2.5 text-right tabular-nums">{row.people}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
