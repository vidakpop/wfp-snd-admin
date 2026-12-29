/**
 * Dashboard aggregation — pure, deterministic selectors over the demo
 * fixtures. Server truth only: every figure is derived from records the
 * server actually received, and "pending / no coverage" renders as "—",
 * never zero (admin brief §02, §08).
 */
import { syncBand } from "@/lib/api";
import type {
  AudienceCode,
  DashboardDemoData,
  DeviceFact,
  IvrFact,
  ModuleFact,
  OpsItem,
  Week,
} from "@/lib/demo/dashboard";

/* -------------------------------------------------------------- filters */

export interface DashboardFilters {
  dateRange: string;
  community: string;
  audience: string;
  pathway: string;
  module: string;
  language: string;
  facilitator: string;
  device: string;
  contentVersion: string;
}

export const DEFAULT_FILTERS: DashboardFilters = {
  dateRange: "28 Nov – 28 Dec 2026",
  community: "All communities",
  audience: "All audiences",
  pathway: "All pathways",
  module: "All modules",
  language: "All languages",
  facilitator: "All facilitators",
  device: "All devices",
  contentVersion: "All versions",
};

export const isDefault = (f: DashboardFilters): boolean =>
  (Object.keys(DEFAULT_FILTERS) as (keyof DashboardFilters)[]).every(
    (key) => f[key] === DEFAULT_FILTERS[key],
  );

const isAll = (value: string): boolean => value.startsWith("All ");

/** Weeks covered by each date-range option (1-based week of the period). */
const WEEK_WINDOW: Record<string, Week[]> = {
  "28 Nov – 28 Dec 2026": [1, 2, 3, 4],
  "Last 14 days": [3, 4],
  "Last 7 days": [4],
};

/** Device "synced within window" threshold in days for each option. */
const DAY_WINDOW: Record<string, number> = {
  "28 Nov – 28 Dec 2026": 30,
  "Last 14 days": 14,
  "Last 7 days": 7,
};

/** "This reporting period" for the full range, otherwise the range label. */
export const windowLabel = (f: DashboardFilters): string =>
  f.dateRange === DEFAULT_FILTERS.dateRange
    ? "This reporting period"
    : f.dateRange.replace(/^Last/, "Within the last");

/* ------------------------------------------------------------ selectors */

const sum = (rows: ModuleFact[], pick: (row: ModuleFact) => number): number =>
  rows.reduce((acc, row) => acc + pick(row), 0);

/** Learning/delivery facts — every dimension filter applies. */
export function selectModuleFacts(
  data: DashboardDemoData,
  f: DashboardFilters,
): ModuleFact[] {
  const weeks = WEEK_WINDOW[f.dateRange];
  return data.moduleFacts.filter(
    (r) =>
      weeks.includes(r.week) &&
      (isAll(f.community) || r.community === f.community) &&
      (isAll(f.audience) || data.catalog.audienceLabels[r.audience] === f.audience) &&
      (isAll(f.pathway) || data.catalog.pathwayLabels[r.pathway] === f.pathway) &&
      (isAll(f.module) || r.module === f.module) &&
      (isAll(f.language) || data.catalog.languageLabels[r.language] === f.language) &&
      (isAll(f.facilitator) || r.facilitator === f.facilitator) &&
      (isAll(f.device) || r.device === f.device) &&
      (isAll(f.contentVersion) || r.contentVersion === f.contentVersion),
  );
}

/**
 * Facilitator tablet fleet. Devices carry no module dimension, so a module
 * filter honestly yields no coverage ("—" upstream) rather than a fake zero.
 */
export function selectDevices(
  data: DashboardDemoData,
  f: DashboardFilters,
): DeviceFact[] {
  if (!isAll(f.module)) return [];
  return data.deviceFacts.filter(
    (r) =>
      (isAll(f.community) || r.community === f.community) &&
      (isAll(f.audience) || data.catalog.audienceLabels[r.audience] === f.audience) &&
      (isAll(f.pathway) || data.catalog.pathwayLabels[r.pathway] === f.pathway) &&
      (isAll(f.language) || data.catalog.languageLabels[r.language] === f.language) &&
      (isAll(f.facilitator) || r.custodian === f.facilitator) &&
      (isAll(f.device) || r.code === f.device) &&
      (isAll(f.contentVersion) || r.installedVersion === f.contentVersion),
  );
}

/** IVR campaign aggregates — tracked per campaign, not per device. */
export function selectIvr(data: DashboardDemoData, f: DashboardFilters): IvrFact[] {
  if (!isAll(f.device)) return [];
  const weeks = WEEK_WINDOW[f.dateRange];
  return data.ivrFacts.filter(
    (r) =>
      weeks.includes(r.week) &&
      (isAll(f.community) || r.community === f.community) &&
      (isAll(f.audience) || data.catalog.audienceLabels[r.audience] === f.audience) &&
      (isAll(f.pathway) || data.catalog.pathwayLabels[r.pathway] === f.pathway) &&
      (isAll(f.module) || r.module === f.module) &&
      (isAll(f.language) || data.catalog.languageLabels[r.language] === f.language) &&
      (isAll(f.contentVersion) || r.contentVersion === f.contentVersion) &&
      (isAll(f.facilitator) || r.facilitator === f.facilitator),
  );
}

