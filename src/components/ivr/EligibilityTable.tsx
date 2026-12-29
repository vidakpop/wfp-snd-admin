import {
  ATTEMPTS,
  fmtDate,
  fmtDayTime,
  LANGUAGE_NAMES,
  recordDispatchState,
  type EligibilityRecord,
  type IvrAttempt,
  type IvrCampaign,
} from "@/lib/demo/ivr";
import { CONSENT_META } from "@/components/ivr/status";

const TONE_CHIPS: Record<string, string> = {
  teal: "bg-mint text-teal",
  amber: "bg-amber-soft text-amber",
  rose: "bg-rose-soft text-rose",
  sky: "bg-sky-soft text-sky",
  gray: "bg-offwhite text-muted border border-border",
};

/**
 * Eligibility view for one campaign (brief §11): synced milestone records
 * with consent state, masked phone link, dispatch state and withdraw
 * effects. Server component — no interactivity needed.
 */
export function EligibilityTable({
  campaign,
  records,
}: {
  campaign: IvrCampaign;
  records: EligibilityRecord[];
}) {
  const attemptsByCode = new Map<string, IvrAttempt[]>();
  for (const a of ATTEMPTS) {
    if (a.campaignId !== campaign.id) continue;
    const list = attemptsByCode.get(a.participantCode) ?? [];
    list.push(a);
    attemptsByCode.set(a.participantCode, list);
  }

  return (
    <div className="max-w-full overflow-x-auto">
      <table className="w-full min-w-[1080px] border-collapse">
        <thead className="table-head">
          <tr className="table-row">
            <th scope="col" className="px-4 py-3 text-left">Participant code</th>
            <th scope="col" className="px-4 py-3 text-left">Community / group</th>
            <th scope="col" className="px-4 py-3 text-left">Language</th>
            <th scope="col" className="px-4 py-3 text-left">Milestone (synced)</th>
            <th scope="col" className="px-4 py-3 text-left">Consent</th>
            <th scope="col" className="px-4 py-3 text-left">Phone link</th>
            <th scope="col" className="px-4 py-3 text-left">Dispatch state</th>
            <th scope="col" className="px-4 py-3 text-right">Attempts</th>
          </tr>
        </thead>
        <tbody>
          {records.map((r) => {
            const consent = CONSENT_META[r.consentState];
            const dispatch = recordDispatchState(r, campaign);
            const rows = attemptsByCode.get(r.participantCode) ?? [];
            const last = rows.length > 0 ? rows[rows.length - 1] : null;
            const lastAt = last
              ? (last.sentAt ?? last.scheduledAt ?? null)
              : null;
            return (
              <tr key={`${r.campaignId}-${r.participantCode}`} className="table-row">
                <td className="table-cell font-medium">{r.participantCode}</td>
                <td className="table-cell">
                  {r.community}
                  <span className="block text-xs text-muted">{r.groupId}</span>
                </td>
                <td className="table-cell">{LANGUAGE_NAMES[r.languageId] ?? r.languageId}</td>
                <td className="table-cell">
                  {r.milestone}
                  <span className="block text-xs text-muted">
                    {r.sessionRef} · synced {fmtDayTime(r.milestoneSyncedAt)} · {r.sourceDevice}
                  </span>
                </td>
                <td className="table-cell">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${consent.chip}`}
                  >
                    {consent.label}
                  </span>
                  {r.consentState === "consented" && r.consentedAt ? (
                    <span className="mt-1 block text-xs text-muted">
                      {r.consentSource} · {fmtDate(r.consentedAt)}
                    </span>
                  ) : null}
                  {r.consentState === "withdrawn" && r.withdrawnAt ? (
                    <span className="mt-1 block text-xs text-rose">
                      {r.withdrawalChannel} · {fmtDate(r.withdrawnAt)} — future calls stopped
                    </span>
                  ) : null}
                  {r.consentState === "none" && r.consentNote ? (
                    <span className="mt-1 block max-w-64 text-xs text-muted">{r.consentNote}</span>
                  ) : null}
                </td>
                <td className="table-cell text-xs">
                  {r.consentState === "none" ? (
                    "Not linked — no call"
                  ) : (
                    <>
                      <span className="font-medium text-teal-dark">{r.msisdnMasked}</span>
                      <span className="mt-1 block text-muted">
                        Encrypted at rest · hash {r.msisdnHash}
                        {r.consentState === "withdrawn"
                          ? " · withdrawal on file, queue entry removed"
                          : ""}
                      </span>
                    </>
                  )}
                </td>
                <td className="table-cell">
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${TONE_CHIPS[dispatch.tone]}`}
                  >
                    {dispatch.label}
                  </span>
                  {dispatch.note ? (
                    <span className="mt-1 block max-w-64 text-xs text-muted">{dispatch.note}</span>
                  ) : null}
                </td>
                <td className="table-cell text-right">
                  {rows.length > 0 ? (
                    <>
                      {rows.length}
                      {lastAt ? (
                        <span className="block text-xs text-muted">
                          last {fmtDayTime(lastAt)}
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
          {records.length === 0 ? (
            <tr className="table-row">
              <td className="table-cell text-muted" colSpan={8}>
                No synced milestone records for this campaign yet — eligibility
                is evaluated only after the qualifying event syncs.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
