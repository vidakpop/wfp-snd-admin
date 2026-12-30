"use client";

/**
 * Device detail — LIVE view (GET /admin/devices/{tablet_device_id}).
 *
 * Field mapping demo ↔ live (demo Device → DeviceOut): see
 * LiveDevicesTable. Panels the live API does not expose yet — sync batch
 * history, event receipts, package download/checksum state and the
 * revocation action — render honest "not yet in the live API" panels
 * instead of demo or fabricated values. Revocation exists as a backend
 * endpoint (POST /admin/devices/{id}/revoke) but is deliberately not
 * wired: it is destructive and belongs to the device service workflow.
 */
import { useState } from "react";
import Link from "next/link";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  PageHeader,
  StatCard,
} from "@/components/ui";
import { RequiresEndpointCard } from "@/components/devices/LiveDevicesTable";
import { SyncBandBadge } from "@/components/devices/SyncBandBadge";
import {
  getDevice,
  restoreDevice,
  revokeDevice,
  type DeviceOut,
} from "@/lib/api";
import { useAdminMutation } from "@/components/data/use-admin-mutation";
import { deviceBand, getDevice as getDemoDevice } from "@/lib/demo/devices";
import { DemoRecordFallback } from "@/components/data/demo-fallback";
import { LiveSection } from "@/components/data/live-section";
import { useLiveResource } from "@/components/data/use-live-resource";
import { DetailSkeleton } from "@/components/data/skeleton";
import { formatUtcDate, formatUtcDateTime, orDash } from "@/components/data/format";
import { useCanWrite } from "@/lib/auth/session";

export function DeviceDetailLive({ deviceId }: { deviceId: string }) {
  const resource = useLiveResource<DeviceOut>(() => getDevice(deviceId));

  return (
    <LiveSection
      resource={resource}
      label="device"
      listHref="/devices"
      notFoundCode={deviceId}
      skeleton={<DetailSkeleton />}
      renderLive={(device) => (
        <DeviceDetailLiveContent device={device} onRefresh={resource.reload} />
      )}
      renderDemo={() => <DeviceDemoRecord code={deviceId} />}
    />
  );
}

/** Fetch-failure fallback: the demo registry record for this tablet code. */
function DeviceDemoRecord({ code }: { code: string }) {
  const device = getDemoDevice(code);
  if (!device) return null;
  return (
    <DemoRecordFallback
      code={code}
      title="device"
      rows={[
        { label: "Device", value: device.device_id },
        { label: "Asset tag", value: device.asset_tag },
        { label: "Type", value: device.type === "facilitator" ? "Facilitator tablet" : "Household rotation tablet" },
        { label: "Community", value: device.community },
        { label: "Group(s)", value: device.assignments.map((a) => a.group_id).join(", ") || "—" },
        { label: "Custodian", value: device.custodian_code ?? "—" },
        { label: "Installed release", value: device.content_installed ?? "—" },
        { label: "Roster version", value: device.roster_version ?? "—" },
        { label: "Sync band", value: deviceBand(device) },
      ]}
    />
  );
}

const LABEL_CLASS = "text-xs font-medium uppercase tracking-wide text-muted";
const VALUE_CLASS = "mt-1 text-sm text-teal-dark";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className={LABEL_CLASS}>{label}</dt>
      <dd className={VALUE_CLASS}>{children}</dd>
    </div>
  );
}

