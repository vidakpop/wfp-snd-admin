"use client";

/**
 * Add facilitator — live modal form (POST /admin/facilitators).
 * On success it broadcasts a "wfp:roster-changed" window event so the
 * roster table reloads its live resource without a full page reload.
 */
import { useEffect, useState } from "react";
import { Button, ConfirmDialog } from "@/components/ui";
import {
  createFacilitator,
  getDevices,
  getFacilitators,
  type DeviceOut,
} from "@/lib/api";
import { suggestFacilitatorCode } from "@/lib/codegen";

const CODE_PATTERN = /^[A-Z0-9-]{3,32}$/;

export function AddFacilitatorButton() {
  /** Write surfaces are hidden for read-only roles — the backend would
   * refuse the action anyway. */
  const canWrite = useCanWrite();

  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [codeTouched, setCodeTouched] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [languages, setLanguages] = useState("samburu");
  const [status, setStatus] = useState<"active" | "on_leave">("active");
  const [deviceId, setDeviceId] = useState("");
  const [loginCode, setLoginCode] = useState("");
  const [devices, setDevices] = useState<DeviceOut[]>([]);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || devices.length > 0) return;
    getDevices()
      .then((rows) => setDevices(rows.filter((d) => !d.revoked)))
      .catch(() => setDevices([]));
  }, [open, devices.length]);

  // FAC-NNN — the next number in the global sequence, suggested once.
  useEffect(() => {
    if (!open || codeTouched) return;
    getFacilitators()
      .then((rows) => {
        if (!codeTouched) setCode(suggestFacilitatorCode(rows.map((r) => r.facilitator_code)));
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  /** After every hook, per the rules of hooks. */
  if (!canWrite) return null;

  const reset = () => {
    setCode("");
    setCodeTouched(false);
    setName("");
    setEmail("");
    setLanguages("samburu");
    setStatus("active");
    setDeviceId("");
    setLoginCode("");
    setFieldError(null);
    setError(null);
  };

  const submit = async () => {
    setFieldError(null);
    setError(null);
    if (!CODE_PATTERN.test(code)) {
      setFieldError("Code: uppercase letters, digits and hyphens (3–32).");
      return;
    }
    if (!name.trim()) {
      setFieldError("Display name is required.");
      return;
    }
    if (loginCode.trim() && !/^\d{4,8}$/.test(loginCode.trim())) {
      setFieldError("Tablet login code: 4–8 digits.");
      return;
    }
    setBusy(true);
    try {
      await createFacilitator({
        facilitator_code: code,
        display_name: name.trim(),
        email: email.trim() || null,
        languages: languages.trim() || "samburu",
        status,
        device_id: deviceId || null,
        login_code: loginCode.trim() || null,
      });
      window.dispatchEvent(new Event("wfp:roster-changed"));
      setDone(`${code} added to the roster.`);
      setOpen(false);
      reset();
    } catch (cause) {
      const message =
        cause instanceof Error
          ? (cause as { detail?: string | null }).detail ?? cause.message
          : "The request failed.";
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button onClick={() => { reset(); setDone(null); setOpen(true); }}>
        Add facilitator
      </Button>
      {done ? (
        <p
          role="status"
          aria-live="polite"
          className="mt-2 self-end text-xs font-medium text-teal"
        >
          {done}
        </p>
      ) : null}
      <ConfirmDialog
        open={open}
        title="Add facilitator"
        description="Stable codes identify staff across sessions and reports — they can never be changed later."
        confirmLabel="Create facilitator"
        busy={busy}
        onConfirm={submit}
        onCancel={() => setOpen(false)}
      >
        <div className="mt-4 space-y-3">
          <label className="block text-xs font-medium text-muted-foreground">
            Facilitator code
            <input
              value={code}
              onChange={(e) => {
                setCodeTouched(true);
                setCode(e.target.value.toUpperCase());
              }}
              placeholder="FAC-… — suggested automatically"
              spellCheck={false}
              className="mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary"
            />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Display name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              className="mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-muted-foreground">
              Languages (comma-separated)
              <input
                value={languages}
                onChange={(e) => setLanguages(e.target.value)}
                placeholder="samburu, sw"
                spellCheck={false}
                className="mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary"
              />
            </label>
            <label className="block text-xs font-medium text-muted-foreground">
              Status
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "active" | "on_leave")
                }
                className="mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors hover:border-primary/40"
              >
                <option value="active">Active</option>
                <option value="on_leave">On leave</option>
              </select>
            </label>
          </div>
          <label className="block text-xs font-medium text-muted-foreground">
            Tablet login code (4–8 digits — typed on the tablet keypad)
            <input
              value={loginCode}
              onChange={(e) => setLoginCode(e.target.value.replace(/\D/g, "").slice(0, 8))}
              placeholder="Optional"
              inputMode="numeric"
              spellCheck={false}
              className="mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary"
            />
            <span className="mt-1 block text-[11px] font-normal text-muted-foreground">
              The code this facilitator types to sign in on their assigned
              tablet. Without one they cannot sign in until it is provisioned.
            </span>
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Tablet (optional — community follows the tablet)
            <select
              value={deviceId}
              onChange={(e) => setDeviceId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors hover:border-primary/40"
            >
              <option value="">No tablet assigned</option>
              {devices.map((d) => (
                <option key={d.tablet_device_id} value={d.tablet_device_id}>
                  {d.tablet_device_id}
                  {d.community_name ? ` · ${d.community_name}` : ""}
                </option>
              ))}
            </select>
          </label>
          {fieldError || error ? (
            <p role="alert" className="text-xs font-medium text-warning">
              {fieldError ?? error}
            </p>
          ) : null}
        </div>
      </ConfirmDialog>
    </>
  );
}
import { useCanWrite } from "@/lib/auth/session";
