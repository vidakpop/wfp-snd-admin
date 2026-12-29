"use client";

/**
 * IVR tracking dashboard (design p25 + brief §11): filterable KPI cards
 * (Eligible, Queued, Attempted, Answered, Completed/listen-threshold,
 * Failed, Opted out, Retries due, Unknown), campaign table and the
 * operational follow-up strip. Server pages pass slim typed data; all KPI
 * math runs through the shared pure helpers in src/lib/demo/ivr.ts so
 * server- and client-rendered numbers can never drift.
 */
import Link from "next/link";
import { useState } from "react";
import {
  Badge,
  Card,
  CardHeader,
  FilterBar,
  FilterSelect,
  StatCard,
} from "@/components/ui";
import { STATUS_META } from "@/components/ivr/status";
import {
  computeKpis,
  LISTEN_THRESHOLD_SEC,
  MESSAGE_DURATION_SEC,
  type CampaignStatus,
  type IvrKpis,
  type KpiAttempt,
  type KpiRecord,
} from "@/lib/demo/ivr";

export interface DashboardCampaign {
  id: string;
  name: string;
  moduleId: string;
  moduleVersion: string;
  jingleId: string;
  languageId: string;
  languageName: string;
  triggerRule: string;
  contactWindowStart: string;
  contactWindowEnd: string;
  activeDays: string[];
  retryMax: number;
  retryIntervalHours: number;
  status: CampaignStatus;
}

const STATUS_OPTIONS = ["All statuses", "Draft", "Testing", "Approved", "Paused"];

function statusOptionToStatus(option: string): CampaignStatus | "All statuses" {
  switch (option) {
    case "Draft":
      return "draft";
    case "Testing":
      return "testing";
    case "Approved":
      return "approved";
    case "Paused":
      return "paused";
    default:
      return "All statuses";
  }
}

/** KPI card list from a merged snapshot; draft-only scopes show "—". */
function kpiCards(k: IvrKpis): {
  label: string;
  value: string;
  denominator?: string;
  tone: "teal" | "amber" | "rose" | "sky";
  hint: string;
}[] {
  if (!k.hasData) {
    const placeholder = {
      value: "—",
      denominator: undefined,
    };
    return [
      { label: "Eligible", ...placeholder, tone: "teal", hint: "Draft campaign — no eligibility evaluation or dispatch." },
      { label: "Queued", ...placeholder, tone: "sky", hint: "Draft campaign — nothing reaches the provider queue." },
      { label: "Attempted", ...placeholder, tone: "teal", hint: "Draft campaign — no dialled codes." },
      { label: "Answered", ...placeholder, tone: "teal", hint: "Provider connection signal unavailable (no dispatch)." },
      { label: "Completed", ...placeholder, tone: "teal", hint: "Listen-duration signal unavailable (no dispatch)." },
      { label: "Failed", ...placeholder, tone: "rose", hint: "Provider failure signal unavailable (no dispatch)." },
      { label: "Opted out", ...placeholder, tone: "amber", hint: "No withdrawal records in scope." },
      { label: "Retries due", ...placeholder, tone: "amber", hint: "No retry schedule in scope." },
      { label: "Unknown", ...placeholder, tone: "sky", hint: "No provider callbacks in scope — unknown is not failed." },
    ];
  }
  const attemptedHint =
    k.withdrawnAttempted > 0
      ? `Unique dialled codes — includes ${k.withdrawnAttempted} code(s) attempted before withdrawal.`
      : "Unique dialled codes; queued at the provider is not dialled.";
  return [
    {
      label: "Eligible",
      value: String(k.eligible),
      denominator: String(k.milestoneSynced),
      tone: "teal",
      hint: `Consented participants at dispatch evaluation. ${k.noConsent} without a consent record (offline captures appear only after sync), ${k.optedOut} withdrawn — none callable.`,
    },
    {
      label: "Queued",
      value: String(k.queued),
      denominator: String(k.eligible),
      tone: "sky",
      hint: "Provider queue snapshot — queued is separate from actually dialled.",
    },
    {
      label: "Attempted",
      value: String(k.attempted),
      denominator: String(k.eligible),
      tone: "teal",
      hint: attemptedHint,
    },
    {
      label: "Answered",
      value: String(k.answered),
      denominator: String(k.attempted),
      tone: "teal",
      hint: "Provider-confirmed connections; a shared phone may be answered by another household member.",
    },
    {
      label: `Completed (listen ≥ ${LISTEN_THRESHOLD_SEC}s)`,
      value: String(k.completed),
      denominator: String(k.answered),
      tone: "teal",
      hint: `Listened ≥ ${LISTEN_THRESHOLD_SEC}s of the ${MESSAGE_DURATION_SEC}s message — duration is a provider signal, reported where available.`,
    },
    {
      label: "Failed",
      value: String(k.failed),
      denominator: String(k.attempted),
      tone: "rose",
      hint: "Max retries reached, invalid number or provider error — see failure reasons in attempt history.",
    },
    {
      label: "Opted out",
      value: String(k.optedOut),
      denominator: String(k.milestoneSynced),
      tone: "amber",
      hint: "Withdrawals stop future calls; pending withdrawals sync promptly. No learning penalty.",
    },
    {
      label: "Retries due",
      value: String(k.retriesDue),
      denominator: String(k.attempted),
      tone: "amber",
      hint: "Scheduled within the approved window and interval; consent validity is re-checked at dispatch.",
    },
    {
      label: "Unknown",
      value: String(k.unknownCallbacks),
      denominator: String(k.attempted),
      tone: "sky",
      hint: "Missing provider callbacks — unknown is not failed; reconcile with the provider.",
    },
  ];
}