function DeviceDetailLiveContent({
  device,
  onRefresh,
}: {
  device: DeviceOut;
  onRefresh: () => void;
}) {
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [confirmRestore, setConfirmRestore] = useState(false);
  /** Revocation is a write — hidden for read-only roles (the backend
   * would 403 anyway); the status card itself stays informative. */
  const canWrite = useCanWrite();

  const revoke = useAdminMutation(() => revokeDevice(device.tablet_device_id), {
    successMessage: `${device.tablet_device_id} revoked — the app locks at its next server contact.`,
    onDone: () => {
      setConfirmRevoke(false);
      onRefresh();
    },
  });
  const restore = useAdminMutation(
    () => restoreDevice(device.tablet_device_id),
    {
      successMessage: `${device.tablet_device_id} restored.`,
      onDone: () => {
        setConfirmRestore(false);
        onRefresh();
      },
    },
  );

  const band = device.last_sync_at_utc === null ? "never" : device.sync_band;

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-muted">
        <Link href="/devices" className="font-medium text-teal hover:underline">
          Devices &amp; sync
        </Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{device.tablet_device_id}</span>
      </nav>

      <PageHeader
        title="Device detail and sync log"
        subtitle="Separate confirmed server receipt from device-reported state; retry safely without duplicating learning events."
        actions={
          <>
            <Link
              href="/support"
              title="Open support contacts to raise a ticket for this device"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
            >
              Create ticket
            </Link>
            <a
              href="#diagnostics"
              className="inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-teal transition-colors hover:bg-mint-soft"
            >
              View diagnostics
            </a>
          </>
        }
      />

      <div className="mb-2 flex flex-wrap items-baseline gap-x-3">
        <p className="text-lg font-semibold tracking-tight text-foreground">
          Device {device.tablet_device_id}
        </p>
        <p className="text-sm text-muted-foreground">
          {orDash(device.asset_tag)} ·{" "}
          {device.device_profile === "FACILITATOR"
            ? "Facilitator tablet"
            : "Household rotation tablet"}{" "}
          · {device.community_name ?? "no community"}
        </p>
      </div>

      {/* Status strip — walkthrough: "Device detail and sync log" */}
      <Card className="mb-6 px-5 py-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <SyncBandBadge band={band} />
          {device.last_sync_at_utc ? (
            <p className="text-sm text-teal-dark">
              Last successful sync{" "}
              <span className="font-medium">
                {formatUtcDateTime(device.last_sync_at_utc)}
              </span>{" "}
              · {device.days_since_sync ?? "—"} d ago
            </p>
          ) : (
            <p className="text-sm text-teal-dark">
              Never connected — no successful sync has been recorded
            </p>
          )}
          {device.revoked ? (
            <Badge tone="rose">Revoked</Badge>
          ) : (
            <Badge tone="sky">Awaiting next sync</Badge>
          )}
        </div>
        <p className="mt-2 max-w-3xl text-xs text-muted">
          Current connection and queue size are unknown — the server
          cannot see a disconnected tablet. Overdue is inferred from the
          community sync schedule, not a live connectivity test; an offline
          tablet cannot be remotely forced to sync.
        </p>
      </Card>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Installed release"
          value={orDash(device.active_package_version)}
          hint="Content package active on the tablet"
        />
        <StatCard
          label="APK version"
          value={orDash(device.apk_version)}
          hint="Reported by the device"
        />
        <StatCard
          label="Last queue"
          value={device.last_queue_rows === null ? "—" : String(device.last_queue_rows)}
          hint="Last reported by the tablet"
        />
        <StatCard
          label="Roster"
          value={orDash(device.roster_version)}
          hint="Roster package version on the device"
        />
      </div>

      <div className="mb-6">
        <RequiresEndpointCard
          title="Sync history"
          description="Confirmed server receipt per batch. Accepted + duplicates + quarantined = events received; resends are deduplicated by event_id and never double-counted."
          endpoint="the sync history release"
        />
      </div>

      <div className="mb-6">
        <RequiresEndpointCard
          title="Recent events — device clock vs server receipt"
          description="Client timestamps come from the device clock (drift and out-of-order arrival are expected); received_at is the server's confirmed commit time."
          endpoint="the event history release"
        />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader
            title="Assignment"
            description="Stable identifiers — history is preserved when devices move."
          />
          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 px-5 py-5">
            <Field label="Asset tag">{orDash(device.asset_tag)}</Field>
            <Field label="Community">
              {device.community_name ? (
                <>
                  <Link
                    href={`/communities/${device.community_code}`}
                    className="font-medium text-teal hover:underline"
                  >
                    {device.community_name}
                  </Link>
                  <span className="block text-xs text-muted">
                    {device.community_code}
                  </span>
                </>
              ) : (
                "—"
              )}
            </Field>
            <Field label="Cohort">{orDash(device.group_cohort_id)}</Field>
            <Field label="Custodian">{orDash(device.custodian_code)}</Field>
            <Field label="Provisioned">{formatUtcDate(device.provisioned_at_utc)}</Field>
          </dl>
        </Card>

        <Card>
          <CardHeader
            title="Package health"
            description="Installed content, roster and versions as reported by the device."
          />
          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 px-5 py-5">
            <Field label="Active package">
              {orDash(device.active_package_version)}
            </Field>
            <Field label="Roster version">{orDash(device.roster_version)}</Field>
            <Field label="APK version">{orDash(device.apk_version)}</Field>
            <Field label="Checksum">
              <span title="Checksum reporting arrives with the next device build">
                <Badge tone="gray">Not reported</Badge>
              </span>
            </Field>
          </dl>
        </Card>

        <div id="diagnostics" className="scroll-mt-24">
          <Card>
            <CardHeader
              title="Sync diagnostics"
              description="State as reported in the device's last sync — not current."
              actions={<Badge tone="sky">Last reported</Badge>}
            />
            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 px-5 py-5">
              <Field label="Battery">
                {device.battery_pct === null ? "—" : `${device.battery_pct}%`}
              </Field>
              <Field label="Storage free">
                {device.storage_free_gb === null ? "—" : `${device.storage_free_gb} GB`}
              </Field>
              <Field label="Last seen">{formatUtcDateTime(device.last_seen_at_utc)}</Field>
              <Field label="Days since sync">
                {device.days_since_sync === null ? "—" : `${device.days_since_sync} d`}
              </Field>
              <Field label="Revoked">
                {device.revoked ? <Badge tone="rose">Yes</Badge> : <Badge tone="mint">No</Badge>}
              </Field>
            </dl>
          </Card>
        </div>
      </div>

      {/* Admin brief §14 security: revocation takes effect at the next
          server contact (401_REVOKED locks the app) and is reversible
          until then. */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-teal-dark">
              {device.revoked ? "Revoked device" : "Lost or stolen device"}
            </h2>
            <p className="mt-1 max-w-2xl text-xs text-muted">
              {device.revoked
                ? "This tablet is revoked — the app is locked out at its next server contact. Restore only if the tablet is recovered and the revocation was a mistake."
                : "Revoking locks the app at the tablet’s next server contact (401_REVOKED). It can be restored until the tablet actually connects."}
            </p>
            {revoke.message || revoke.error || restore.message || restore.error ? (
              <p
                role="status"
                aria-live="polite"
                className={
                  revoke.error || restore.error
                    ? "mt-2 text-xs font-medium text-warning"
                    : "mt-2 text-xs font-medium text-teal"
                }
              >
                {revoke.error ?? restore.error ?? revoke.message ?? restore.message}
              </p>
            ) : null}
          </div>
          {canWrite ? (
            device.revoked ? (
              <Button
                variant="secondary"
                onClick={() => {
                  restore.clear();
                  setConfirmRestore(true);
                }}
              >
                Restore device
              </Button>
            ) : (
              <Button
                variant="danger"
                onClick={() => {
                  revoke.clear();
                  setConfirmRevoke(true);
                }}
              >
                Revoke device
              </Button>
            )
          ) : null}
        </div>
      </Card>

      <ConfirmDialog
        open={confirmRevoke}
        title={`Revoke ${device.tablet_device_id}?`}
        description="The app locks at this tablet’s next server contact. It stays recoverable until that contact happens — restore is one click away until then."
        confirmLabel="Revoke device"
        focusCancel
        tone="danger"
        busy={revoke.busy}
        onConfirm={revoke.run}
        onCancel={() => setConfirmRevoke(false)}
      />
      <ConfirmDialog
        open={confirmRestore}
        title={`Restore ${device.tablet_device_id}?`}
        description="The tablet returns to normal operation at its next server contact. Only restore if the device is back in trusted hands."
        confirmLabel="Restore device"
        busy={restore.busy}
        onConfirm={restore.run}
        onCancel={() => setConfirmRestore(false)}
      />

      <p className="mt-4 text-xs text-muted-foreground">
        Latest device check-in{" "}
        <span className="font-medium text-foreground">
          {formatUtcDateTime(device.last_seen_at_utc)}
        </span>{" "}
        · recent activity may arrive late
      </p>
    </>
  );
}
