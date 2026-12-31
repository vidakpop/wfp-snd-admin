"use client";

/**
 * Call-out roster — the printable register a facilitator reads roll call
 * from (MOH-513 household-register pattern: identity block, present
 * boxes, signature column, guest lines). RESTRICTED: it is the one
 * artifact that carries master-roster names (PRV-02) — the on-screen
 * portal and every other export stay codes-only.
 */
import Link from "next/link";
import { useState } from "react";
import { useLiveResource } from "@/components/data/use-live-resource";
import { LiveSection } from "@/components/data/live-section";
import { getCohortDetail, downloadGroupRoster, type CohortDetail } from "@/lib/api";
import { toast } from "sonner";

const AUDIENCE_LABEL: Record<string, string> = {
  MIL: "Mothers-in-law",
  HUSBAND: "Husbands",
  PBW: "Pregnant & breastfeeding women",
};

function BlankLine({ label }: { label: string }) {
  return (
    <p className="flex items-baseline gap-2">
      <span className="text-xs text-muted">{label}</span>
      <span className="flex-1 border-b border-dotted border-ink/40" />
    </p>
  );
}

function RosterSheet({ detail }: { detail: CohortDetail }) {
  const { cohort, community, participants } = detail;
  const current = cohort.assignments.filter((a) => a.is_current);

  return (
    <div
      id="roster-sheet"
      className="mx-auto max-w-[820px] rounded-xl border border-ink/20 bg-white p-8 text-ink shadow-sm print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none"
    >
      <style>{`@media print {
        body * { visibility: hidden; }
        #roster-sheet, #roster-sheet * { visibility: visible; }
        #roster-sheet { position: absolute; inset: 0; width: 100%; }
      }`}</style>

      <div className="mb-4 flex items-start justify-between gap-4 border-b-2 border-ink pb-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ink/60">
            WFP · SND · Samburu SBCC programme
          </p>
          <h1 className="text-xl font-bold">Call-out roster</h1>
          <p className="text-sm">
            {cohort.cohort_name} · <span className="font-mono">{cohort.group_code}</span>
          </p>
        </div>
        <p className="rounded border-2 border-rose-600 px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-rose-600">
          Restricted — contains names
        </p>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-3">
        <p>
          <span className="text-muted">Community: </span>
          {community?.display_name ?? "—"}
        </p>
        <p>
          <span className="text-muted">Pathway: </span>
          {AUDIENCE_LABEL[cohort.audience] ?? cohort.audience}
        </p>
        <p>
          <span className="text-muted">Facilitator: </span>
          {current.length > 0
            ? current.map((a) => a.facilitator_name).join(", ")
            : "Unassigned"}
        </p>
        <p>
          <span className="text-muted">Meets: </span>
          {cohort.meeting_schedule ?? "—"}
        </p>
        <p>
          <span className="text-muted">Next module: </span>
          {cohort.target_module ?? "—"}
        </p>
        <p>
          <span className="text-muted">Roster size: </span>
          {cohort.roster_size}
        </p>
      </div>

      <div className="mb-3 grid grid-cols-3 gap-4">
        <BlankLine label="Session date" />
        <BlankLine label="Module" />
        <BlankLine label="Session #" />
      </div>

      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-y border-ink text-left text-[11px] uppercase tracking-wide text-ink/70">
            <th className="w-8 py-2 pr-2">#</th>
            <th className="py-2 pr-3">Participant</th>
            <th className="w-20 py-2 pr-3">PIN</th>
            <th className="w-16 py-2 pr-3 text-center">Present</th>
            <th className="py-2">Notes / signature</th>
          </tr>
        </thead>
        <tbody>
          {participants.length === 0 ? (
            <tr>
              <td colSpan={5} className="py-6 text-center text-muted">
                Roll-call-only group — record attendance as group counts.
              </td>
            </tr>
          ) : (
            participants.map((p, i) => (
              <tr key={p.participant_code} className="border-b border-ink/30">
                <td className="py-2.5 pr-2 tabular-nums text-muted">{i + 1}</td>
                <td className="py-2.5 pr-3">
                  <span className="font-medium">
                    {p.display_name ?? "— no name recorded"}
                  </span>
                  <span className="block font-mono text-[11px] text-muted">
                    {p.participant_code}
                  </span>
                </td>
                <td className="py-2.5 pr-3 font-mono text-xs">
                  {p.pin_display ?? "—"}
                </td>
                <td className="py-2.5 pr-3 text-center text-lg leading-none">☐</td>
                <td className="py-2.5" />
              </tr>
            ))
          )}
        </tbody>
      </table>

      <div className="mt-4 space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink/70">
          Guests attending (not on the roster)
        </p>
        <BlankLine label="1." />
        <BlankLine label="2." />
        <BlankLine label="3." />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-6 text-sm">
        <BlankLine label="Facilitator sign-off" />
        <BlankLine label="Date" />
      </div>

      <p className="mt-4 border-t border-ink/30 pt-2 text-[11px] text-muted">
        Restricted master-roster document (PRV-02): keep it with the
        facilitator, never leave it unattended. Sync the tablet within the
        next connectivity window so attendance reaches the programme portal.
      </p>
    </div>
  );
}

export function GroupRosterLive({ groupCode }: { groupCode: string }) {
  const resource = useLiveResource(() => getCohortDetail(groupCode));
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      const blob = await downloadGroupRoster(groupCode);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `roster-${groupCode}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("Call-out roster downloaded");
    } catch {
      toast.error("Roster download failed — try again");
    } finally {
      setBusy(false);
    }
  };

  return (
    <LiveSection
      resource={resource}
      label="call-out roster"
      listHref={`/groups/${groupCode}`}
      notFoundCode={groupCode}
      skeleton={
        <div className="h-[600px] animate-pulse rounded-xl bg-mint-soft/60" />
      }
      renderLive={(detail) => (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
            <Link
              href={`/groups/${groupCode}`}
              className="text-sm text-teal hover:underline"
            >
              ← Back to group
            </Link>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={download}
                disabled={busy}
                className="rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal disabled:opacity-50"
              >
                {busy ? "Downloading…" : "Download roster .xlsx"}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-lg bg-teal px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-deep"
              >
                Print roster
              </button>
            </div>
          </div>
          <RosterSheet detail={detail} />
        </>
      )}
      renderDemo={() => (
        <p className="text-sm text-muted">
          The call-out roster needs the live API — demo mode serves the group
          register through the community pages.
        </p>
      )}
    />
  );
}
