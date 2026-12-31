"use client";

/**
 * Community record actions — edit, archive/restore, add cohort,
 * assign device. Live forms against the deployed write API.
 * On success, `onRefresh` reloads the community resource and every
 * action announces itself through a toast (the inline status line
 * stays for the aria-live record).
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button, ConfirmDialog } from "@/components/ui";
import {
  OTHER_WARD,
  SAMBURU_COUNTY,
  SAMBURU_SUBCOUNTIES,
  wardsForSubcounty,
} from "@/lib/geo";
import {
  assignDevice,
  createCohort,
  getDevices,
  patchCommunity,
  type CommunityOut,
  type DeviceOut,
} from "@/lib/api";

const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary";

export function CommunityActions({
  community,
  onRefresh,
}: {
  community: CommunityOut;
  onRefresh: () => void;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [cohortOpen, setCohortOpen] = useState(false);
  const [deviceOpen, setDeviceOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** Write surfaces are hidden for read-only roles — the backend would
   * refuse the action anyway. */
  const canWrite = useCanWrite();
  if (!canWrite) return null;

  const fail = (cause: unknown, what: string): void => {
    const message =
      (cause as { detail?: string | null }).detail
      ?? (cause instanceof Error ? cause.message : "The request failed.");
    setError(message);
    toast.error(what, { description: message, duration: 8000 });
  };

  return (
    <>
      <span className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" onClick={() => { setError(null); setEditOpen(true); }}>
          Edit
        </Button>
        {community.active ? (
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
                await patchCommunity(community.community_code, { active: true });
                toast.success(`Community ${community.community_code} restored.`);
                onRefresh();
              } catch (cause) {
                fail(cause, "The community was not restored");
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
        community={community}
        onClose={() => setEditOpen(false)}
        onSaved={() => { setEditOpen(false); onRefresh(); }}
        onError={setError}
      />

      <ConfirmDialog
        open={archiveOpen}
        title={`Archive ${community.community_code}?`}
        description="Archived communities keep every record and stay readable, but are excluded from active delivery views. Restore is one click."
        confirmLabel="Archive community"
        focusCancel
        busy={busy}
        onConfirm={async () => {
          setBusy(true);
          setError(null);
          try {
            await patchCommunity(community.community_code, { active: false });
            setArchiveOpen(false);
            toast.success(`Community ${community.community_code} archived.`);
            onRefresh();
          } catch (cause) {
            fail(cause, "The community was not archived");
          } finally {
            setBusy(false);
          }
        }}
        onCancel={() => setArchiveOpen(false)}
      />

      <CohortDialog
        open={cohortOpen}
        communityCode={community.community_code}
        onClose={() => setCohortOpen(false)}
        onSaved={() => { setCohortOpen(false); onRefresh(); }}
        onError={setError}
      />

      <DeviceDialog
        open={deviceOpen}
        communityCode={community.community_code}
        onClose={() => setDeviceOpen(false)}
        onSaved={() => { setDeviceOpen(false); onRefresh(); }}
        onError={setError}
      />
    </>
  );
}

function EditDialog({
  open,
  community,
  onClose,
  onSaved,
  onError,
}: {
  open: boolean;
  community: CommunityOut;
  onClose: () => void;
  onSaved: () => void;
  onError: (e: string | null) => void;
}) {
  const [displayName, setDisplayName] = useState(community.display_name);
  const [county, setCounty] = useState(community.county ?? "");
  const [subcounty, setSubcounty] = useState(community.subcounty ?? "");
  const [ward, setWard] = useState(community.ward ?? "");
  const [wardCustom, setWardCustom] = useState(
    !!community.ward &&
      !wardsForSubcounty(community.subcounty ?? "").includes(community.ward),
  );
  const [defaultLanguage, setDefaultLanguage] = useState(
    community.default_language,
  );
  const [notes, setNotes] = useState(community.notes ?? "");
  const [busy, setBusy] = useState(false);

  // Only send what actually changed; an unchanged field is not supplied
  // (the server treats null as "not supplied", so nothing is ever erased
  // by leaving a field empty).
  const submit = async () => {
    const body: Parameters<typeof patchCommunity>[1] = {};
    if (displayName.trim() !== community.display_name) {
      body.display_name = displayName.trim();
    }
    if (county.trim() !== (community.county ?? "")) {
      body.county = county.trim() || null;
    }
    if (subcounty.trim() !== (community.subcounty ?? "")) {
      body.subcounty = subcounty.trim() || null;
    }
    if (ward.trim() !== (community.ward ?? "")) {
      body.ward = ward.trim() || null;
    }
    if (defaultLanguage !== community.default_language) {
      body.default_language = defaultLanguage;
    }
    if (notes.trim() !== (community.notes ?? "")) {
      body.notes = notes.trim() || null;
    }
    if (Object.keys(body).length === 0) {
      onSaved();
      return;
    }
    setBusy(true);
    onError(null);
    try {
      await patchCommunity(community.community_code, body);
      toast.success(`Community ${community.community_code} updated.`);
      onSaved();
    } catch (cause) {
      const message =
        (cause as { detail?: string | null }).detail
        ?? (cause instanceof Error ? cause.message : "The request failed.");
      onError(message);
      toast.error("The community was not updated", {
        description: message,
        duration: 8000,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <ConfirmDialog
      open={open}
      title={`Edit ${community.display_name}`}
      description="The community code is fixed — cohorts, participants and tablets reference it. Leave a field as-is to keep its current value."
      confirmLabel="Save changes"
      busy={busy}
      confirmDisabled={!displayName.trim()}
      onConfirm={() => void submit()}
      onCancel={onClose}
    >
      <div className="mt-4 space-y-3">
        <label className="block text-xs font-medium text-muted-foreground">
          Display name
          <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className={inputCls} />
        </label>
        <div className="grid grid-cols-3 gap-3">
          <label className="block text-xs font-medium text-muted-foreground">
            County
            <select
              value={county || SAMBURU_COUNTY}
              onChange={(e) => setCounty(e.target.value)}
              className={inputCls}
            >
              <option value={SAMBURU_COUNTY}>{SAMBURU_COUNTY}</option>
            </select>
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Sub-county
            <select
              value={subcounty}
              onChange={(e) => {
                if (e.target.value !== subcounty) {
                  setWard("");
                  setWardCustom(false);
                }
                setSubcounty(e.target.value);
              }}
              className={inputCls}
            >
              <option value="">Select…</option>
              {SAMBURU_SUBCOUNTIES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Ward
            {wardCustom ? (
              <input value={ward} onChange={(e) => setWard(e.target.value)} placeholder="Ward name" className={inputCls} />
            ) : (
              <select
                value={
                  subcounty && wardsForSubcounty(subcounty).includes(ward) ? ward : ""
                }
                onChange={(e) => {
                  if (e.target.value === OTHER_WARD) {
                    setWard("");
                    setWardCustom(true);
                  } else {
                    setWard(e.target.value);
                  }
                }}
                className={inputCls}
              >
                <option value="">{subcounty ? "Select ward…" : "Select sub-county first"}</option>
                {wardsForSubcounty(subcounty).map((w) => (
                  <option key={w} value={w}>{w}</option>
                ))}
                <option value={OTHER_WARD}>Other — type it in</option>
              </select>
            )}
          </label>
        </div>
        <label className="block text-xs font-medium text-muted-foreground">
          Default language
          <select
            value={defaultLanguage}
            onChange={(e) => setDefaultLanguage(e.target.value)}
            className={inputCls}
          >
            <option value="samburu">Samburu</option>
            <option value="sw">Swahili</option>
          </select>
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
        active: true,
      });
      toast.success(`Cohort ${groupCode} created in ${communityCode}.`);
      setGroupCode(""); setAudience(""); setName("");
      onSaved();
    } catch (cause) {
      const message =
        (cause as { detail?: string | null }).detail
        ?? (cause instanceof Error ? cause.message : "The request failed.");
      onError(message);
      toast.error("The cohort was not created", {
        description: message,
        duration: 8000,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <ConfirmDialog
      open={open}
      title={`Add cohort to ${communityCode}`}
      description="A stable group code — permanent once created. Facilitator assignment can follow from the cohort record."
      confirmLabel="Create cohort"
      busy={busy}
      onConfirm={() => void submit()}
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
      </div>
      <p className="text-xs text-muted">
        Participants are added on the group page once it exists — the group&#39;s
        size is the number of people on its roster.
      </p>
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
      toast.success(`Tablet ${deviceId} assigned to ${communityCode}.`);
      setDeviceId("");
      onSaved();
    } catch (cause) {
      const message =
        (cause as { detail?: string | null }).detail
        ?? (cause instanceof Error ? cause.message : "The request failed.");
      onError(message);
      toast.error("The tablet was not assigned", {
        description: message,
        duration: 8000,
      });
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
      onConfirm={() => void submit()}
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
import { useCanWrite } from "@/lib/auth/session";
