"use client";

/**
 * Community record actions — edit, archive/restore, add cohort,
 * assign device. Live forms against the deployed write API.
 * On success, `onRefresh` reloads the community resource.
 */
import { useEffect, useState } from "react";
import { Button, ConfirmDialog } from "@/components/ui";
import {
  assignDevice,
  createCohort,
  getDevices,
  patchCommunity,
  type DeviceOut,
} from "@/lib/api";

const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary";

export function CommunityActions({
  communityCode,
  active,
  onRefresh,
}: {
  communityCode: string;
  active: boolean;
  onRefresh: () => void;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [cohortOpen, setCohortOpen] = useState(false);
  const [deviceOpen, setDeviceOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <>
      <span className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" onClick={() => { setError(null); setEditOpen(true); }}>
          Edit
        </Button>
        {active ? (
          <Button variant="secondary" onClick={() => { setError(null); setArchiveOpen(true); }}>
            Archive
          </Button>
        ) : (
          <Button
            variant="secondary"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError(null);
              try {
                await patchCommunity(communityCode, { active: true });
                onRefresh();
              } catch (cause) {
                setError((cause as { detail?: string | null }).detail ?? "The request failed.");
              } finally {
                setBusy(false);
              }
            }}
          >
            Restore
          </Button>
        )}
        <Button variant="secondary" onClick={() => { setError(null); setCohortOpen(true); }}>
          Add cohort
        </Button>
        <Button variant="secondary" onClick={() => { setError(null); setDeviceOpen(true); }}>
          Assign device
        </Button>
      </span>

      {error ? (
        <p
          role="alert"
          aria-live="polite"
          className="w-full basis-full text-xs font-medium text-warning"
        >
          {error}
        </p>
      ) : null}

      <EditDialog
        open={editOpen}
        communityCode={communityCode}
        onClose={() => setEditOpen(false)}
        onSaved={() => { setEditOpen(false); onRefresh(); }}
        onError={setError}
      />

      <ConfirmDialog
        open={archiveOpen}
        title={`Archive ${communityCode}?`}
        description="Archived communities keep every record and stay readable, but are excluded from active delivery views. Restore is one click."
        confirmLabel="Archive community"
        busy={busy}
        onConfirm={async () => {
          setBusy(true);
          setError(null);
          try {
            await patchCommunity(communityCode, { active: false });
            setArchiveOpen(false);
            onRefresh();
          } catch (cause) {
            setError((cause as { detail?: string | null }).detail ?? "The request failed.");
          } finally {
            setBusy(false);
          }
        }}
        onCancel={() => setArchiveOpen(false)}
      />

      <CohortDialog
        open={cohortOpen}
        communityCode={communityCode}
        onClose={() => setCohortOpen(false)}
        onSaved={() => { setCohortOpen(false); onRefresh(); }}
        onError={setError}
      />

      <DeviceDialog
        open={deviceOpen}
        communityCode={communityCode}
        onClose={() => setDeviceOpen(false)}
        onSaved={() => { setDeviceOpen(false); onRefresh(); }}
        onError={setError}
      />
    </>
  );
}

function EditDialog({
  open,
  communityCode,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  communityCode: string;
  onClose: () => void;
  onSaved: () => void;
  onError: (e: string | null) => void;
}) {
  const [ward, setWard] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  // Ward and notes are the commonly corrected fields; codes and the
  // hierarchy are stable — full editing arrives with roster management.
  return (
    <ConfirmDialog
      open={open}
      title={`Edit ${communityCode}`}
      description="Update the ward or delivery notes. Codes and the subcounty hierarchy stay stable."
      confirmLabel="Save changes"
      busy={busy}
      onConfirm={async () => {
        setBusy(true);
        onError(null);
        try {
          await patchCommunity(communityCode, {
            ward: ward.trim() || null,
            notes: notes.trim() || null,
          });
          onSaved();
        } catch (cause) {
          onError((cause as { detail?: string | null }).detail ?? "The request failed.");
        } finally {
          setBusy(false);
        }
      }}
      onCancel={onClose}
    >
      <div className="mt-4 space-y-3">
        <label className="block text-xs font-medium text-muted-foreground">
          Ward
          <input value={ward} onChange={(e) => setWard(e.target.value)} placeholder="Ward" className={inputCls} />
        </label>
        <label className="block text-xs font-medium text-muted-foreground">
          Notes
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="Meeting venue, access notes…" className={inputCls} />
        </label>
      </div>
    </ConfirmDialog>
  );
}

