"use client";

/**
 * Participant IVR consent and PIN management — restricted actions for
 * authorised programme staff (walkthrough screen 10). Consent is separate
 * from registration and PIN; the stored PIN is never displayed; every action
 * appends to the audit trail and is reconciled with queued IVR attempts.
 * Demo state is local and deterministic; production persists each action
 * through the audited credential/consent API.
 */
import { useState, type FormEvent, type ReactNode } from "react";
import { Badge, Button, Card, CardHeader } from "@/components/ui";
import {
  consentBadge,
  languageLabel,
  MASKED_PHONE,
  pinBadge,
  type AuditEntry,
  type ConsentRecord,
  type Participant,
  type PinRecord,
} from "@/lib/demo/participants";

const SESSION_BASE_MINUTE = 22;

export function ConsentActions({
  participant,
  initialAudit,
}: {
  participant: Participant;
  initialAudit: AuditEntry[];
}) {
  const [consent, setConsent] = useState<ConsentRecord>(participant.consent);
  const [pin, setPin] = useState<PinRecord>(participant.pin);
  const [audit, setAudit] = useState<AuditEntry[]>(initialAudit);
  const [queuedAttempts, setQueuedAttempts] = useState(
    participant.consent.queuedAttempts,
  );
  const [sessionEntryCount, setSessionEntryCount] = useState(0);
  const [phoneLinked, setPhoneLinked] = useState(participant.phoneMasked !== null);
  const [editingPhone, setEditingPhone] = useState(false);
  const [phoneInput, setPhoneInput] = useState("");
  const [confirmingWithdraw, setConfirmingWithdraw] = useState(false);
  const [confirmingRevoke, setConfirmingRevoke] = useState(false);

  const consentChip = consentBadge(consent.status);
  const pinChip = pinBadge(pin.state);

  const recordAudit = (action: string, details: string) => {
    const minute = SESSION_BASE_MINUTE + sessionEntryCount;
    setSessionEntryCount((n) => n + 1);
    setAudit((prev) => [
      {
        timestamp: `28 Dec 2026 ${String(minute).padStart(2, "0")}:${String((minute * 7) % 60).padStart(2, "0")} EAT (this session)`,
        actor: "Super admin",
        action,
        details,
      },
      ...prev,
    ]);
  };

  /* ------------------------- consent actions ------------------------ */

  const withdrawConsent = () => {
    setConsent((prev) => ({
      ...prev,
      status: "withdrawn",
      recordedAt: "28 Dec 2026",
      source: "Super admin",
      scope: "Approved IVR follow-up — withdrawn",
      queuedAttempts: 0,
    }));
    setQueuedAttempts(0);
    setConfirmingWithdraw(false);
    recordAudit(
      "IVR consent withdrawn",
      "Scope: approved IVR follow-up. Learning continues without interruption; queued IVR attempts cancelled. Phone link retained (masked).",
    );
  };

  const recordConsent = () => {
    setConsent((prev) => ({
      ...prev,
      status: "granted",
      recordedAt: "28 Dec 2026",
      source: "Programme officer (admin)",
      scope: "Approved IVR follow-up",
      languageId: prev.languageId ?? participant.languageId,
    }));
    recordAudit(
      "IVR consent recorded",
      `Scope: approved IVR follow-up · language: ${languageLabel(consent.languageId ?? participant.languageId)} · source: programme officer interview.`,
    );
  };

  const savePhone = (e: FormEvent) => {
    e.preventDefault();
    setPhoneLinked(true);
    recordAudit(
      "Mobile link updated",
      `msisdn_hash rotated · display stays masked (${MASKED_PHONE}) · access logged.`,
    );
    setEditingPhone(false);
    setPhoneInput("");
  };

  /* ------------------------- PIN lifecycle -------------------------- */

  const issuePin = () => {
    setPin((prev) => ({
      ...prev,
      state: "issued",
      issuedAt: "28 Dec 2026",
      lastResetAt: null,
      device:
        prev.device ??
        (participant.pathway === "household"
          ? "TAB-SMB-H-004 (next rotation)"
          : null),
    }));
    recordAudit(
      "PIN issued",
      "Numeric login PIN provisioned (verifier-protected, never displayed). Updated roster queued for next device sync.",
    );
  };

  const resetPin = () => {
    setPin((prev) => ({ ...prev, lastResetAt: "28 Dec 2026" }));
    recordAudit(
      "PIN reset",
      "Verifier rotated · rate-limit counters cleared · updated roster queued for next device sync.",
    );
  };

  const reissuePin = () => {
    setPin((prev) => ({ ...prev, lastResetAt: "28 Dec 2026" }));
    recordAudit(
      "PIN reissued",
      "Credential rotated on request of authorised staff · verifier re-derived · updated roster queued for next device sync.",
    );
  };

  const revokePin = () => {
    setPin((prev) => ({
      ...prev,
      state: "revoked",
      lastResetAt: null,
    }));
    setConfirmingRevoke(false);
    recordAudit(
      "Credential revoked",
      "Household device login disabled until re-issued. Learning continues on facilitator tablets; participant identity unchanged.",
    );
  };

  return (
    <div className="space-y-4">
      {/* IVR consent & phone linkage */}
      <Card>
        <CardHeader
          title="IVR consent & phone linkage"
          description="Record explicit consent scope, language, timestamp and source — withdraw without interrupting learning"
        />
        <div className="grid gap-x-6 gap-y-3 px-5 py-4 sm:grid-cols-2">
          <Info label="Linked phone (masked)" value={phoneLinked ? MASKED_PHONE : "No phone linked"} />
          <Info label="Preferred language" value={languageLabel(consent.languageId ?? participant.languageId)} />
          <Info
            label="Consent status"
            value={<Badge tone={consentChip.tone}>{consentChip.text}</Badge>}
          />
          <Info
            label="Recorded date / source"
            value={
              consent.recordedAt
                ? `${consent.recordedAt} · ${consent.source}`
                : "—"
            }
          />
          <Info
            label="Consent scope"
            value={consent.scope ?? "— not recorded —"}
          />
          <Info
            label="Queued IVR attempts"
            value={
              queuedAttempts > 0
                ? `${queuedAttempts} pending — checked against consent before dispatch`
                : "None queued"
            }
            hint={
              consent.status === "withdrawn"
                ? "Queued attempts are cancelled on withdrawal"
                : undefined
            }
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-border/70 px-5 py-4">
          {consent.status === "granted" ? (
            confirmingWithdraw ? (
              <>
                <span className="text-xs text-amber">
                  Withdraw consent? Learning continues; approved IVR follow-up
                  stops and queued attempts are cancelled.
                </span>
                <Button variant="danger" onClick={withdrawConsent}>
                  Confirm withdrawal
                </Button>
                <Button variant="ghost" onClick={() => setConfirmingWithdraw(false)}>
                  Cancel
                </Button>
              </>
            ) : (
              <>
                <Button variant="secondary" onClick={() => setEditingPhone((v) => !v)}>
                  Update mobile link
                </Button>
                <Button variant="danger" onClick={() => setConfirmingWithdraw(true)}>
                  Withdraw consent
                </Button>
              </>
            )
          ) : (
            <Button variant="primary" onClick={recordConsent}>
              Record consent
            </Button>
          )}
          <span className="ml-auto text-xs text-muted">
            Restricted — authorised staff only · every change is audited
          </span>
        </div>
        {editingPhone ? (
          <form
            onSubmit={savePhone}
            className="flex flex-wrap items-end gap-3 border-t border-border/70 bg-mint-soft/40 px-5 py-4"
          >
            <label className="text-xs font-medium text-muted">
              New linked phone
              <input
                type="text"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="+254 7XX XXX XXX"
                className="mt-1 block w-64 rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm text-teal-dark"
              />
            </label>
            <p className="max-w-sm text-xs text-muted">
              Demo: only the masked display and an msisdn_hash are retained.
              Consent is recorded separately — linking a phone never implies
              consent to IVR.
            </p>
            <Button type="submit" variant="primary">
              Save link
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setEditingPhone(false);
                setPhoneInput("");
              }}
            >
              Cancel
            </Button>
          </form>
        ) : null}
      </Card>

      {/* Login credentials — PIN lifecycle */}
      <Card>
        <CardHeader
          title="Login credentials — PIN lifecycle"
          description={`Numeric PIN: protected · Participant identity: ${participant.code}`}
        />
        <div className="grid gap-x-6 gap-y-3 px-5 py-4 sm:grid-cols-2">
          <Info label="PIN state" value={<Badge tone={pinChip.tone}>{pinChip.text}</Badge>} />
          <Info label="Participant identity" value={participant.code} hint="Opaque ID — separate from the device login code" />
          <Info label="Issued" value={pin.issuedAt ?? "—"} />
          <Info label="Last reset / reissue" value={pin.lastResetAt ?? "—"} />
          <Info label="Protection" value={pin.verifierNote} />
          <Info label="Rate limit" value={pin.rateLimitNote} />
          <Info
            label="Household device"
            value={pin.device ?? "— (group delivery)"}
            hint={pin.device ? "Numeric code active on this tablet only" : "Facilitator tablet login — no individual PIN"}
          />
          <Info label="Attempts" value="Rate-limited · lockout escalates" hint="Failed attempts are audit-logged; the stored PIN is never displayed" />
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-border/70 px-5 py-4">
          {pin.state === "issued" ? (
            <>
              <Button variant="secondary" onClick={resetPin}>
                Reset PIN
              </Button>
              <Button variant="secondary" onClick={reissuePin}>
                Reissue PIN
              </Button>
              {confirmingRevoke ? (
                <>
                  <span className="text-xs text-amber">
                    Revoke the credential? Household device login is disabled
                    until re-issued.
                  </span>
                  <Button variant="danger" onClick={revokePin}>
                    Confirm revoke
                  </Button>
                  <Button variant="ghost" onClick={() => setConfirmingRevoke(false)}>
                    Cancel
                  </Button>
                </>
              ) : (
                <Button variant="danger" onClick={() => setConfirmingRevoke(true)}>
                  Revoke credential
                </Button>
              )}
            </>
          ) : (
            <Button variant="primary" onClick={issuePin}>
              Issue PIN
            </Button>
          )}
          <span className="ml-auto text-xs text-muted">
            Reset / reissue publishes an updated roster for the next sync
          </span>
        </div>
        <p className="border-t border-border/70 px-5 py-3 text-xs text-muted">
          Never display the stored PIN. Device login is separate from the
          participant identifier and no sensitive data appears on tablet game
          screens. PINs and phones are excluded from analytics exports.
        </p>
      </Card>

      {/* Audit */}
      <Card>
        <CardHeader
          title="Consent & credential audit"
          description="Consent changes must be auditable and reconciled with queued IVR attempts"
        />
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead className="table-head">
              <tr>
                <th scope="col" className="px-4 py-2.5 text-left">Timestamp</th>
                <th scope="col" className="px-4 py-2.5 text-left">Actor</th>
                <th scope="col" className="px-4 py-2.5 text-left">Action</th>
                <th scope="col" className="px-4 py-2.5 text-left">Details</th>
              </tr>
            </thead>
            <tbody>
              {audit.map((entry, i) => (
                <tr key={`${entry.timestamp}-${i}`} className="table-row">
                  <td className="table-cell whitespace-nowrap">{entry.timestamp}</td>
                  <td className="table-cell whitespace-nowrap text-muted">{entry.actor}</td>
                  <td className="table-cell font-medium">{entry.action}</td>
                  <td className="table-cell text-muted">{entry.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Info({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | ReactNode;
  hint?: string;
}) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-teal-dark">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
