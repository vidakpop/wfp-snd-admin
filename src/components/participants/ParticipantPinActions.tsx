"use client";

/**
 * Register PIN provisioning — the §04 "provisioned separately" path.
 * Bulk imports reject pin columns by design; this audited per-participant
 * action is the ONLY way a PIN lands on a participant. Provisioning,
 * rotating and clearing all go through PATCH /admin/participants/{code}/pin.
 */
import { useState } from "react";
import { Button } from "@/components/ui";
import { useAdminMutation } from "@/components/data/use-admin-mutation";
import { patchParticipantPin } from "@/lib/api";

export function ParticipantPinActions({
  participantCode,
  pinDisplay,
}: {
  participantCode: string;
  pinDisplay: string | null;
}) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = useAdminMutation(
    () => patchParticipantPin(participantCode, pin.trim() || null),
    {
      successMessage: pin.trim()
        ? `Register PIN provisioned for ${participantCode}.`
        : `Register PIN cleared for ${participantCode}.`,
      onDone: () => {
        setPin("");
        setError(null);
      },
    },
  );

  const clear = useAdminMutation(
    () => patchParticipantPin(participantCode, null),
    {
      successMessage: `Register PIN cleared for ${participantCode}.`,
      onDone: () => setError(null),
    },
  );

  const provision = async () => {
    setError(null);
    if (!/^\d{4,8}$/.test(pin.trim())) {
      setError("The PIN is 4–8 digits.");
      return;
    }
    setBusy(true);
    try {
      await save.run();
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
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-teal-dark">
          Register PIN:{" "}
          {pinDisplay ? (
            <span className="font-mono">{pinDisplay}</span>
          ) : (
            <span className="text-muted">
              not provisioned — the tablet register hides the PIN for this
              participant
            </span>
          )}
        </p>
        {pinDisplay ? (
          <Button
            variant="secondary"
            disabled={clear.busy || busy}
            onClick={() => void clear.run()}
          >
            {clear.busy ? "Clearing…" : "Clear PIN"}
          </Button>
        ) : null}
      </div>
      <label className="block text-xs font-medium text-muted-foreground">
        {pinDisplay ? "Rotate the PIN (4–8 digits)" : "Provision a PIN (4–8 digits)"}
        <input
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
          placeholder="e.g. 0182"
          inputMode="numeric"
          spellCheck={false}
          className="mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary"
        />
        <span className="mt-1 block text-[11px] font-normal text-muted-foreground">
          The PIN shows beside the participant&apos;s code on the tablet&apos;s
          attendance register. PINs are provisioned here only — never imported.
        </span>
      </label>
      <div className="flex items-center justify-end gap-2">
        {error || save.error || clear.error ? (
          <p role="alert" className="mr-auto text-xs font-medium text-warning">
            {error ?? save.error ?? clear.error}
          </p>
        ) : null}
        <Button disabled={busy || save.busy || !pin.trim()} onClick={() => void provision()}>
          {busy || save.busy ? "Saving…" : pinDisplay ? "Rotate PIN" : "Provision PIN"}
        </Button>
      </div>
    </div>
  );
}
