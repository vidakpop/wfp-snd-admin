"use client";

/**
 * Facilitator profile — LIVE view (GET /admin/facilitators/{facilitator_code}).
 *
 * Field mapping demo ↔ live (demo Facilitator → FacilitatorDetail):
 *   facilitator_id     → facilitator.facilitator_code
 *   display_name       → facilitator.display_name
 *   status             → facilitator.status
 *   languages          → facilitator.languages
 *   community_id       → facilitator.community_code/_name (derived from the
 *                        facilitator's tablet server-side)
 *   device             → device (DeviceOut; band + versions straight from it)
 *   assignments        → assignments (AssignmentOut — history kept, §03)
 *   sessions / login_history / audit / masked contact → NOT in the live
 *                        API — honest placeholders instead of demo rows.
 */
import Link from "next/link";
import { Badge, Card, CardHeader, PageHeader, StatCard } from "@/components/ui";
import { RequiresEndpointCard } from "@/components/devices/LiveDevicesTable";
import { SyncBandBadge } from "@/components/devices/SyncBandBadge";
import { EntityDangerZone } from "@/components/data/entity-danger-zone";
import { FacilitatorEditButton } from "@/components/facilitators/FacilitatorEditButton";
import {
  deleteFacilitator,
  getFacilitatorDetail,
  type FacilitatorDetail,
} from "@/lib/api";
import { FACILITATORS, communityName } from "@/lib/demo/facilitators";
import { DemoRecordFallback } from "@/components/data/demo-fallback";
import { LiveSection } from "@/components/data/live-section";
import { useLiveResource } from "@/components/data/use-live-resource";
import { DetailSkeleton } from "@/components/data/skeleton";
import { formatUtcDate, formatUtcDateTime, orDash, titleCase } from "@/components/data/format";
import type { BadgeTone } from "@/components/ui";

const STATUS_TONE: Record<string, BadgeTone> = {
  active: "mint",
  on_leave: "amber",
  inactive: "gray",
};

const STATUS_LABEL: Record<string, string> = {
  active: "Active",
  on_leave: "On leave",
  inactive: "Inactive",
};

export function FacilitatorDetailLive({
  facilitatorCode,
}: {
  facilitatorCode: string;
}) {
  const resource = useLiveResource<FacilitatorDetail>(() =>
    getFacilitatorDetail(facilitatorCode),
  );

  return (
    <LiveSection
      resource={resource}
      label="facilitator"
      listHref="/facilitators"
      notFoundCode={facilitatorCode}
      skeleton={<DetailSkeleton />}
      renderLive={(detail) => (
        <FacilitatorDetailLiveContent detail={detail} />
      )}
      renderDemo={() => <FacilitatorDemoRecord code={facilitatorCode} />}
    />
  );
}

/** Fetch-failure fallback: the demo registry record for this facilitator code. */
function FacilitatorDemoRecord({ code }: { code: string }) {
  const facilitator = FACILITATORS.find((f) => f.facilitator_id === code);
  if (!facilitator) return null;
  return (
    <DemoRecordFallback
      code={code}
      title="facilitator"
      rows={[
        { label: "Facilitator", value: `${facilitator.display_name} (${facilitator.facilitator_id})` },
        { label: "Status", value: facilitator.status },
        { label: "Community", value: `${communityName(facilitator.community_id)} (${facilitator.community_id})` },
        { label: "Languages", value: facilitator.languages.join(", ") },
        { label: "Tablet", value: facilitator.device ? facilitator.device.device_id : "—" },
        { label: "Current groups", value: facilitator.assignments.filter((a) => a.state === "current").map((a) => a.group_id).join(", ") || "—" },
      ]}
    />
  );
}

