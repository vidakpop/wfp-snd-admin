"use client";

/**
 * Add participant — live modal form (POST /admin/participants). Fields
 * are exactly CreateParticipantRequest: the opaque code, the cohort
 * (group_code — it fixes the audience, so there is no audience field to
 * get wrong), the preferred language and the roster status. Consent is
 * recorded separately and never assumed on create.
 * On success it broadcasts a "wfp:roster-changed" window event so the
 * register reloads its live resource without a full page reload.
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button, ConfirmDialog } from "@/components/ui";
import {
  createParticipant,
  getCohorts,
  getParticipantsPage,
  type CohortListItem,
} from "@/lib/api";
import { suggestParticipantCode } from "@/lib/codegen";

const CODE_PATTERN = /^[A-Z0-9-]{3,48}$/;

const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary";

export function AddParticipantButton() {
  /** Write surfaces are hidden for read-only roles — the backend would
   * refuse the action anyway. */
  const canWrite = useCanWrite();

  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [codeTouched, setCodeTouched] = useState(false);
  const [cohortCodes, setCohortCodes] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [groupCode, setGroupCode] = useState("");
  const [language, setLanguage] = useState<"samburu" | "sw">("samburu");
  const [pin, setPin] = useState("");
  const [status, setStatus] = useState<"active" | "inactive">("active");
  const [cohorts, setCohorts] = useState<CohortListItem[]>([]);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || cohorts.length > 0) return;
    getCohorts()
      .then((rows) => setCohorts(rows.filter((c) => c.active)))
      .catch(() => setCohorts([]));
  }, [open, cohorts.length]);

  // Suggest <GROUP>-PNN — the next roster number in the chosen cohort.
  // Manual edits are respected; re-suggests when the cohort changes.
  useEffect(() => {
    if (!open || codeTouched || !groupCode) return;
    if (cohortCodes.length > 0 && cohortCodes[0]?.startsWith(groupCode)) return;
    getParticipantsPage({ limit: 500, offset: 0, cohortCode: groupCode })
      .then((rows) => {
        setCohortCodes(rows.map((r) => r.participant_code));
        setCode(suggestParticipantCode(groupCode, rows.map((r) => r.participant_code)));
      })
      .catch(() => setCohortCodes([]));
  }, [open, groupCode, codeTouched, cohortCodes]);

  /** Write surfaces are hidden for read-only roles — the backend would
   * refuse the action anyway. (After every hook, per the rules of hooks.) */
  if (!canWrite) return null;

  const reset = () => {
    setCode("");
    setCodeTouched(false);
    setCohortCodes([]);
    setName("");
    setGroupCode("");
    setLanguage("samburu");
    setStatus("active");
    setPin("");
    setFieldError(null);
    setError(null);
  };

  const submit = async () => {
    setFieldError(null);
    setError(null);
    if (!CODE_PATTERN.test(code)) {
      setFieldError("Code: uppercase letters, digits and hyphens (3–48).");
      return;
    }
    if (!groupCode) {
      setFieldError("Pick the cohort — it fixes the audience.");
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
      window.dispatchEvent(new Event("wfp:roster-changed"));
      toast.success(`Participant ${code} added to cohort ${groupCode}.`);
      setDone(`Participant ${code} added to cohort ${groupCode}.`);
      setOpen(false);
      reset();
    } catch (cause) {
      const message =
        cause instanceof Error
          ? (cause as { detail?: string | null }).detail ?? cause.message
          : "The request failed.";
      setError(message);
      toast.error("The participant was not created", {
        description: message,
        duration: 8000,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button onClick={() => { reset(); setDone(null); setOpen(true); }}>
        Add participant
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
        title="Add participant"
        description="The tablet identifies participants by code only. The optional name appears in this portal and on the roll-call sheet — never on the tablets. The group fixes the pathway; IVR consent is recorded separately, never on create."
        confirmLabel="Create participant"
        busy={busy}
        confirmDisabled={!code || !groupCode}
        onConfirm={submit}
        onCancel={() => setOpen(false)}
      >
        <div className="mt-4 space-y-3">
          <label className="block text-xs font-medium text-muted-foreground">
            Participant code
            <input
              value={code}
              onChange={(e) => {
                setCodeTouched(true);
                setCode(e.target.value.toUpperCase());
              }}
              placeholder="Suggested once the cohort is chosen"
              spellCheck={false}
              className={inputCls}
            />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Name (private, optional)
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Namunyak Ntapaiya"
              className={inputCls}
            />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Cohort
            <select
              value={groupCode}
              onChange={(e) => setGroupCode(e.target.value)}
              className={inputCls}
            >
              <option value="">Select a cohort…</option>
              {cohorts.map((c) => (
                <option key={c.group_code} value={c.group_code}>
                  {c.group_code} · {c.cohort_name} ({c.audience})
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Register PIN (optional, 4–8 digits)
            <input
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
              placeholder="Leave empty for no PIN"
              inputMode="numeric"
              spellCheck={false}
              className={inputCls}
            />
            <span className="mt-1 block text-[11px] font-normal text-muted-foreground">
              Shows beside the code on the tablet&apos;s attendance register.
              PINs are provisioned here only — never through bulk imports.
            </span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-medium text-muted-foreground">
              Preferred language
              <select
                value={language}
                onChange={(e) =>
                  setLanguage(e.target.value as "samburu" | "sw")
                }
                className={inputCls}
              >
                <option value="samburu">Samburu</option>
                <option value="sw">Swahili</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-muted-foreground">
              Status
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "active" | "inactive")
                }
                className={inputCls}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          </div>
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
