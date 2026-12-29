"use client";

/**
 * Attempt history (design p27 + brief §11): one row per provider attempt —
 * unique attempt ID, message version, eligible participant code, attempt
 * ordinal, scheduled/sent/connected/end timestamps (EAT), provider status,
 * duration listened, keypress outcome, failure reason — plus a
 * consent-state column showing withdraw effects. Selecting an attempt
 * reveals the full record; callbacks are idempotent.
 */
import { useState } from "react";
import { Card, CardHeader } from "@/components/ui";
import { CONSENT_META } from "@/components/ivr/status";
import {
  attemptDisplayStatus,
  fmtDate,
  fmtDayTime,
  fmtDuration,
  fmtTime,
  KEYPRESS_LABELS,
  PROVIDER_STATUS_LABELS,
  type AttemptDisplayStatus,
  type ConsentState,
  type IvrAttempt,
} from "@/lib/demo/ivr";

export interface ConsentView {
  state: ConsentState;
  withdrawnAt: string | null;
  withdrawalChannel: string | null;
  consentNote: string | null;
  msisdnMasked: string | null;
}

const STATUS_CHIP_TONES: Record<AttemptDisplayStatus | "Withdrawn", string> = {
  Complete: "bg-mint text-teal",
  Partial: "bg-amber-soft text-amber",
  "Retry due": "bg-amber-soft text-amber",
  Unknown: "bg-sky-soft text-sky",
  Failed: "bg-rose-soft text-rose",
  Queued: "bg-sky-soft text-sky",
  Stopped: "bg-rose-soft text-rose",
  Withdrawn: "bg-rose-soft text-rose",
};

function Timeline({ label, value }: { label: string; value: string | null }) {
  return (
    <span className="block text-xs">
      <span className="text-muted">{label} </span>
      {value ? (
        <span className="text-teal-dark">{value}</span>
      ) : (
        <span className="text-muted">—</span>
      )}
    </span>
  );
}