function FacilitatorDetailLiveContent({ detail }: { detail: FacilitatorDetail }) {
  const { facilitator, assignments, device } = detail;
  const currentAssignments = assignments.filter((a) => a.is_current);

  const context = [
    facilitator.community_name
      ? `${facilitator.community_name} (${facilitator.community_code})`
      : "No community derived from a tablet",
    device ? `Device ${device.tablet_device_id}` : "No device assigned",
    facilitator.cohort_codes.length > 0
      ? `Assigned cohorts ${facilitator.cohort_codes.join(" and ")}`
      : "No current cohort assignment",
  ].join(" • ");

  return (
    <>
      <nav
        aria-label="Breadcrumb"
        className="mb-3 flex items-center gap-2 text-xs text-muted"
      >
        <Link href="/facilitators" className="transition-colors hover:text-teal">
          Facilitators
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-teal-dark">
          {facilitator.facilitator_code}
        </span>
      </nav>

      <PageHeader
        title={facilitator.display_name}
        subtitle={`${facilitator.facilitator_code} · staff record, cohort assignments and device ownership — codes and roles only.`}
        actions={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={STATUS_TONE[facilitator.status] ?? "gray"}>
              {STATUS_LABEL[facilitator.status] ?? titleCase(facilitator.status)}
            </Badge>
            <FacilitatorEditButton facilitator={facilitator} />
          </span>
        }
      />

      <p className="mb-3 text-sm text-muted">{context}</p>

      <p className="mb-6 text-xs text-muted-foreground">
        Profile editing arrives with roster management.
      </p>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Current cohorts"
          value={String(currentAssignments.length)}
          hint={`${assignments.length} assignment records kept (transfers preserved)`}
        />
        <StatCard
          label="Languages"
          value={String(facilitator.languages.length)}
          hint={facilitator.languages.map((l) => titleCase(l)).join(", ") || "—"}
        />
        <StatCard
          label="Tablet"
          value={device ? device.tablet_device_id : "—"}
          hint={device ? `${device.asset_tag ?? "no asset tag"} · ${device.community_name ?? "no community"}` : "No device assigned"}
        />
        <StatCard
          label="Last tablet sync"
          value={device ? formatUtcDate(device.last_sync_at_utc) : "—"}
          tone={
            device && (device.last_sync_at_utc === null || device.sync_band === "stale")
              ? "rose"
              : "teal"
          }
          hint={
            device
              ? device.last_sync_at_utc === null
                ? "Never connected"
                : `${device.days_since_sync ?? "—"} days ago · band ${device.sync_band}`
              : "No device to report"
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader
              title="Assignment history"
              description="Facilitator assignments per cohort with validity window — replacements and transfers are kept, never overwritten."
            />
            <div className="max-w-full overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <caption className="sr-only">
                  Cohort assignments for {facilitator.facilitator_code}
                </caption>
                <thead className="table-head">
                  <tr>
                    <th scope="col" className="px-4 py-3">Cohort</th>
                    <th scope="col" className="px-4 py-3">Facilitator</th>
                    <th scope="col" className="px-4 py-3">Valid from</th>
                    <th scope="col" className="px-4 py-3">Valid to</th>
                    <th scope="col" className="px-4 py-3">State</th>
                    <th scope="col" className="px-4 py-3">Note</th>
                  </tr>
                </thead>
                <tbody>
                  {assignments.map((assignment) => (
                    <tr key={`${assignment.cohort_code}-${assignment.valid_from}`} className="table-row">
                      <td className="table-cell font-mono text-xs font-semibold">
                        <Link
                          href={`/groups/${assignment.cohort_code}`}
                          className="text-teal hover:underline"
                        >
                          {assignment.cohort_code}
                        </Link>
                      </td>
                      <td className="table-cell">{assignment.facilitator_name}</td>
                      <td className="table-cell tabular-nums">
                        {formatUtcDate(assignment.valid_from)}
                      </td>
                      <td className="table-cell tabular-nums">
                        {assignment.valid_to ? formatUtcDate(assignment.valid_to) : "—"}
                      </td>
                      <td className="table-cell">
                        {assignment.is_current ? (
                          <Badge tone="mint">Current</Badge>
                        ) : (
                          <Badge tone="gray">Superseded</Badge>
                        )}
                      </td>
                      <td className="table-cell max-w-[16rem]">
                        <p className="truncate text-xs text-muted" title={assignment.note ?? undefined}>
                          {orDash(assignment.note)}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {assignments.length === 0 ? (
              <p className="px-5 py-4 text-sm text-muted">
                No assignment records for this facilitator yet.
              </p>
            ) : null}
          </Card>

          <RequiresEndpointCard
            title="Session record"
            description="Attendance, session completion checklist, content version and jingle play per delivered session."
            endpoint="the analytics release"
          />
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Profile"
              description="Staff facts as provisioned in the roster."
            />
            <dl className="divide-y divide-border/70">
              <ProfileRow label="Facilitator code">
                <span className="font-mono text-xs">{facilitator.facilitator_code}</span>
              </ProfileRow>
              <ProfileRow label="Display name">{facilitator.display_name}</ProfileRow>
              <ProfileRow label="Status">
                <Badge tone={STATUS_TONE[facilitator.status] ?? "gray"}>
                  {STATUS_LABEL[facilitator.status] ?? titleCase(facilitator.status)}
                </Badge>
              </ProfileRow>
              <ProfileRow label="Languages">
                {facilitator.languages.map((l) => titleCase(l)).join(", ") || "—"}
              </ProfileRow>
              <ProfileRow label="Tablet sign-in code">
                {facilitator.login_code ? (
                  <span
                    className="font-mono text-xs font-semibold tracking-widest text-teal-dark"
                    title="Typed on the tablet's sign-in keypad"
                  >
                    {facilitator.login_code}
                  </span>
                ) : (
                  <span className="text-muted">
                    Not provisioned — they cannot sign in on a tablet until one
                    is set (Edit facilitator)
                  </span>
                )}
              </ProfileRow>
              <ProfileRow label="Community">
                {facilitator.community_name ? (
                  <Link
                    href={`/communities/${facilitator.community_code}`}
                    className="text-teal hover:underline"
                  >
                    {facilitator.community_name}
                  </Link>
                ) : (
                  "—"
                )}
              </ProfileRow>
            </dl>
          </Card>

          {device ? (
            <Card>
              <CardHeader
                title="Facilitator tablet"
                description="Community and cohort delivery derive from this tablet."
                actions={
                  <SyncBandBadge
                    band={device.last_sync_at_utc === null ? "never" : device.sync_band}
                  />
                }
              />
              <dl className="divide-y divide-border/70">
                <ProfileRow label="Device">
                  <Link
                    href={`/devices/${device.tablet_device_id}`}
                    className="font-mono text-xs text-teal hover:underline"
                  >
                    {device.tablet_device_id}
                  </Link>
                </ProfileRow>
                <ProfileRow label="Asset tag">{orDash(device.asset_tag)}</ProfileRow>
                <ProfileRow label="Group">
                  {device.group_cohort_id ? (
                    <Link
                      href={`/groups/${device.group_cohort_id}`}
                      className="text-teal hover:underline"
                    >
                      {device.group_cohort_id}
                    </Link>
                  ) : (
                    orDash(null)
                  )}
                </ProfileRow>
                <ProfileRow label="APK version">{orDash(device.apk_version)}</ProfileRow>
                <ProfileRow label="Package">{orDash(device.active_package_version)}</ProfileRow>
                <ProfileRow label="Roster">{orDash(device.roster_version)}</ProfileRow>
                <ProfileRow label="Last sync">
                  {formatUtcDateTime(device.last_sync_at_utc)}
                </ProfileRow>
              </dl>
            </Card>
          ) : (
            <Card>
              <CardHeader title="Facilitator tablet" description="No tablet is assigned to this facilitator." />
              <p className="px-5 py-4 text-sm text-muted">
                Community and cohort delivery follow the assigned
                tablet, so neither can be shown without one.
              </p>
            </Card>
          )}
        </div>
      </div>

      <EntityDangerZone
        entityLabel="Facilitator"
        code={facilitator.facilitator_code}
        consequence={`This permanently removes ${facilitator.display_name} (${facilitator.facilitator_code}) from the staff roster. Any assignment record — current or historical — will block the delete and list the cohort codes; the preserved replacement and transfer history (§03) is never destroyed.`}
        action={() => deleteFacilitator(facilitator.facilitator_code)}
        listHref="/facilitators"
      />
    </>
  );
}

function ProfileRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-2.5">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted">
        {label}
      </dt>
      <dd className="text-right text-sm text-teal-dark">{children}</dd>
    </div>
  );
}
