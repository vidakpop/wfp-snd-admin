"use client";

/**
 * Participant IVR consent — LIVE body. Consent is voluntary and
 * separate from registration (§04): recording stamps
 * ivr_consent_at_utc, withdrawing clears the stamp — every change goes
 * through the audited endpoint (PARTICIPANT_IVR_CONSENT ledger row with
 * actor + note). Read-only roles see the current state and the audit
 * trail, never the write surfaces. The stored phone/PIN surfaces of
 * the demo walkthrough stay out of scope here until those backend
 * services exist — never fabricated.
 */
import { useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Card, CardHeader, EmptyState } from "@/components/ui";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { StatRowSkeleton } from "@/components/data/skeleton";
import { LoadErrorBanner } from "@/components/administration/LoadErrorBanner";
import { useLiveResource } from "@/components/data/use-live-resource";
import { useCanWrite } from "@/lib/auth/session";
import {
  getParticipant,
  patchParticipantIvrConsent,
  type ParticipantDetail,
} from "@/lib/api";

const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary";

function formatStamp(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ConsentLive({ participantCode }: { participantCode: string }) {
  const canWrite = useCanWrite();
  const resource = useLiveResource<ParticipantDetail>(() =>
    getParticipant(participantCode),
  );
  const detail = resource.data;

  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"record" | "withdraw" | null>(null);
  const [lastAction, setLastAction] = useState<string | null>(null);

  const submit = async (optIn: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const updated = await patchParticipantIvrConsent(participantCode, {
        ivr_opt_in: optIn,
        consent_note: note.trim() || undefined,
      });
      toast.success(
        optIn
          ? `IVR consent recorded for ${participantCode}.`
          : `IVR consent withdrawn for ${participantCode}.`,
      );
      setLastAction(
        optIn
          ? `Recorded — stamped ${formatStamp(updated.ivr_consent_at_utc)}`
          : "Withdrawn — consent stamp cleared",
      );
      setConfirm(null);
      setNote("");
      resource.retry();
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

  if (resource.phase === "error" && resource.error !== null) {
    return (
      <LoadErrorBanner
        label={`The consent record for ${participantCode}`}
        error={resource.error}
        onRetry={resource.retry}
      />
    );
  }

  if (detail === null) {
    return <StatRowSkeleton count={2} />;
  }

  const p = detail.participant;

  return (
    <>
      <Card className="mb-4 border-amber-soft bg-amber-soft/60 px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-amber">
          Restricted access
        </p>
        <p className="mt-1.5 text-sm text-teal-dark">
          Consent is voluntary and recorded separately from registration.
          Every change is audited with the acting staff account and a note —
          the consent ledger is the record, not the tablet.
        </p>
      </Card>

      <Card>
        <CardHeader
          title="Current consent state"
          description="From the live participant record — never assumed, never fabricated."
        />
        <div className="grid grid-cols-1 gap-4 px-5 py-4 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              IVR consent
            </p>
            <p className="mt-1">
              <Badge tone={p.ivr_opt_in ? "mint" : "gray"}>
                {p.ivr_opt_in ? "Opted in" : "Not opted in"}
              </Badge>
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Recorded at
            </p>
            <p className="mt-1 text-sm text-teal-dark">
              {formatStamp(p.ivr_consent_at_utc)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Cohort
            </p>
            <p className="mt-1 font-mono text-xs text-muted">
              {detail.cohort.group_code} · {detail.cohort.audience}
            </p>
          </div>
        </div>
        {lastAction ? (
          <p
            role="status"
            className="border-t border-border px-5 py-2.5 text-xs font-medium text-teal"
          >
            Last action: {lastAction}
          </p>
        ) : null}
      </Card>

      {canWrite ? (
        <Card className="mt-6">
          <CardHeader
            title="Record or withdraw consent"
            description="Only authorised staff may change consent. The note travels into the audit ledger."
          />
          <div className="space-y-4 px-5 py-4">
            <label className="block text-xs font-medium text-muted-foreground">
              Note for the audit ledger (optional)
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. verbal consent given at the session, witnessed by facilitator"
                className={inputCls}
              />
            </label>
            <div className="flex flex-wrap gap-3">
              <Button
                onClick={() => setConfirm("record")}
                disabled={busy || p.ivr_opt_in}
              >
                Record consent
              </Button>
              <Button
                variant="secondary"
                className="text-rose"
                onClick={() => setConfirm("withdraw")}
                disabled={busy || !p.ivr_opt_in}
              >
                Withdraw consent
              </Button>
            </div>
            {error ? (
              <p
                role="alert"
                className="rounded-lg border border-rose/40 bg-rose-soft px-3 py-2 text-xs font-medium text-rose"
              >
                {error}
              </p>
            ) : null}
          </div>
        </Card>
      ) : (
        <Card className="mt-6">
          <EmptyState
            title="Read-only access"
            description="Your role can view the consent record but not change it — consent changes are audited staff actions."
          />
        </Card>
      )}

      <ConfirmDialog
        open={confirm !== null}
        title={
          confirm === "record"
            ? `Record IVR consent for ${participantCode}?`
            : `Withdraw IVR consent for ${participantCode}?`
        }
        description="This cannot be undone silently — the change is written to the audit ledger with your account and timestamp."
        confirmLabel={confirm === "record" ? "Record consent" : "Withdraw consent"}
        focusCancel
        busy={busy}
        onConfirm={() => void submit(confirm === "record")}
        onCancel={() => setConfirm(null)}
      >
        {error ? (
          <p
            role="alert"
            className="mt-3 whitespace-pre-wrap break-words rounded-lg border border-rose/40 bg-rose-soft px-3 py-2 text-xs font-medium text-rose"
          >
            {error}
          </p>
        ) : null}
      </ConfirmDialog>
    </>
  );
}
