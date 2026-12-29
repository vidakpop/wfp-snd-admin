"use client";

/**
 * Campaign configuration + test & approval gates (design p26, brief §11).
 * Draft-only demo surface: saving and gates are preview-only — no provider
 * credentials, no dispatch configuration, and no call ever leaves from this
 * portal. The consent precondition is explicit: no dispatch without
 * recorded consent; withdrawal stops future calls.
 */
import { useState } from "react";
import { Badge, Button, Card, CardHeader } from "@/components/ui";
import { STATUS_META } from "@/components/ivr/status";
import {
  LANGUAGE_NAMES,
  MAX_RETRIES_ALLOWED,
  MESSAGE_DURATION_SEC,
  MASKED_MSISDN,
  OPT_OUT_POLICIES,
  PATHWAYS,
  TRIGGER_RULES,
  WEEKDAYS,
  fmtDateTime,
  type AudioAsset,
  type CampaignGates,
  type CampaignStatus,
  type IvrAudience,
} from "@/lib/demo/ivr";

/** Fixed demo timestamp for gate actions recorded in this session. */
const DEMO_ACTION_AT = "2026-12-28T14:35:00+03:00";

export interface ConfigFormCampaign {
  id: string;
  name: string;
  audience: IvrAudience;
  moduleId: string;
  jingleId: string;
  languageId: string;
  triggerRuleId: string;
  contactWindowStart: string;
  contactWindowEnd: string;
  activeDays: string[];
  retryMax: number;
  retryIntervalHours: number;
  optOutPolicyId: string;
  status: CampaignStatus;
  createdAt: string;
  updatedAt: string;
  gates: CampaignGates;
  summary?: string;
}

export interface ConsentStats {
  eligible: number;
  withdrawn: number;
  noConsent: number;
  milestoneSynced: number;
}

const inputClass =
  "mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark";
const labelClass = "block text-xs font-medium text-muted";

function GateDot({ done }: { done: boolean }) {
  return (
    <span
      aria-hidden
      className={`mt-1 inline-block h-2.5 w-2.5 shrink-0 rounded-full ${
        done ? "bg-teal" : "border-2 border-border"
      }`}
    />
  );
}