/**
 * Operational exceptions. A filter only narrows rows it actually scopes:
 * rows without that dimension (e.g. an import failure with no device) stay
 * visible. Date range is ignored — exceptions are current state.
 */
export function selectOps(data: DashboardDemoData, f: DashboardFilters): OpsItem[] {
  const optEq = (filterValue: string, rowValue: string | undefined): boolean =>
    isAll(filterValue) || rowValue === undefined || rowValue === filterValue;
  const audienceEq = (filterValue: string, rowValue: AudienceCode | undefined): boolean =>
    isAll(filterValue) ||
    rowValue === undefined ||
    data.catalog.audienceLabels[rowValue] === filterValue;
  return data.opsItems.filter(
    (r) =>
      optEq(f.community, r.community) &&
      optEq(f.device, r.device) &&
      optEq(f.facilitator, r.facilitator) &&
      optEq(f.module, r.module) &&
      audienceEq(f.audience, r.audience),
  );
}

/* ----------------------------------------------------------------- KPIs */

export interface Kpi {
  key: string;
  label: string;
  value: string;
  denominator?: string;
  hint: string;
  tone: "teal" | "amber" | "rose" | "sky";
  href: string;
}

const NO_MATCH = "No matching records — pending sync or outside the current filters";

const pct = (numerator: number, denominator: number): number =>
  Math.round((numerator / denominator) * 100);

export function computeKpis(data: DashboardDemoData, f: DashboardFilters): Kpi[] {
  const facts = selectModuleFacts(data, f);
  const household = facts.filter((r) => r.deliveryMode === "self-guided");
  const group = facts.filter((r) => r.deliveryMode === "facilitator-guided");
  const devices = selectDevices(data, f);
  const ivr = selectIvr(data, f);

  const assigned = sum(household, (r) => r.assigned);
  const reached = sum(household, (r) => r.started);
  const started = sum(household, (r) => r.started);
  const completed = sum(household, (r) => r.completed);
  const firstTotal = sum(facts, (r) => r.firstTotal);
  const firstCorrect = sum(facts, (r) => r.firstCorrect);
  const planned = sum(group, (r) => r.sessionsPlanned);
  const delivered = sum(group, (r) => r.sessionsDelivered);
  const eligible = ivr.reduce((acc, r) => acc + r.eligible, 0);
  const answered = ivr.reduce((acc, r) => acc + r.answered, 0);
  const received = devices.filter(
    (d) => d.lastSyncDaysAgo <= DAY_WINDOW[f.dateRange],
  ).length;

  return [
    {
      key: "devices",
      label: "Devices synced",
      value: devices.length > 0 ? String(received) : "—",
      denominator: devices.length > 0 ? String(devices.length) : undefined,
      hint:
        devices.length > 0
          ? `${windowLabel(f)} · of the assigned 20-tablet fleet`
          : NO_MATCH,
      tone: "teal",
      href: "/devices",
    },
    {
      key: "reach",
      label: "Participants reached",
      value: assigned > 0 ? String(reached) : "—",
      denominator: assigned > 0 ? String(assigned) : undefined,
      hint:
        assigned > 0
          ? "Unique active household (PBW) codes · of assigned"
          : NO_MATCH,
      tone: "teal",
      href: "/participants",
    },
    {
      key: "modules",
      label: "Modules completed",
      value: started > 0 ? String(completed) : "—",
      denominator: started > 0 ? String(started) : undefined,
      hint: started > 0 ? "Of household starters" : NO_MATCH,
      tone: "teal",
      href: "/analytics",
    },
    {
      key: "accuracy",
      label: "First-attempt accuracy",
      value: firstTotal > 0 ? `${pct(firstCorrect, firstTotal)}%` : "—",
      hint: firstTotal > 0 ? "Scored first answers only" : NO_MATCH,
      tone: "teal",
      href: "/analytics",
    },
    {
      key: "sessions",
      label: "Group sessions delivered",
      value: planned > 0 ? String(delivered) : "—",
      denominator: planned > 0 ? String(planned) : undefined,
      hint: planned > 0 ? "Completed checklists / planned" : NO_MATCH,
      tone: "amber",
      href: "/facilitators",
    },
    {
      key: "ivr",
      label: "IVR reach",
      value: eligible > 0 ? String(answered) : "—",
      denominator: eligible > 0 ? String(eligible) : undefined,
      hint:
        eligible > 0
          ? "Answered calls / eligible attempts · delivery indicator only"
          : NO_MATCH,
      tone: "teal",
      href: "/ivr",
    },
  ];
}

/* --------------------------------------------------------------- funnel */

export interface FunnelStepValue {
  label: string;
  sublabel: string;
  value: number | null;
  total: number | null;
  pct: number | null;
}

export interface FunnelColumn {
  key: string;
  title: string;
  note: string;
  steps: FunnelStepValue[];
}

