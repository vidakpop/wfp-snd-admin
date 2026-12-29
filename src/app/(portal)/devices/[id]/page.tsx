import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  FreshnessNote,
  PageHeader,
  StatCard,
} from "@/components/ui";
import { DEMO_MODE } from "@/lib/api";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { DeviceDetailLive } from "@/components/devices/DeviceDetailLive";
import { EventReceiptTable } from "@/components/devices/EventReceiptTable";
import { SyncBandBadge } from "@/components/devices/SyncBandBadge";
import { SyncHistoryTable } from "@/components/devices/SyncHistoryTable";
import {
  DEMO_AS_OF,
  daysAgo,
  deviceBand,
  eatDateLabel,
  eatDateTimeLabel,
  getBatches,
  getDevice,
  getEvents,
  type ChecksumResult,
  type PackageDownloadState,
} from "@/lib/demo/devices";

const PACKAGE_LABEL: Record<PackageDownloadState, string> = {
  complete: "Complete",
  pending: "Pending",
  interrupted: "Interrupted",
  "not-started": "Not started",
};

const PACKAGE_TONE: Record<PackageDownloadState, "mint" | "amber" | "rose" | "gray"> = {
  complete: "mint",
  pending: "amber",
  interrupted: "rose",
  "not-started": "gray",
};

const CHECKSUM_LABEL: Record<ChecksumResult, string> = {
  verified: "Verified",
  failed: "Failed",
  pending: "Pending",
  "not-reported": "Not reported",
};

const CHECKSUM_TONE: Record<ChecksumResult, "mint" | "amber" | "rose" | "gray"> = {
  verified: "mint",
  pending: "amber",
  failed: "rose",
  "not-reported": "gray",
};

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

