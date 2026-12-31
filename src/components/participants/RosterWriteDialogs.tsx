"use client";

/**
 * Roster write dialogs for participants — add to a specific group
 * (POST /admin/participants with the group preselected) and edit the
 * master-roster details (PATCH /admin/participants/{code}: name,
 * language, status — the code, group, consent and PIN never move here).
 * Names are the RESTRICTED master-roster field (PRV-02): server-side
 * only, audited by field name, never on the tablet.
 */
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/communities/ConfirmDialog";
import { useCanWrite } from "@/lib/auth/session";
import {
  createParticipant,
  patchParticipant,
  type ParticipantOut,
} from "@/lib/api";
import { inputCls, labelCls } from "@/components/groups/GroupWriteDialogs";

const CODE_PATTERN = /^[A-Z0-9-]{3,48}$/;

const errorCls = "whitespace-pre-wrap break-words text-xs font-medium text-warning";

/** Add one participant with the group preselected (group detail roster). */
export function AddParticipantToGroupButton({
  groupCode,
  onAdded,
}: {
  groupCode: string;
  onAdded: () => void;
}) {
  const canWrite = useCanWrite();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [language, setLanguage] = useState<"samburu" | "sw">("samburu");
  const [status, setStatus] = useState<"active" | "inactive">("active");
  const [pin, setPin] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!canWrite) return null;

  const reset = () => {
    setCode("");
    setName("");
    setLanguage("samburu");
    setStatus("active");
    setPin("");
    setFieldError(null);
  };

  const submit = async () => {
    setFieldError(null);
    if (!CODE_PATTERN.test(code)) {
      setFieldError("Code: uppercase letters, digits and hyphens (3–48).");
      return;
    }
    if (pin.trim() && !/^\d{4,8}$/.test(pin.trim())) {
      setFieldError("Register PIN: 4–8 digits.");
      return;
    }
    setBusy(true);
    try {
      await createParticipant({
        participant_code: code,
        group_code: groupCode,
        display_name: name.trim() || null,
        preferred_language: language,
        status,
        pin: pin.trim() || null,
      });
      toast.success(`Participant ${code} added to ${groupCode}.`);
      setOpen(false);
      reset();
      onAdded();
    } catch (cause) {
      const message =
        cause instanceof Error
          ? (cause as { detail?: string | null }).detail ?? cause.message
          : "The request failed.";
      setFieldError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          reset();
          setOpen(true);
        }}
        className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-3 py-1.5 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
      >
        Add participant
      </button>
      {open ? (
        <ConfirmDialog
          open
          title={`Add a participant to ${groupCode}`}
          body={
            <div className="space-y-3">
              <p className="text-sm leading-relaxed text-muted">
                The group fixes the pathway; consent and PIN are separate
                audited workflows and never assumed on create. The code is
                opaque and stable — the tablet register shows a label derived
                from it, never the name.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <label className={labelCls}>
                  Participant code
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder={`${groupCode}-P06`}
                    spellCheck={false}
                    className={inputCls}
                  />
                </label>
                <label className={labelCls}>
                  Roster name (restricted)
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Optional — master roster (PRV-02)"
                    className={inputCls}
                  />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <label className={labelCls}>
                  Language
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as "samburu" | "sw")}
                    className={inputCls}
                  >
                    <option value="samburu">Samburu</option>
                    <option value="sw">Swahili</option>
                  </select>
                </label>
                <label className={labelCls}>
                  Status
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as "active" | "inactive")}
                    className={inputCls}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </label>
                <label className={labelCls}>
                  Register PIN
                  <input
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    inputMode="numeric"
                    placeholder="4–8 digits"
                    className={inputCls}
                  />
                </label>
              </div>
              {fieldError ? (
                <p role="alert" className={errorCls}>
                  {fieldError}
                </p>
              ) : null}
            </div>
          }
          confirmLabel={busy ? "Adding…" : "Add participant"}
          busy={busy}
          onConfirm={submit}
          onCancel={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

/** Edit the master-roster details of one participant (name, language,
 * status). An explicit empty name CLEARS it (KDPA minimisation); the
 * code, group, consent and PIN are untouched (dedicated endpoints). */
export function EditParticipantDialog({
  participant,
  onClose,
  onSaved,
}: {
  participant: ParticipantOut;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(participant.display_name ?? "");
  const [language, setLanguage] = useState<"samburu" | "sw">(
    participant.preferred_language === "sw" ? "sw" : "samburu",
  );
  const [status, setStatus] = useState<"active" | "inactive">(
    participant.active ? "active" : "inactive",
  );
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const nameChanged = (name.trim() || null) !== (participant.display_name ?? null);
  const languageChanged = language !== participant.preferred_language;
  const statusChanged = status !== (participant.active ? "active" : "inactive");
  const hasChanges = nameChanged || languageChanged || statusChanged;

  const submit = async () => {
    if (!hasChanges) return;
    setFieldError(null);
    setBusy(true);
    try {
      const body: {
        display_name?: string | null;
        preferred_language?: "samburu" | "sw";
        status?: "active" | "inactive";
      } = {};
      if (nameChanged) body.display_name = name.trim() || null;
      if (languageChanged) body.preferred_language = language;
      if (statusChanged) body.status = status;
      await patchParticipant(participant.participant_code, body);
      toast.success(`Participant ${participant.participant_code} updated.`, {
        description:
          (nameChanged ? "name, " : "") +
          (languageChanged ? "language, " : "") +
          (statusChanged ? "status" : "") +
          " changed.",
      });
      onSaved();
    } catch (cause) {
      const message =
        cause instanceof Error
          ? (cause as { detail?: string | null }).detail ?? cause.message
          : "The request failed.";
      setFieldError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ConfirmDialog
      open
      title={`Edit ${participant.participant_code}`}
      body={
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-muted">
            Master-roster details only — the code, group, consent and PIN have
            their own audited workflows. The name is server-side only: never
            on the tablet, never in the M&amp;E exports. Clearing it removes
            the name entirely (KDPA minimisation).
          </p>
          <label className={labelCls}>
            Roster name (restricted)
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Empty = coded only"
              className={inputCls}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={labelCls}>
              Language
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as "samburu" | "sw")}
                className={inputCls}
              >
                <option value="samburu">Samburu</option>
                <option value="sw">Swahili</option>
              </select>
            </label>
            <label className={labelCls}>
              Status
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "active" | "inactive")}
                className={inputCls}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          </div>
          {fieldError ? (
            <p role="alert" className={errorCls}>
              {fieldError}
            </p>
          ) : null}
        </div>
      }
      confirmLabel={hasChanges ? "Save changes" : "No changes"}
      busy={busy}
      onConfirm={submit}
      onCancel={onClose}
    />
  );
}