const STEP_DEFS: { label: string; sublabel: string; pick: (r: ModuleFact) => number }[] = [
  { label: "Assigned", sublabel: "Assigned to the pathway's current module", pick: (r) => r.assigned },
  { label: "Started", sublabel: "Logged in and opened the module", pick: (r) => r.started },
  { label: "Video viewed", sublabel: "Played the module video", pick: (r) => r.videoViewed },
  { label: "Questions answered", sublabel: "Submitted at least one answer", pick: (r) => r.questionsAnswered },
  { label: "Completed", sublabel: "Met the module completion criteria", pick: (r) => r.completed },
];

const buildColumn = (
  key: string,
  title: string,
  note: string,
  rows: ModuleFact[],
  completedSublabel?: string,
): FunnelColumn => {
  const assigned = sum(rows, (r) => r.assigned);
  const hasRows = rows.length > 0 && assigned > 0;
  return {
    key,
    title,
    note,
    steps: STEP_DEFS.map((step) => {
      const value = hasRows ? sum(rows, step.pick) : null;
      return {
        label: step.label,
        sublabel:
          completedSublabel && step.label === "Completed"
            ? completedSublabel
            : step.sublabel,
        value,
        total: hasRows ? assigned : null,
        pct: value !== null ? Math.min((value / assigned) * 100, 100) : null,
      };
    }),
  };
};

export function computeFunnel(data: DashboardDemoData, f: DashboardFilters): FunnelColumn[] {
  const facts = selectModuleFacts(data, f);
  return [
    buildColumn(
      "household",
      "Household — self-guided (PBW)",
      "Attributed to logged-in participant codes · monthly unlock, one active module per participant in the period.",
      facts.filter((r) => r.deliveryMode === "self-guided"),
    ),
    buildColumn(
      "group",
      "Group — facilitator-guided (MIL & husbands)",
      "Attendance establishes presence, not individual achievement · completion reflects facilitator participation-complete checklists.",
      facts.filter((r) => r.deliveryMode === "facilitator-guided"),
      "Participation complete recorded",
    ),
  ];
}

/* -------------------------------------------------------------- trends */

export interface WeeklyCompletion {
  week: Week;
  label: string;
  /** null = no records received in that week (pending, not zero). */
  completed: number | null;
}

export function computeWeeklyCompletions(
  data: DashboardDemoData,
  f: DashboardFilters,
): WeeklyCompletion[] {
  const facts = selectModuleFacts(data, f);
  return ([1, 2, 3, 4] as Week[]).map((week) => {
    const rows = facts.filter((r) => r.week === week);
    return {
      week,
      label: data.period.weekLabels[week],
      completed: rows.length > 0 ? sum(rows, (r) => r.completed) : null,
    };
  });
}

export interface ModuleTrend {
  module: string;
  audienceLabel: string;
  started: number;
  completed: number;
  completionPct: number | null;
  activeMinutes: number;
  replays: number;
  skips: number;
  accuracyPct: number | null;
}

export function computeModuleTrends(
  data: DashboardDemoData,
  f: DashboardFilters,
): ModuleTrend[] {
  const facts = selectModuleFacts(data, f);
  const byModule = new Map<string, ModuleFact[]>();
  for (const row of facts) {
    const list = byModule.get(row.module) ?? [];
    list.push(row);
    byModule.set(row.module, list);
  }
  return [...byModule.entries()]
    .map(([module, rows]) => {
      const started = sum(rows, (r) => r.started);
      const completed = sum(rows, (r) => r.completed);
      const firstTotal = sum(rows, (r) => r.firstTotal);
      const firstCorrect = sum(rows, (r) => r.firstCorrect);
      return {
        module,
        audienceLabel: data.catalog.audienceLabels[rows[0].audience],
        started,
        completed,
        completionPct: started > 0 ? pct(completed, started) : null,
        activeMinutes: sum(rows, (r) => r.activeMinutes),
        replays: sum(rows, (r) => r.replays),
        skips: sum(rows, (r) => r.skips),
        accuracyPct: firstTotal > 0 ? pct(firstCorrect, firstTotal) : null,
      };
    })
    .sort((a, b) => a.module.localeCompare(b.module));
}

/* ------------------------------------------------------------ freshness */

export interface FreshnessSummary {
  asOf: string;
  received: number | null;
  expected: number;
  stale: number;
  staleCommunities: string[];
  lastSyncNote: string;
}

export function computeFreshness(
  data: DashboardDemoData,
  f: DashboardFilters,
): FreshnessSummary {
  const devices = selectDevices(data, f);
  const received = devices.filter(
    (d) => d.lastSyncDaysAgo <= DAY_WINDOW[f.dateRange],
  ).length;
  const staleRows = devices.filter((d) => syncBand(d.lastSyncDaysAgo) === "stale");
  return {
    asOf: data.asOf,
    received: devices.length > 0 ? received : null,
    expected: devices.length,
    stale: staleRows.length,
    staleCommunities: [...new Set(staleRows.map((d) => d.community))].sort(),
    lastSyncNote: data.lastSyncNote,
  };
}

/* ------------------------------------------------------------ formatters */

export const formatMinutes = (minutes: number): string =>
  minutes > 0 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : "—";
