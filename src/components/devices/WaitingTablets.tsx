"use client";

/**
 * Tablets that asked to join. A new tablet shows a code on its first screen;
 * the admin finds the same code here and chooses who will carry the tablet.
 * The server assigns the id and the tablet picks it up within seconds.
 */
import { useCallback, useEffect, useState } from "react";
import { Button, Card, CardHeader, ConfirmDialog } from "@/components/ui";
import { formatEatDateTime } from "@/components/data/format";
import {
  approveDeviceEnrolment,
  getDeviceEnrolments,
  getFacilitators,
  rejectDeviceEnrolment,
  subscribeApiRevalidation,
  type DeviceEnrolment,
  type FacilitatorListItem,
} from "@/lib/api";
import { useCanWrite } from "@/lib/auth/session";
import { errorText, notify } from "@/lib/notify";

const POLL_MS = 10_000;
const FIELD =
  "mt-1.5 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary";

const spaced = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;
const deviceName = (t: DeviceEnrolment) =>
  [t.manufacturer, t.model].filter(Boolean).join(" ") || "Unknown model";

export function WaitingTablets() {
  const canWrite = useCanWrite();
  const [tablets, setTablets] = useState<DeviceEnrolment[] | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [approving, setApproving] = useState<DeviceEnrolment | null>(null);
  const [rejecting, setRejecting] = useState<DeviceEnrolment | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    getDeviceEnrolments()
      .then((rows) => {
        setTablets(rows);
        setFailed(null);
      })
      .catch((cause) => setFailed(errorText(cause)));
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, POLL_MS);
    const unsubscribe = subscribeApiRevalidation(load);
    return () => {
      clearInterval(timer);
      unsubscribe();
    };
  }, [load]);

  const reject = async () => {
    if (!rejecting) return;
    setBusy(true);
    await notify.run(
      {
        loading: "Turning the tablet away…",
        success: `Tablet ${spaced(rejecting.code)} was not approved`,
        error: "The tablet could not be turned away",
      },
      () => rejectDeviceEnrolment(rejecting.install_id),
    );
    setBusy(false);
    setRejecting(null);
  };

  if (!tablets && !failed) return null;

  return (
    <Card className="mb-6">
      <CardHeader
        title={
          tablets?.length
            ? `Waiting for approval (${tablets.length})`
            : "Add a tablet"
        }
        description={
          tablets?.length
            ? "Check that the code matches the one on the tablet's screen, then choose who will carry it."
            : "Install the app on the tablet, open it and connect it to the internet. It appears here for approval."
        }
      />
      {failed ? (
        <p role="alert" className="px-5 py-4 text-sm font-medium text-warning">
          Waiting tablets could not be loaded. {failed}
        </p>
      ) : null}
      {tablets?.length ? (
        <ul className="divide-y divide-border">
          {tablets.map((t) => (
            <li
              key={t.install_id}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-2">
                <p
                  className={`font-mono text-xl font-semibold tracking-wider ${t.connected ? "text-teal" : "text-muted-foreground"}`}
                >
                  {spaced(t.code)}
                </p>
                <div className="min-w-0 text-sm">
                  <p className="font-medium text-foreground">
                    {deviceName(t)}
                    {t.known_device_id ? ` · was ${t.known_device_id}` : ""}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t.connected
                      ? "Connected now"
                      : `Not connected, last seen ${formatEatDateTime(t.last_contact_at_utc)}`}
                    {t.os_version ? ` · Android ${t.os_version}` : ""}
                    {t.apk_version ? ` · app ${t.apk_version}` : ""}
                  </p>
                </div>
              </div>
              {canWrite ? (
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={() => setRejecting(t)}>
                    Turn away
                  </Button>
                  <Button onClick={() => setApproving(t)}>Approve</Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}

      {approving ? (
        <ApproveDialog
          key={approving.install_id}
          tablet={approving}
          onClose={() => setApproving(null)}
        />
      ) : null}
      <ConfirmDialog
        open={rejecting !== null}
        title={`Turn away tablet ${rejecting ? spaced(rejecting.code) : ""}?`}
        description="It gets no groups or content. Someone at the tablet can ask again."
        confirmLabel="Turn away"
        tone="danger"
        busy={busy}
        onConfirm={reject}
        onCancel={() => setRejecting(null)}
      />
    </Card>
  );
}

function ApproveDialog({
  tablet,
  onClose,
}: {
  tablet: DeviceEnrolment;
  onClose: () => void;
}) {
  const known = tablet.known_device_id;
  const [facilitators, setFacilitators] = useState<FacilitatorListItem[] | null>(null);
  const [chosen, setChosen] = useState("");
  const [keepId, setKeepId] = useState(known !== null);
  const [assetTag, setAssetTag] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getFacilitators()
      .then((rows) => {
        setFacilitators(rows);
        // A returning tablet most likely goes back to the same person.
        const holder = known && rows.find((f) => f.device_id === known);
        if (holder) setChosen(holder.facilitator_code);
      })
      .catch((cause) => setError(errorText(cause)));
  }, [known]);

  const facilitator = facilitators?.find((f) => f.facilitator_code === chosen);
  const leaves =
    facilitator?.device_id && !(keepId && facilitator.device_id === known)
      ? facilitator.device_id
      : null;

  const approve = async () => {
    setBusy(true);
    setError(null);
    try {
      const device = await approveDeviceEnrolment(tablet.install_id, {
        facilitator_code: chosen,
        tablet_device_id: keepId ? known : null,
        asset_tag: assetTag.trim() || null,
      });
      notify.success(`Tablet approved as ${device.tablet_device_id}`, {
        description: "It continues by itself within a few seconds.",
      });
      onClose();
    } catch (cause) {
      setError(errorText(cause));
      setBusy(false);
    }
  };

  return (
    <ConfirmDialog
      open
      title={`Approve tablet ${spaced(tablet.code)}`}
      description={`${deviceName(tablet)}. Approve it only if this code is on its screen: the tablet receives participants' names and PINs.`}
      confirmLabel="Approve tablet"
      busy={busy}
      confirmDisabled={!chosen}
      error={error}
      onConfirm={approve}
      onCancel={onClose}
    >
      <div className="mt-4 space-y-4">
        <label className="block text-xs font-medium text-muted-foreground">
          Facilitator
          <select
            value={chosen}
            onChange={(e) => setChosen(e.target.value)}
            disabled={!facilitators}
            className={FIELD}
          >
            <option value="">{facilitators ? "Choose…" : "Loading…"}</option>
            {facilitators?.map((f) => (
              <option key={f.facilitator_code} value={f.facilitator_code}>
                {f.display_name} ({f.facilitator_code})
              </option>
            ))}
          </select>
        </label>
        {leaves ? (
          <p className="text-sm font-medium text-warning">
            {facilitator?.display_name} now uses {leaves}. Approving moves them to
            this tablet, and {leaves} stops receiving their group updates.
          </p>
        ) : null}
        {facilitator && !facilitator.login_code ? (
          <p className="text-sm font-medium text-warning">
            {facilitator.display_name} has no login code yet, so they cannot sign
            in on the tablet. Add one under Facilitators.
          </p>
        ) : null}
        {known ? (
          <fieldset className="space-y-2 text-sm text-foreground">
            <legend className="text-xs font-medium text-muted-foreground">
              Tablet ID
            </legend>
            <label className="flex items-start gap-2">
              <input
                type="radio"
                name="tablet-id"
                className="mt-1"
                checked={keepId}
                onChange={() => setKeepId(true)}
              />
              Keep {known}. Any other tablet using it stops syncing.
            </label>
            <label className="flex items-start gap-2">
              <input
                type="radio"
                name="tablet-id"
                className="mt-1"
                checked={!keepId}
                onChange={() => setKeepId(false)}
              />
              Give it a new ID
            </label>
          </fieldset>
        ) : null}
        <label className="block text-xs font-medium text-muted-foreground">
          IMEI, serial number or label (optional)
          <input
            value={assetTag}
            onChange={(e) => setAssetTag(e.target.value.slice(0, 32))}
            placeholder="Printed on the box or the back of the tablet"
            spellCheck={false}
            className={FIELD}
          />
        </label>
      </div>
    </ConfirmDialog>
  );
}