export function AttemptHistory({
  retryMax,
  attempts,
  consentByCode,
}: {
  retryMax: number;
  attempts: IvrAttempt[];
  consentByCode: Record<string, ConsentView>;
}) {
  const [filter, setFilter] = useState<string>("All");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const rows = [...attempts].sort((a, b) =>
    (a.sentAt ?? a.scheduledAt ?? "").localeCompare(b.sentAt ?? b.scheduledAt ?? ""),
  );

  const statusOf = (a: IvrAttempt): AttemptDisplayStatus =>
    attemptDisplayStatus(a, retryMax);

  const counts = new Map<string, number>();
  for (const a of rows) {
    const s = statusOf(a);
    counts.set(s, (counts.get(s) ?? 0) + 1);
    const consent = consentByCode[a.participantCode];
    if (consent?.state === "withdrawn") {
      counts.set("Withdrawn", (counts.get("Withdrawn") ?? 0) + 1);
    }
  }
  counts.set("All", rows.length);

  const chipOrder: (string | null)[] = [
    "All",
    "Complete",
    "Partial",
    "Retry due",
    "Unknown",
    "Failed",
    "Queued",
    "Stopped",
    "Withdrawn",
  ];
  const chips = chipOrder.filter(
    (c): c is string => c !== null && (counts.get(c) ?? 0) > 0,
  );

  const visible = rows.filter((a) => {
    if (filter === "All") return true;
    if (filter === "Withdrawn") {
      return consentByCode[a.participantCode]?.state === "withdrawn";
    }
    return statusOf(a) === filter;
  });

  const selected = rows.find((a) => a.attemptId === selectedId) ?? null;
  const selectedConsent = selected
    ? (consentByCode[selected.participantCode] ?? null)
    : null;

  return (
    <div className="space-y-4">
      {/* Status chips (design: Complete · Retry due · Unknown · Partial · Stopped · Withdrawn) */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter attempts by status">
        {chips.map((c) => {
          const active = filter === c;
          return (
            <button
              key={c}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setFilter(c);
                setSelectedId(null);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                active
                  ? "border-teal bg-mint text-teal"
                  : "border-border bg-white text-muted hover:border-teal hover:text-teal"
              }`}
            >
              {c}
              <span className="text-[10px] font-semibold">{counts.get(c)}</span>
            </button>
          );
        })}
      </div>

      <Card>
        <CardHeader
          title="Provider attempts"
          description="Each provider attempt has a unique ID; callbacks are idempotent. Unknown is not failed."
        />
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[1180px] border-collapse">
            <thead className="table-head">
              <tr className="table-row">
                <th scope="col" className="px-4 py-3 text-left">Attempt ID</th>
                <th scope="col" className="px-4 py-3 text-left">Participant code</th>
                <th scope="col" className="px-4 py-3 text-left">Mobile link</th>
                <th scope="col" className="px-4 py-3 text-left">Message version</th>
                <th scope="col" className="px-4 py-3 text-left">Attempt</th>
                <th scope="col" className="px-4 py-3 text-left">Timeline (EAT)</th>
                <th scope="col" className="px-4 py-3 text-left">Provider status</th>
                <th scope="col" className="px-4 py-3 text-right">Listened</th>
                <th scope="col" className="px-4 py-3 text-left">Keypress</th>
                <th scope="col" className="px-4 py-3 text-left">Failure reason</th>
                <th scope="col" className="px-4 py-3 text-left">Consent</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((a) => {
                const consent = consentByCode[a.participantCode];
                const display = statusOf(a);
                const isSelected = selectedId === a.attemptId;
                return (
                  <tr
                    key={a.attemptId}
                    className={`table-row ${isSelected ? "bg-mint-soft" : ""}`}
                  >
                    <td className="table-cell whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedId(isSelected ? null : a.attemptId)}
                        aria-expanded={isSelected}
                        className="font-medium text-teal underline decoration-border underline-offset-2 hover:decoration-teal"
                      >
                        {a.attemptId}
                      </button>
                    </td>
                    <td className="table-cell whitespace-nowrap">{a.participantCode}</td>
                    <td className="table-cell whitespace-nowrap text-xs">
                      {consent?.state === "none" ? "—" : (consent?.msisdnMasked ?? "—")}
                    </td>
                    <td className="table-cell whitespace-nowrap text-xs">{a.messageVersion}</td>
                    <td className="table-cell">{a.attemptOrdinal} of {retryMax}</td>
                    <td className="table-cell">
                      <Timeline label="Sched" value={a.scheduledAt ? fmtDayTime(a.scheduledAt) : null} />
                      <Timeline label="Sent" value={a.sentAt ? fmtDayTime(a.sentAt) : null} />
                      <Timeline label="Conn" value={a.connectedAt ? fmtTime(a.connectedAt) : null} />
                      <Timeline label="End" value={a.endedAt ? fmtTime(a.endedAt) : null} />
                    </td>
                    <td className="table-cell">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_CHIP_TONES[display]}`}
                      >
                        {display}
                      </span>
                      <span className="mt-1 block text-xs text-muted">
                        {PROVIDER_STATUS_LABELS[a.providerStatus]}
                      </span>
                    </td>
                    <td className="table-cell text-right whitespace-nowrap">
                      {fmtDuration(a.durationListenedSec)}
                    </td>
                    <td className="table-cell whitespace-nowrap text-xs">
                      {KEYPRESS_LABELS[a.keypress]}
                    </td>
                    <td className="table-cell max-w-56 text-xs">
                      {a.failureReason ?? "—"}
                    </td>
                    <td className="table-cell">
                      {consent ? (
                        <>
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${CONSENT_META[consent.state].chip}`}
                          >
                            {CONSENT_META[consent.state].label}
                          </span>
                          {consent.state === "withdrawn" ? (
                            <span className="mt-1 block max-w-48 text-xs text-rose">
                              Future calls stopped
                              {a.providerStatus === "stopped"
                                ? " — this retry was cancelled before send"
                                : ""}
                            </span>
                          ) : null}
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
              {visible.length === 0 ? (
                <tr className="table-row">
                  <td className="table-cell text-muted" colSpan={11}>
                    No attempts with the selected status.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Selected attempt detail (design: Selected attempt · provider result · retry) */}
      <Card>
        {selected ? (
          <>
            <CardHeader
              title={`Selected attempt · ${selected.attemptId}`}
              description={`${selected.participantCode} · attempt ${selected.attemptOrdinal} of ${retryMax} · message ${selected.messageVersion}`}
            />
            <div className="space-y-4 px-5 py-4">
              <p className="text-sm font-medium text-teal-dark">
                Provider result: {PROVIDER_STATUS_LABELS[selected.providerStatus]}
                {selected.sentAt ? ` · last attempted ${fmtDate(selected.sentAt)}` : ""}
                {attemptDisplayStatus(selected, retryMax) === "Retry due"
                  ? " · retry requires valid consent at dispatch"
                  : attemptDisplayStatus(selected, retryMax) === "Failed"
                    ? " · no further attempts — max retries or provider failure"
                    : ""}
              </p>
              <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ["Scheduled (EAT)", selected.scheduledAt ? fmtDayTime(selected.scheduledAt) : "—"],
                  ["Sent (EAT)", selected.sentAt ? fmtDayTime(selected.sentAt) : "—"],
                  ["Connected (EAT)", selected.connectedAt ? fmtDayTime(selected.connectedAt) : "—"],
                  ["Ended (EAT)", selected.endedAt ? fmtDayTime(selected.endedAt) : "—"],
                  ["Duration listened", fmtDuration(selected.durationListenedSec)],
                  ["Keypress outcome", KEYPRESS_LABELS[selected.keypress]],
                  ["Failure reason", selected.failureReason ?? "—"],
                  ["Note", selected.note ?? "—"],
                ].map(([term, value]) => (
                  <div key={term}>
                    <dt className="text-muted">{term}</dt>
                    <dd className="mt-0.5 font-medium text-teal-dark">{value}</dd>
                  </div>
                ))}
              </dl>
              {selectedConsent ? (
                <div
                  className={`rounded-lg px-4 py-3 text-xs leading-relaxed ${
                    selectedConsent.state === "withdrawn"
                      ? "bg-rose-soft text-rose"
                      : "bg-mint text-teal"
                  }`}
                >
                  <span className="font-semibold">
                    {CONSENT_META[selectedConsent.state].label}
                  </span>
                  {selectedConsent.state === "withdrawn"
                    ? ` — withdrawn ${selectedConsent.withdrawnAt ? fmtDate(selectedConsent.withdrawnAt) : ""} via ${selectedConsent.withdrawalChannel ?? "recorded withdrawal"}. Withdrawal stops future calls: queued retries are cancelled and the record leaves the dispatch queue. No learning penalty.`
                    : " — consent valid at dispatch and re-evaluated at every send. A withdrawal that syncs later stops future calls immediately."}
                </div>
              ) : null}
              <p className="text-xs text-muted">
                Provider callbacks are idempotent: duplicate callbacks for{" "}
                {selected.attemptId} are deduplicated server-side, and each
                dispatch keeps one unique attempt ID. Provider outcomes are
                distinct from tablet events.
              </p>
            </div>
          </>
        ) : (
          <p className="px-5 py-6 text-xs text-muted">
            Select an attempt ID in the table to view the full provider record
            — timestamps, listen duration, keypress, failure reason and
            consent effects.
          </p>
        )}
      </Card>
    </div>
  );
}
