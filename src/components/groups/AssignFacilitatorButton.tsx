"use client";

/**
 * Assign facilitator — live dialog (POST /admin/cohorts/{code}/facilitators).
 * The server closes the previous current assignment (valid_to backfilled)
 * and keeps it in history — this dialog says so and warns when replacing.
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/communities/ConfirmDialog";
import { useCanWrite } from "@/lib/auth/session";
import {
  assignFacilitator,
  getFacilitators,
  type FacilitatorListItem,
} from "@/lib/api";
import { inputCls, labelCls } from "./GroupWriteDialogs";

const today = () => new Date().toISOString().slice(0, 10);

export function AssignFacilitatorButton({
  groupCode,
  currentName,
  onAssigned,
  compact,
}: {
  groupCode: string;
  currentName: string | null;
  onAssigned: () => void;
  compact?: boolean;
}) {
  const canWrite = useCanWrite();
  const [open, setOpen] = useState(false);
  const [facilitators, setFacilitators] = useState<FacilitatorListItem[]>([]);
  const [facilitatorCode, setFacilitatorCode] = useState("");
  const [validFrom, setValidFrom] = useState(today());
  const [note, setNote] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || facilitators.length > 0) return;
    getFacilitators()
      .then((rows) => setFacilitators(rows.filter((f) => f.status === "active")))
      .catch(() => setFacilitators([]));
  }, [open, facilitators.length]);

  if (!canWrite) return null;

  const submit = async () => {
    setFieldError(null);
    if (!facilitatorCode) {
      setFieldError("Pick the facilitator.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(validFrom)) {
      setFieldError("Valid from must be a YYYY-MM-DD date.");
      return;
    }
    setBusy(true);
    try {
      await assignFacilitator(groupCode, {
        facilitator_code: facilitatorCode,
        valid_from: validFrom,
        note: note.trim() || null,
      });
      toast.success(`${facilitatorCode} is now the custodian of ${groupCode}.`, {
        description: "The previous custodian moved to history — nothing is lost.",
      });
      setOpen(false);
      setFacilitatorCode("");
      setNote("");
      onAssigned();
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
          setValidFrom(today());
          setFieldError(null);
          setOpen(true);
        }}
        className={
          compact
            ? "text-sm font-medium text-teal hover:underline"
            : "inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
        }
      >
        {currentName ? "Change custodian" : "Assign facilitator"}
      </button>
      {open ? (
        <ConfirmDialog
          open
          title={`Facilitator for ${groupCode}`}
          body={
            <div className="space-y-3">
              {currentName ? (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  {currentName} is currently assigned — they move to history
                  with a valid-to of this assignment&apos;s start date.
                </p>
              ) : (
                <p className="text-sm leading-relaxed text-muted">
                  Assigning a facilitator gives the group its session
                  custodian — their tablet pulls this roster.
                </p>
              )}
              <label className={labelCls}>
                Facilitator
                <select
                  value={facilitatorCode}
                  onChange={(e) => setFacilitatorCode(e.target.value)}
                  className={inputCls}
                >
                  <option value="">Pick an active facilitator…</option>
                  {facilitators.map((f) => (
                    <option key={f.facilitator_code} value={f.facilitator_code}>
                      {f.display_name} ({f.facilitator_code})
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className={labelCls}>
                  Valid from
                  <input
                    value={validFrom}
                    onChange={(e) => setValidFrom(e.target.value)}
                    placeholder="2027-01-11"
                    spellCheck={false}
                    className={inputCls}
                  />
                </label>
                <label className={labelCls}>
                  Change note
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Transfer / replacement reason (§03)"
                    className={inputCls}
                  />
                </label>
              </div>
              {fieldError ? (
                <p role="alert" className="whitespace-pre-wrap break-words text-xs font-medium text-warning">
                  {fieldError}
                </p>
              ) : null}
            </div>
          }
          confirmLabel={busy ? "Assigning…" : "Assign"}
          busy={busy}
          onConfirm={submit}
          onCancel={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}