export function IvrDashboard({
  campaigns,
  records,
  attempts,
}: {
  campaigns: DashboardCampaign[];
  records: KpiRecord[];
  attempts: KpiAttempt[];
}) {
  const [campaignFilter, setCampaignFilter] = useState("All campaigns");
  const [languageFilter, setLanguageFilter] = useState("All languages");
  const [statusFilter, setStatusFilter] = useState("All statuses");

  const languageOptions = [
    "All languages",
    ...Array.from(new Set(campaigns.map((c) => c.languageName))),
  ];
  const campaignOptions = ["All campaigns", ...campaigns.map((c) => c.id)];

  const statusValue = statusOptionToStatus(statusFilter);
  const filtered = campaigns.filter(
    (c) =>
      (campaignFilter === "All campaigns" || c.id === campaignFilter) &&
      (languageFilter === "All languages" || c.languageName === languageFilter) &&
      (statusValue === "All statuses" || c.status === statusValue),
  );

  const retryMaxByCampaign: Record<string, number> = {};
  for (const c of campaigns) retryMaxByCampaign[c.id] = c.retryMax;

  const scopedIds = filtered.map((c) => c.id);
  const kpis = computeKpis(records, attempts, retryMaxByCampaign, scopedIds);
  const cards = kpiCards(kpis);

  const perCampaign = new Map(
    campaigns.map((c) => [
      c.id,
      computeKpis(records, attempts, retryMaxByCampaign, [c.id]),
    ]),
  );

  return (
    <div className="space-y-4">
      <FilterBar>
        <FilterSelect
          label="Campaign"
          options={campaignOptions}
          value={campaignFilter}
          onChange={setCampaignFilter}
        />
        <FilterSelect
          label="Language"
          options={languageOptions}
          value={languageFilter}
          onChange={setLanguageFilter}
        />
        <FilterSelect
          label="Status"
          options={STATUS_OPTIONS}
          value={statusFilter}
          onChange={setStatusFilter}
        />
        <span className="ml-auto text-xs text-muted">
          {filtered.length} of {campaigns.length} campaigns · filters apply to
          KPIs and the table
        </span>
      </FilterBar>

      {/* KPI cards — every value shows numerator/denominator (brief §11) */}
      <Card>
        <CardHeader
          title="Delivery & reach"
          description="Provider outcomes are distinct from tablet events; unknown status is not failed. Unique participant codes are counted across the selected campaigns — a draft-only selection shows no evaluated data."
        />
        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => (
            <StatCard
              key={c.label}
              label={c.label}
              value={c.value}
              denominator={c.denominator}
              hint={c.hint}
              tone={c.tone}
            />
          ))}
        </div>
      </Card>

      {/* Campaign table */}
      <Card>
        <CardHeader
          title="Campaigns"
          description="Select a campaign to view configuration, eligible, queued, attempts and outcomes."
        />
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[1080px] border-collapse">
            <thead className="table-head">
              <tr className="table-row">
                <th scope="col" className="px-4 py-3 text-left">Campaign</th>
                <th scope="col" className="px-4 py-3 text-left">Module · version</th>
                <th scope="col" className="px-4 py-3 text-left">Jingle / message</th>
                <th scope="col" className="px-4 py-3 text-left">Language</th>
                <th scope="col" className="px-4 py-3 text-left">Trigger rule</th>
                <th scope="col" className="px-4 py-3 text-left">Schedule (EAT)</th>
                <th scope="col" className="px-4 py-3 text-left">Retry policy</th>
                <th scope="col" className="px-4 py-3 text-right">Eligible</th>
                <th scope="col" className="px-4 py-3 text-right">Attempted</th>
                <th scope="col" className="px-4 py-3 text-right">Reached</th>
                <th scope="col" className="px-4 py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => {
                const k = perCampaign.get(c.id);
                const draft = !k?.hasData;
                return (
                  <tr key={c.id} className="table-row">
                    <td className="table-cell">
                      <Link
                        href={`/ivr/campaigns/${c.id}`}
                        className="font-medium text-teal underline decoration-border underline-offset-2 hover:decoration-teal"
                      >
                        {c.id}
                      </Link>
                      <span className="block text-xs text-muted">{c.name}</span>
                    </td>
                    <td className="table-cell whitespace-nowrap">
                      {c.moduleId} · {c.moduleVersion}
                    </td>
                    <td className="table-cell whitespace-nowrap text-xs">{c.jingleId}</td>
                    <td className="table-cell">{c.languageName}</td>
                    <td className="table-cell">{c.triggerRule}</td>
                    <td className="table-cell whitespace-nowrap">
                      {c.contactWindowStart}–{c.contactWindowEnd}
                      <span className="block text-xs text-muted">
                        {c.activeDays.join(", ")}
                      </span>
                    </td>
                    <td className="table-cell whitespace-nowrap">
                      Max {c.retryMax} · {c.retryIntervalHours}h apart
                    </td>
                    <td className="table-cell text-right">
                      {draft ? "—" : `${k?.eligible} / ${k?.milestoneSynced}`}
                    </td>
                    <td className="table-cell text-right">
                      {draft ? "—" : `${k?.attempted} / ${k?.eligible}`}
                    </td>
                    <td className="table-cell text-right">
                      {draft ? "—" : `${k?.answered} / ${k?.attempted}`}
                    </td>
                    <td className="table-cell">
                      <Badge tone={STATUS_META[c.status].tone}>
                        {STATUS_META[c.status].label}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 ? (
                <tr className="table-row">
                  <td className="table-cell text-muted" colSpan={11}>
                    No campaigns match the selected filters.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Operational follow-up strip */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-amber-soft px-5 py-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-amber">
          Operational follow-up
        </p>
        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-amber">
          {kpis.hasData ? kpis.retriesDue : "—"} retries due
        </span>
        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-amber">
          {kpis.hasData ? kpis.unknownCallbacks : "—"} unknown callbacks
        </span>
        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-amber">
          {kpis.hasData ? kpis.noConsent : "—"} consent records to verify
        </span>
        <span className="text-xs text-amber">
          Review consent before dispatch — hold on conflicts; withdrawal stops
          future calls.
        </span>
      </div>

      {/* Reading guidance (§11 attribution caveat + offline logic) */}
      <Card>
        <CardHeader
          title="Reading this dashboard"
          description="Scope, denominators and provider signals for the numbers above."
        />
        <ul className="list-disc space-y-1.5 px-5 py-4 pl-9 text-xs leading-relaxed text-muted">
          <li>
            Eligibility is evaluated only after the qualifying event and the
            consent state have synced. A milestone on a tablet that has not
            synced is not yet visible here.
          </li>
          <li>
            Provider outcomes are distinct from tablet events. Dispatches
            without an outcome callback appear as Unknown — unknown is not
            failed, and queued is not dialled.
          </li>
          <li>
            Connected calls are a delivery proxy: a shared phone may be
            answered by another household member. Treat answered or listened
            calls as delivery indicators, not verified individual
            comprehension.
          </li>
          <li>
            Phones are stored encrypted and displayed only as{" "}
            <span className="font-medium text-teal-dark">+254 7XX XXX XXX</span>;
            IVR consent is separate from registration and PIN linking.
          </li>
        </ul>
      </Card>
    </div>
  );
}