export function CampaignConfigForm({
  mode,
  campaign,
  audioAssets,
  consentStats,
}: {
  mode: "create" | "edit";
  campaign: ConfigFormCampaign | null;
  audioAssets: AudioAsset[];
  consentStats: ConsentStats | null;
}) {
  const [name, setName] = useState(campaign?.name ?? "");
  const [audience, setAudience] = useState<IvrAudience>(campaign?.audience ?? "MIL");
  const [moduleId, setModuleId] = useState(campaign?.moduleId ?? "MIL02");
  const [languageId, setLanguageId] = useState(campaign?.languageId ?? "samburu");
  const [jingleId, setJingleId] = useState(campaign?.jingleId ?? "");
  const [triggerRuleId, setTriggerRuleId] = useState(
    campaign?.triggerRuleId ?? "session-completed-attended",
  );
  const [activeDays, setActiveDays] = useState<string[]>(
    campaign?.activeDays ?? [...WEEKDAYS],
  );
  const [windowStart, setWindowStart] = useState(
    campaign?.contactWindowStart ?? "16:00",
  );
  const [windowEnd, setWindowEnd] = useState(
    campaign?.contactWindowEnd ?? "18:30",
  );
  const [retryMax, setRetryMax] = useState(String(campaign?.retryMax ?? 2));
  const [retryInterval, setRetryInterval] = useState(
    String(campaign?.retryIntervalHours ?? 24),
  );
  const [optOutPolicyId, setOptOutPolicyId] = useState(
    campaign?.optOutPolicyId ?? "keypress-or-register",
  );

  const [audioTest, setAudioTest] = useState<{ done: boolean; at: string | null }>({
    done: campaign?.gates.audioTest.done ?? false,
    at: campaign?.gates.audioTest.testedAt ?? null,
  });
  const [reviewDone, setReviewDone] = useState(campaign?.gates.review.done ?? false);
  const [approved, setApproved] = useState(campaign?.gates.approval.approved ?? false);
  const [ackConsent, setAckConsent] = useState(campaign?.gates.approval.approved ?? false);
  const [resumed, setResumed] = useState(false);

  const [errors, setErrors] = useState<string[]>([]);
  const [notices, setNotices] = useState<string[]>([]);

  const pathway = PATHWAYS.find((p) => p.id === audience) ?? PATHWAYS[0];
  const jingleOptions = audioAssets.filter(
    (a) => a.moduleId === moduleId && a.languageId === languageId,
  );
  const selectedJingle = audioAssets.find((a) => a.id === jingleId);
  const paused = (campaign?.gates.pause.paused ?? false) && !resumed;
  const currentStatus: CampaignStatus = paused
    ? "paused"
    : approved
      ? "approved"
      : audioTest.done
        ? "testing"
        : "draft";

  function validate(): string[] {
    const errs: string[] = [];
    if (!name.trim()) errs.push("Campaign name is required.");
    if (!moduleId) errs.push("Pathway / module is required.");
    if (!languageId) errs.push("Language is required.");
    if (!jingleId) {
      errs.push("Jingle / message selection is required.");
    } else {
      const asset = audioAssets.find((a) => a.id === jingleId);
      if (!asset) errs.push("Selected jingle/message is no longer available — reselect.");
      else if (!asset.approved)
        errs.push("Selected jingle/message is not approved — approval is required before dispatch.");
    }
    if (!(windowEnd > windowStart))
      errs.push("Contact window end must be after start (EAT).");
    const max = Number(retryMax);
    if (!Number.isInteger(max) || max < 0 || max > MAX_RETRIES_ALLOWED)
      errs.push(`Retry max must be an integer between 0 and ${MAX_RETRIES_ALLOWED} (approved policy).`);
    const interval = Number(retryInterval);
    if (!Number.isInteger(interval) || interval < 1)
      errs.push("Retry interval must be at least 1 hour.");
    if (activeDays.length === 0) errs.push("Select at least one dispatch day.");
    return errs;
  }

  const canApprove = audioTest.done && reviewDone && ackConsent;

  function onSave(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    setNotices(
      errs.length === 0
        ? [
            mode === "create"
              ? "Draft campaign created — demo preview only. Configure and pass the gates below before requesting approval."
              : "Draft configuration saved — demo preview only. No provider credentials and no dispatch configuration live in this portal.",
          ]
        : [],
    );
  }

  function onTestAudio() {
    if (!jingleId) {
      setErrors(["Select an approved jingle/message before placing a test call."]);
      setNotices([]);
      return;
    }
    setErrors([]);
    setAudioTest({ done: true, at: DEMO_ACTION_AT });
    setNotices([
      `Test call placed to an internal test number (${MASKED_MSISDN}) — ${MESSAGE_DURATION_SEC}s message played, DTMF 1 received. Logged ${fmtDateTime(DEMO_ACTION_AT)} (EAT).`,
    ]);
  }

  function onRecordReview() {
    setReviewDone(true);
    setNotices(["Programme review recorded — demo preview only."]);
  }

  function onApprove() {
    if (!canApprove) {
      const missing: string[] = [];
      if (!audioTest.done) missing.push("audio test call");
      if (!reviewDone) missing.push("programme review");
      if (!ackConsent) missing.push("consent precondition confirmation");
      setErrors([`Approval blocked — complete first: ${missing.join(", ")}.`]);
      return;
    }
    const configErrors = validate();
    if (configErrors.length > 0) {
      setErrors(configErrors);
      return;
    }
    setApproved(true);
    setErrors([]);
    setNotices([
      "Approved for dispatch — demo preview only. Dispatch still evaluates consent per record at send time: no consent, no call.",
    ]);
  }

  function onResume() {
    setResumed(true);
    setNotices([
      "Resume recorded — demo preview only. Reconcile outstanding provider callbacks first; held retries re-enter the approved window and consent is re-evaluated at dispatch.",
    ]);
  }

  function toggleDay(day: string) {
    setActiveDays((days) =>
      days.includes(day) ? days.filter((d) => d !== day) : [...days, day],
    );
  }

  return (
    <form onSubmit={onSave} noValidate className="space-y-4">
      {/* ---- Campaign configuration ---- */}
      <Card>
        <CardHeader
          title="Campaign configuration"
          description="Approved audio, trigger rule, language, schedule, retries and opt-out — confirmed before any calls are dispatched."
          actions={
            <Badge tone={STATUS_META[currentStatus].tone}>
              {STATUS_META[currentStatus].label}
            </Badge>
          }
        />
        <div className="grid grid-cols-1 gap-4 px-5 py-4 md:grid-cols-2">
          <label className={`${labelClass} md:col-span-2`}>
            Campaign name *
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. MIL Module 2 follow-up (Samburu)"
              className={inputClass}
            />
          </label>

          <label className={labelClass}>
            Pathway *
            <select
              value={audience}
              onChange={(e) => {
                const next = e.target.value as IvrAudience;
                setAudience(next);
                const p = PATHWAYS.find((x) => x.id === next);
                if (p && !p.modules.includes(moduleId)) {
                  setModuleId(p.modules[0]);
                  setJingleId("");
                }
              }}
              className={inputClass}
            >
              {PATHWAYS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>

          <label className={labelClass}>
            Module *
            <select
              value={moduleId}
              onChange={(e) => {
                setModuleId(e.target.value);
                setJingleId("");
              }}
              className={inputClass}
            >
              {pathway.modules.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>

          <label className={labelClass}>
            Language *
            <select
              value={languageId}
              onChange={(e) => {
                setLanguageId(e.target.value);
                setJingleId("");
              }}
              className={inputClass}
            >
              {Object.entries(LANGUAGE_NAMES).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <label className={labelClass}>
            Jingle / message *
            <select
              value={jingleId}
              onChange={(e) => setJingleId(e.target.value)}
              className={inputClass}
            >
              <option value="">Select approved audio…</option>
              {jingleOptions.map((a) => (
                <option key={a.id} value={a.id} disabled={!a.approved}>
                  {a.id} · {a.durationSec}s{a.approved ? "" : ` — ${a.note ?? "not approved"}`}
                </option>
              ))}
              {jingleOptions.length === 0 ? (
                <option value="" disabled>
                  No approved IVR audio for this module + language
                </option>
              ) : null}
            </select>
            <span className="mt-1 block text-[11px] text-muted">
              {selectedJingle
                ? selectedJingle.approved
                  ? `Approved ${fmtDateTime(selectedJingle.approvedAt ?? DEMO_ACTION_AT)} (EAT) · ${selectedJingle.durationSec}s · IVR-ready derivative`
                  : (selectedJingle.note ?? "Not approved — cannot dispatch")
                : "Only approved jingle/message audio can be selected; unapproved audio is disabled."}
            </span>
          </label>

          <label className={`${labelClass} md:col-span-2`}>
            Trigger rule *
            <select
              value={triggerRuleId}
              onChange={(e) => setTriggerRuleId(e.target.value)}
              className={inputClass}
            >
              {TRIGGER_RULES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-[11px] text-muted">
              {TRIGGER_RULES.find((t) => t.id === triggerRuleId)?.description}{" "}
              Eligibility is evaluated only after the qualifying offline event
              has synced.
            </span>
          </label>

          <fieldset className="md:col-span-2">
            <legend className={labelClass}>Dispatch days</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {WEEKDAYS.map((d) => {
                const on = activeDays.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleDay(d)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      on
                        ? "border-teal bg-mint text-teal"
                        : "border-border bg-white text-muted hover:border-teal"
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <label className={labelClass}>
            Contact window start (EAT) *
            <input
              type="time"
              value={windowStart}
              onChange={(e) => setWindowStart(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className={labelClass}>
            Contact window end (EAT) *
            <input
              type="time"
              value={windowEnd}
              onChange={(e) => setWindowEnd(e.target.value)}
              className={inputClass}
            />
            <span className="mt-1 block text-[11px] text-muted">
              Set the approved contact window — calls are placed only inside
              it, in EAT. Offline late arrivals never dispatch outside the
              window.
            </span>
          </label>

          <label className={labelClass}>
            Max retries *
            <input
              type="number"
              min={0}
              max={MAX_RETRIES_ALLOWED}
              step={1}
              value={retryMax}
              onChange={(e) => setRetryMax(e.target.value)}
              className={inputClass}
            />
            <span className="mt-1 block text-[11px] text-muted">
              Approved policy ceiling: {MAX_RETRIES_ALLOWED} retries.
            </span>
          </label>
          <label className={labelClass}>
            Retry interval (hours) *
            <input
              type="number"
              min={1}
              step={1}
              value={retryInterval}
              onChange={(e) => setRetryInterval(e.target.value)}
              className={inputClass}
            />
            <span className="mt-1 block text-[11px] text-muted">
              Retries are spaced by this interval inside the approved window —
              confirm the approved policy.
            </span>
          </label>

          <label className={`${labelClass} md:col-span-2`}>
            Opt-out handling *
            <select
              value={optOutPolicyId}
              onChange={(e) => setOptOutPolicyId(e.target.value)}
              className={inputClass}
            >
              {OPT_OUT_POLICIES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-[11px] text-muted">
              Withdrawals stop future calls immediately and remove the record
              from the queue on sync — no learning penalty.
            </span>
          </label>
        </div>
      </Card>

      {/* ---- Consent precondition (explicit, brief §11) ---- */}
      <Card>
        <CardHeader
          title="Consent precondition — required"
          description="Mandatory opt-in and authorised phone link. No dispatch without recorded consent."
          actions={<Badge tone="rose">No consent, no call</Badge>}
        />
        <div className="space-y-3 px-5 py-4">
          <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-muted">
            <li>
              Consent is evaluated at dispatch time, only after the qualifying
              event <em>and</em> the consent record have synced. Withdrawals
              stop future dispatch; pending withdrawals sync promptly.
            </li>
            <li>
              IVR consent is separate from registration and PIN linking —
              participants learn without providing a phone, and opt-outs carry
              no learning penalty.
            </li>
            <li>
              Phones are stored encrypted and displayed masked (
              {MASKED_MSISDN}); contact records stay separate from learning
              events and analytics.
            </li>
          </ul>
          {consentStats ? (
            <p className="text-xs text-teal-dark">
              Current consent state for this campaign:{" "}
              <span className="font-semibold">{consentStats.eligible} consented</span>{" "}
              · {consentStats.withdrawn} withdrawn ·{" "}
              {consentStats.noConsent} without a consent record — of{" "}
              {consentStats.milestoneSynced} synced milestone records. Records
              without current consent are never callable.
            </p>
          ) : (
            <p className="text-xs text-teal-dark">
              Consent statistics appear once the campaign draft is saved and
              eligibility is first evaluated.
            </p>
          )}
          <label className="flex items-start gap-2 text-xs text-teal-dark">
            <input
              type="checkbox"
              checked={ackConsent}
              onChange={(e) => setAckConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-teal"
            />
            <span>
              I confirm this campaign will dispatch only to records with
              current recorded consent, and that withdrawal stops future
              calls. (Required before approval.)
            </span>
          </label>
        </div>
      </Card>

      {/* ---- Test & approval gates ---- */}
      <Card>
        <CardHeader
          title="Test & approval gates"
          description="Audio test, programme review and approval must pass, in order, before any dispatch."
        />
        <div className="divide-y divide-border/70">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="flex items-start gap-3">
              <GateDot done={audioTest.done} />
              <div>
                <p className="text-sm font-medium text-teal-dark">
                  1 · Audio test call
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {audioTest.done
                    ? `Passed${audioTest.at ? ` · ${fmtDateTime(audioTest.at)} (EAT)` : ""}${campaign?.gates.audioTest.testedBy ? ` · tested by ${campaign.gates.audioTest.testedBy}` : ""}`
                    : `Play the approved message to an internal test number (${MASKED_MSISDN}) and confirm the full ${MESSAGE_DURATION_SEC}s audio + keypress.`}
                </p>
              </div>
            </div>
            <Button variant="secondary" onClick={onTestAudio}>
              {audioTest.done ? "Re-run test" : "Test audio"}
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="flex items-start gap-3">
              <GateDot done={reviewDone} />
              <div>
                <p className="text-sm font-medium text-teal-dark">
                  2 · Programme review
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {reviewDone
                    ? `Recorded${campaign?.gates.review.reviewedAt ? ` · ${fmtDateTime(campaign.gates.review.reviewedAt)} (EAT)` : ""}${campaign?.gates.review.reviewedBy ? ` · ${campaign.gates.review.reviewedBy}` : ""} — trigger rule, window, retry policy and opt-out confirmed.`
                    : "Confirm retry limits, safe contact windows and stale-event handling before approval."}
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              onClick={onRecordReview}
              disabled={reviewDone}
            >
              {reviewDone ? "Review recorded" : "Record programme review"}
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="flex items-start gap-3">
              <GateDot done={approved} />
              <div>
                <p className="text-sm font-medium text-teal-dark">
                  3 · Approval for dispatch
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {approved
                    ? campaign?.gates.approval.approvedAt
                      ? `Approved ${fmtDateTime(campaign.gates.approval.approvedAt)} (EAT) by ${campaign.gates.approval.approvedBy}`
                      : `Approved — demo preview only. Dispatch evaluates consent per record at send time.`
                    : "Requires the audio test, programme review and the consent precondition confirmation above."}
                </p>
              </div>
            </div>
            <Button onClick={onApprove} disabled={approved}>
              {approved ? "Approved" : "Approve for dispatch"}
            </Button>
          </div>

          {paused ? (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-amber-soft px-5 py-4">
              <div>
                <p className="text-sm font-medium text-amber">
                  Dispatch paused
                  {campaign?.gates.pause.pausedAt
                    ? ` · ${fmtDateTime(campaign.gates.pause.pausedAt)} (EAT)`
                    : ""}
                </p>
                <p className="mt-0.5 text-xs text-amber">
                  {campaign?.gates.pause.reason} Retries held; consent
                  respected.
                </p>
              </div>
              <Button variant="secondary" onClick={onResume}>
                Resume dispatch
              </Button>
            </div>
          ) : null}
        </div>

        {errors.length > 0 ? (
          <div className="border-t border-border/70 px-5 py-4" role="alert">
            <ul className="list-disc space-y-1 pl-5 text-xs font-medium text-rose">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {notices.length > 0 ? (
          <div className="border-t border-border/70 px-5 py-4" role="status">
            <ul className="list-disc space-y-1 pl-5 text-xs text-teal">
              {notices.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-5 py-4">
          <p className="max-w-xl text-xs text-muted">
            Draft only — no provider credentials or dispatch configuration in
            this demo. Integration, provider and IVR-ready file format remain
            to be confirmed; test before activation.
          </p>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={onTestAudio}>
              Test audio
            </Button>
            <Button type="submit">
              {mode === "create" ? "Create draft campaign" : "Save campaign"}
            </Button>
          </div>
        </div>
      </Card>
    </form>
  );
}