export default async function DeviceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // Live mode: fetch by the real tablet code client-side (authed session).
  if (!DEMO_MODE) {
    return <DeviceDetailLive deviceId={id} />;
  }

  const device = getDevice(id);
  if (!device) notFound();

  const band = deviceBand(device);
  const batches = getBatches(device.device_id);
  const events = getEvents(device.device_id);
  const awaitingRetry = batches.some((b) => b.retry_state === "awaiting-retry");
  const contentBehind =
    device.content_installed !== null && device.content_installed !== device.content_assigned;

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-muted">
        <Link href="/devices" className="font-medium text-teal hover:underline">
          Devices &amp; sync
        </Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{device.device_id}</span>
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
          Device {device.device_id}
        </p>
        <p className="text-sm text-muted-foreground">
          {device.asset_tag} ·{" "}
          {device.type === "facilitator"
            ? "Facilitator tablet"
            : "Household rotation tablet"}{" "}
          · {device.community}
        </p>
      </div>

      <div className="mb-3 flex justify-end">
        <DataSourceChip source="demo" />
      </div>
      <Card className="mb-6 px-5 py-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <SyncBandBadge band={band} />
          {device.last_successful_sync ? (
            <p className="text-sm text-teal-dark">
              Last successful sync{" "}
              <span className="font-medium">
                {eatDateTimeLabel(device.last_successful_sync)}
              </span>{" "}
              · {daysAgo(device.last_successful_sync)} d ago
            </p>
          ) : (
            <p className="text-sm text-teal-dark">
              Never connected — no successful sync has been recorded
            </p>
          )}
          <Badge tone="sky">Awaiting next sync</Badge>
        </div>
        <p className="mt-2 max-w-3xl text-xs text-muted">
          Current connection and queue size are unknown — the server cannot see a
          disconnected tablet. Overdue is inferred from the agreed cadence, not a
          live connectivity test; an offline device cannot be remotely forced to sync.
        </p>
      </Card>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Installed release"
          value={device.content_installed ?? "—"}
          tone={contentBehind ? "amber" : "teal"}
          hint={
            device.content_installed === null
              ? "Never connected — nothing installed"
              : contentBehind
                ? `Update due — assigned ${device.content_assigned}`
                : "Matches the assigned manifest"
          }
        />
        <StatCard
          label="Assigned release"
          value={device.content_assigned}
          hint="Content package assigned to this cohort"
        />
        <StatCard
          label="Last queue"
          value={device.last_reported_queue === null ? "—" : String(device.last_reported_queue)}
          hint="Last reported by the device — never live"
        />
        <StatCard
          label="Roster"
          value={device.roster_version ?? "—"}
          hint="Roster package version on the device"
        />
      </div>

      <Card className="mb-6">
        <CardHeader
          title="Sync history"
          description="Confirmed server receipt per batch. Accepted + duplicates + quarantined = events received; resends are deduplicated by event_id and never double-counted."
        />
        <SyncHistoryTable batches={batches} />
      </Card>

      <Card className="mb-6">
        <CardHeader
          title="Recent events — device clock vs server receipt"
          description="Client timestamps come from the device clock (drift and out-of-order arrival are expected); received_at is the server's confirmed commit time."
        />
        <EventReceiptTable events={events} />
      </Card>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader
            title="Assignment"
            description="Stable identifiers — history is preserved when devices move."
            actions={
              device.type === "household" ? (
                <Link
                  href={`/devices/custody?device=${device.device_id}`}
                  className="text-xs font-medium text-teal hover:underline"
                >
                  Custody &amp; rotation
                </Link>
              ) : undefined
            }
          />
          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 px-5 py-5">
            <Field label="Asset tag">{device.asset_tag}</Field>
            <Field label="Community">{device.community}</Field>
            <Field label="Group(s)">
              {device.assignments.map((a) => a.group_id).join(", ")}
            </Field>
            <Field label="Custodian">
              {device.custodian_code}
              <span className="capitalize text-muted"> · {device.custodian_kind}</span>
            </Field>
            <Field label="Registered">{eatDateLabel(device.registered_at)}</Field>
          </dl>
        </Card>

        <Card>
          <CardHeader
            title="Package health"
            description="Installed vs assigned manifest, roster and checksum. The tablet retains the last good version when a download or checksum fails."
          />
          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 px-5 py-5">
            <Field label="Installed release">
              {device.content_installed ?? "—"}
              {contentBehind ? (
                <span className="ml-2">
                  <Badge tone="amber">Update due</Badge>
                </span>
              ) : null}
            </Field>
            <Field label="Assigned release">
              {device.content_assigned}
              <span className="text-muted"> · assigned 14 Dec 2026</span>
            </Field>
            <Field label="Roster version">{device.roster_version ?? "—"}</Field>
            <Field label="Checksum">
              <Badge tone={CHECKSUM_TONE[device.content_checksum]}>
                {CHECKSUM_LABEL[device.content_checksum]}
              </Badge>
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
              <Field label="App version">{device.app_version ?? "—"}</Field>
              <Field label="Package download">
                <Badge tone={PACKAGE_TONE[device.package_download]}>
                  {PACKAGE_LABEL[device.package_download]}
                </Badge>
              </Field>
              <Field label="Battery">
                {device.battery_pct !== null ? `${device.battery_pct}%` : "—"}
              </Field>
              <Field label="Storage free">
                {device.storage_free_gb !== null ? `${device.storage_free_gb} GB` : "—"}
              </Field>
              <Field label="Last attempt">
                {device.last_attempt ? eatDateTimeLabel(device.last_attempt) : "—"}
              </Field>
              <Field label="Last error">
                {device.last_error_code ? (
                  <>
                    <span className="font-mono text-xs">{device.last_error_code}</span>
                    {device.last_error_at ? (
                      <span className="text-muted">
                        {" "}
                        · {eatDateTimeLabel(device.last_error_at)}
                      </span>
                    ) : null}
                  </>
                ) : (
                  "None reported"
                )}
              </Field>
              <Field label="Retry">
                {awaitingRetry
                  ? "Device retrying with exponential backoff — unacknowledged data is retained until the server confirms durable commit"
                  : device.last_successful_sync
                    ? "No retry pending"
                    : "—"}
              </Field>
            </dl>
          </Card>
        </div>
      </div>

      {/* Admin brief §14 security: lost/stolen device revocation takes
          effect when the device next contacts the server (401_REVOKED
          locks the app). Demo-mode action — the FastAPI backend enforces. */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-teal-dark">
              Lost or stolen device
            </h2>
            <p className="mt-1 max-w-2xl text-xs text-muted">
              Revocation locks the app at the next server contact
              (401_REVOKED) and queues a wipe of locally-held roster keys on
              the next successful sync. Unsynced event data stays encrypted on
              device until then — revocation never deletes undelivered
              records.
            </p>
          </div>
          <Button
            variant="danger"
            className="cursor-not-allowed opacity-60"
          >
            Revoke device (backend)
          </Button>
        </div>
      </Card>

      <FreshnessNote asOf={eatDateTimeLabel(DEMO_AS_OF)} />
    </>
  );
}