function CohortDialog({
  open,
  communityCode,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  communityCode: string;
  onClose: () => void;
  onSaved: () => void;
  onError: (e: string | null) => void;
}) {
  const [groupCode, setGroupCode] = useState("");
  const [audience, setAudience] = useState<"" | "MIL" | "HUSBAND" | "PBW">("");
  const [name, setName] = useState("");
  const [roster, setRoster] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!/^[A-Z0-9-]{3,32}$/.test(groupCode) || !audience || !name.trim()) return;
    setBusy(true);
    onError(null);
    try {
      await createCohort(communityCode, {
        group_code: groupCode,
        audience,
        cohort_name: name.trim(),
        roster_size: Number.parseInt(roster, 10) || 0,
        active: true,
      });
      setGroupCode(""); setAudience(""); setName(""); setRoster("");
      onSaved();
    } catch (cause) {
      onError((cause as { detail?: string | null }).detail ?? "The request failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ConfirmDialog
      open={open}
      title={`Add cohort to ${communityCode}`}
      description="A stable group code — archived, never deleted. Facilitator assignment can follow from the cohort record."
      confirmLabel="Create cohort"
      busy={busy}
      onConfirm={submit}
      onCancel={onClose}
    >
      <div className="mt-4 space-y-3">
        <label className="block text-xs font-medium text-muted-foreground">
          Group code
          <input value={groupCode} onChange={(e) => setGroupCode(e.target.value.toUpperCase())} placeholder="GRP-XXXX-AUD-01" spellCheck={false} className={inputCls} />
        </label>
        <label className="block text-xs font-medium text-muted-foreground">
          Audience
          <select value={audience} onChange={(e) => setAudience(e.target.value as "" | "MIL" | "HUSBAND" | "PBW")} className={inputCls}>
            <option value="">Select…</option>
            <option value="MIL">Mothers-in-Law</option>
            <option value="HUSBAND">Husbands</option>
            <option value="PBW">Pregnant & breastfeeding women</option>
          </select>
        </label>
        <label className="block text-xs font-medium text-muted-foreground">
          Cohort name
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Cohort name" className={inputCls} />
        </label>
        <label className="block text-xs font-medium text-muted-foreground">
          Roster size (optional)
          <input type="number" min={0} value={roster} onChange={(e) => setRoster(e.target.value)} placeholder="18" className={inputCls} />
        </label>
      </div>
    </ConfirmDialog>
  );
}

function DeviceDialog({
  open,
  communityCode,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  communityCode: string;
  onClose: () => void;
  onSaved: () => void;
  onError: (e: string | null) => void;
}) {
  const [devices, setDevices] = useState<DeviceOut[]>([]);
  const [deviceId, setDeviceId] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || devices.length > 0) return;
    getDevices()
      .then((rows) => setDevices(rows.filter((d) => !d.revoked)))
      .catch(() => setDevices([]));
  }, [open, devices.length]);

  const submit = async () => {
    if (!deviceId) return;
    setBusy(true);
    onError(null);
    try {
      await assignDevice(deviceId, { community_code: communityCode });
      setDeviceId("");
      onSaved();
    } catch (cause) {
      onError((cause as { detail?: string | null }).detail ?? "The request failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ConfirmDialog
      open={open}
      title={`Assign a tablet to ${communityCode}`}
      description="The tablet takes the community assignment immediately; cohort-level assignment follows from the cohort record."
      confirmLabel="Assign tablet"
      busy={busy}
      onConfirm={submit}
      onCancel={onClose}
    >
      <label className="mt-4 block text-xs font-medium text-muted-foreground">
        Tablet
        <select value={deviceId} onChange={(e) => setDeviceId(e.target.value)} className={inputCls}>
          <option value="">Select a tablet…</option>
          {devices.map((d) => (
            <option key={d.tablet_device_id} value={d.tablet_device_id}>
              {d.tablet_device_id}
              {d.community_name ? ` · currently ${d.community_name}` : ""}
            </option>
          ))}
        </select>
      </label>
    </ConfirmDialog>
  );
}
