/**
 * Learning analytics — deterministic synthetic demo fixtures (ticket WFP-47).
 *
 * Metric definitions follow admin brief §10 (LEARNING ANALYTICS) exactly:
 * every aggregate carries its denominator, scope and exclusions so pages can
 * state them inline. All data below is synthetic — zero real participant
 * data. Participants appear only as opaque codes; never names, PINs or phone
 * numbers (§04, §14).
 *
 * The fixtures model what the server has *received* (§09 event contract:
 * login_success / login_failed, question_shown, answer_submitted,
 * question_skipped, timeout, media replay, narration_play, game_turn /
 * game_reveal, attendance_recorded, discussion_confirmed, checklist_saved,
 * session_completed). Data held on offline tablets is excluded and shown as
 * pending, never as zero.
 *
 * Household consistency algebra (self-guided questions):
 *   shown              = scoredAnswered + explicitSkips + timeoutsNoResponse
 *   firstCorrect       = attempts.one
 *   finalCorrect       = attempts.one + two + three + fourPlus
 *   requiringRetry     = attempts.two + three + fourPlus + unresolved
 *   abandoned          = first incorrect and never retried (distinct from
 *                        unresolved, which retried but stayed incorrect)
 * Skips (deliberate) and timeouts (exited without response) are NEVER merged.
 */
import { DEMO_MODE } from "@/lib/api";
import { FACILITATORS, communityName } from "./facilitators";
import { COMMUNITY_NAMES, groupById } from "./registry";

/* ------------------------------------------------------------------ */
/* Vocabulary                                                          */
/* ------------------------------------------------------------------ */

export type Audience = "MIL" | "HUSBAND" | "PBW";
export type HouseholdLanguage = "samburu" | "sw";
export type GroupSessionStatus = "delivered" | "sync-pending" | "planned";
export type ChecklistStatus = "complete" | "partial" | "pending";

export const ANALYTICS_AS_OF = "28 Dec 2026, 18:40";
export const ANALYTICS_PERIOD = { start: "28 Nov 2026", end: "28 Dec 2026" };
export const IDLE_CUTOFF_SECONDS = 30;
export const WATCH_THRESHOLD_PCT = 90;
export const SYNC_COVERAGE_NOTE =
  "17 of 20 expected tablets synced in period · TAB-SMB-C-010, TAB-SMB-H-009 and TAB-SMB-H-010 have not synced in period — their events may be missing (pending is not zero)";
export const SHOW_DEMO_NOTE = DEMO_MODE;

/** Community names derive from the canonical registry (no redefined records). */
export const COMMUNITIES: readonly string[] = COMMUNITY_NAMES;

export interface ModuleMeta {
  id: string;
  title: string;
  released: string;
  activeVersions: string[];
}

/** Tracked household modules this cycle — ids and titles are content.ts's
 * canonical PW-PBW-HOME pathway modules; each module is the registry target
 * of exactly one PBW cohort (see MODULE_OWNER below). */
export const HOUSEHOLD_MODULES: ModuleMeta[] = [
  { id: "PBW02", title: "Registering with M-PESA", released: "26 Nov 2026", activeVersions: ["v1.0.0"] },
  { id: "PBW03", title: "Your Phone Is Your Bank", released: "1 Dec 2026", activeVersions: ["v1.0.0"] },
  { id: "PBW04", title: "Shopping Well with KES 300", released: "7 Dec 2026", activeVersions: ["v1.0.0", "v1.1.0"] },
  { id: "PBW05", title: "At the Market: Working with Vendors", released: "14 Dec 2026", activeVersions: ["v1.0.0"] },
];

/** Group-pathway modules referenced by facilitator session records. */
export const GROUP_MODULES = [
  "MIL01", "MIL02", "MIL03", "MIL04", "MIL05", "MIL06",
  "HUSB01", "HUSB02", "HUSB03", "HUSB04", "HUSB05", "HUSB06",
];

export const HOUSEHOLD_LANGUAGES: HouseholdLanguage[] = ["samburu", "sw"];

export function languageLabel(id: string): string {
  if (id === "sw") return "Swahili";
  if (id === "samburu") return "Samburu";
  if (id === "turkana") return "Turkana";
  return id;
}

export function languageIdFromLabel(label: string): HouseholdLanguage | null {
  if (label === "Samburu") return "samburu";
  if (label === "Swahili") return "sw";
  return null;
}

/** Registry target module → owning community: each tracked module is the
 * current-cycle target of exactly one PBW cohort (GRP-SMBC-PBW-03 → PBW05,
 * GRP-SGTM-PBW-01 → PBW04, GRP-ANGN-PBW-02 → PBW03, GRP-ARCP-PBW-01 → PBW02). */
const MODULE_OWNER: Record<string, string> = {
  PBW02: "Archer's Post",
  PBW03: "Angata Nanyukie",
  PBW04: "Suguta Marmar",
  PBW05: "Maralal Central",
};

/* Deterministic largest-remainder split — no randomness anywhere in this file. */
function splitExact(total: number, weights: number[]): number[] {
  const weightTotal = weights.reduce((a, b) => a + b, 0);
  const fracs = weights.map((w) => (total * w) / weightTotal);
  const base = fracs.map((f) => Math.floor(f));
  let remainder = total - base.reduce((a, b) => a + b, 0);
  const order = fracs
    .map((f, i) => ({ i, frac: f - Math.floor(f) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  let k = 0;
  while (remainder > 0 && order.length > 0) {
    base[order[k % order.length].i] += 1;
    remainder -= 1;
    k += 1;
  }
  return base;
}

const clamp0 = (n: number): number => Math.max(0, n);
const sum = (xs: number[]): number => xs.reduce((a, b) => a + b, 0);

/* ------------------------------------------------------------------ */
/* Login & reach (§10: both measures separate; facilitator separate;     */
/* unsuccessful logins are diagnostic only)                             */
/* ------------------------------------------------------------------ */

export interface ReachRow {
  community: string;
  groupId: string;
  assigned: number;
  reachedLogins: number;
  eligibleActivity: number;
  startersAny: number;
  completersAny: number;
  failedAttempts: number;
  failedCodes: number;
}

/** Reach per canonical PBW cohort. startersAny sums to 144 and completersAny
 * to 112 — the dashboard "participants reached 144/200" and "modules
 * completed 112/144" KPIs derive from these rows. Archer's Post is barely
 * engaged: household tablets are pending delivery and the cohort temporarily
 * shares the facilitator tablet (registry community note). */
export const REACH_ROWS: ReachRow[] = [
  { community: "Maralal Central", groupId: "GRP-SMBC-PBW-03", assigned: 80, reachedLogins: 70, eligibleActivity: 68, startersAny: 66, completersAny: 51, failedAttempts: 8, failedCodes: 4 },
  { community: "Suguta Marmar", groupId: "GRP-SGTM-PBW-01", assigned: 50, reachedLogins: 46, eligibleActivity: 44, startersAny: 42, completersAny: 33, failedAttempts: 6, failedCodes: 3 },
  { community: "Angata Nanyukie", groupId: "GRP-ANGN-PBW-02", assigned: 40, reachedLogins: 36, eligibleActivity: 34, startersAny: 32, completersAny: 25, failedAttempts: 5, failedCodes: 3 },
  { community: "Archer's Post", groupId: "GRP-ARCP-PBW-01", assigned: 30, reachedLogins: 9, eligibleActivity: 7, startersAny: 4, completersAny: 3, failedAttempts: 3, failedCodes: 2 },
];

export interface FacilitatorLoginRow {
  facilitatorId: string;
  community: string;
  logins: number;
  failed: number;
}

/** Login counts mirror facilitators.ts logins_30d / failed_logins_30d exactly. */
export const FACILITATOR_LOGIN_ROWS: FacilitatorLoginRow[] = [
  { facilitatorId: "FAC-001", community: "Maralal Central", logins: 5, failed: 0 },
  { facilitatorId: "FAC-002", community: "Maralal Central", logins: 4, failed: 0 },
  { facilitatorId: "FAC-003", community: "Suguta Marmar", logins: 6, failed: 0 },
  { facilitatorId: "FAC-004", community: "Suguta Marmar", logins: 1, failed: 0 },
  { facilitatorId: "FAC-005", community: "Angata Nanyukie", logins: 4, failed: 0 },
  { facilitatorId: "FAC-006", community: "Angata Nanyukie", logins: 3, failed: 0 },
  { facilitatorId: "FAC-007", community: "Baragoi", logins: 2, failed: 2 },
  { facilitatorId: "FAC-008", community: "Archer's Post", logins: 4, failed: 0 },
  { facilitatorId: "FAC-009", community: "Suguta Marmar", logins: 5, failed: 0 },
];

export interface ReachSummary {
  assigned: number;
  reachedLogins: number;
  eligibleActivity: number;
  startersAny: number;
  completersAny: number;
  failedAttempts: number;
  failedCodes: number;
}

export function reachSummary(community: string | null): ReachSummary {
  const rows = community ? REACH_ROWS.filter((r) => r.community === community) : REACH_ROWS;
  return {
    assigned: sum(rows.map((r) => r.assigned)),
    reachedLogins: sum(rows.map((r) => r.reachedLogins)),
    eligibleActivity: sum(rows.map((r) => r.eligibleActivity)),
    startersAny: sum(rows.map((r) => r.startersAny)),
    completersAny: sum(rows.map((r) => r.completersAny)),
    failedAttempts: sum(rows.map((r) => r.failedAttempts)),
    failedCodes: sum(rows.map((r) => r.failedCodes)),
  };
}

export interface FacilitatorLoginSummary {
  logins: number;
  facilitators: number;
  failed: number;
}

export function facilitatorLoginSummary(community: string | null): FacilitatorLoginSummary {
  const rows = community ? FACILITATOR_LOGIN_ROWS.filter((r) => r.community === community) : FACILITATOR_LOGIN_ROWS;
  return {
    logins: sum(rows.map((r) => r.logins)),
    facilitators: rows.length,
    failed: sum(rows.map((r) => r.failed)),
  };
}

/* ------------------------------------------------------------------ */
/* Completion (§10: assigned denominator; started-to-completed separate) */
/* ------------------------------------------------------------------ */

/** Per tracked module: assigned = owning cohort's roster; started/completed
 * are that cohort's starters and completers of the module (registry target
 * module). Totals: 200 assigned / 144 started / 112 completed — equal to the
 * REACH_ROWS sums, so module-view and cohort-view completions agree.
 * PBW03 carries one extra starter outside its owner: the featured Maralal
 * participant GRP-SMBC-PBW-03-P01 works self-paced one module behind her
 * cohort target (see FEATURED_P01) — counted in the straggler cell below. */
const COMPLETION_BASE: Record<string, { assigned: number; started: number; completed: number }> = {
  PBW02: { assigned: 30, started: 4, completed: 3 },
  PBW03: { assigned: 40, started: 32, completed: 25 },
  PBW04: { assigned: 50, started: 42, completed: 33 },
  PBW05: { assigned: 80, started: 65, completed: 51 },
};

/** Self-paced reach-ahead outside the owner cohort (not roster-assigned this
 * module this cycle; assigned 0 keeps the module-view assigned total at 200). */
const COMPLETION_STRAGGLERS: { community: string; moduleId: string; assigned: number; started: number; completed: number }[] = [
  { community: "Maralal Central", moduleId: "PBW03", assigned: 0, started: 1, completed: 0 },
];

export interface CompletionRow {
  community: string;
  moduleId: string;
  assigned: number;
  started: number;
  completed: number;
}

export const COMPLETION_ROWS: CompletionRow[] = [
  ...HOUSEHOLD_MODULES.flatMap((m) => {
    const base = COMPLETION_BASE[m.id];
    const owner = MODULE_OWNER[m.id];
    return COMMUNITIES.map((c) => ({
      community: c,
      moduleId: m.id,
      assigned: c === owner ? base.assigned : 0,
      started: c === owner ? base.started : 0,
      completed: c === owner ? base.completed : 0,
    }));
  }),
  ...COMPLETION_STRAGGLERS,
];

export interface ModuleCompletion {
  moduleId: string;
  assigned: number;
  started: number;
  completed: number;
}

export function completionByModule(f: { community: string | null; module: string | null }): ModuleCompletion[] {
  const rows = COMPLETION_ROWS.filter(
    (r) => (!f.community || r.community === f.community) && (!f.module || r.moduleId === f.module),
  );
  return HOUSEHOLD_MODULES.filter((m) => !f.module || m.id === f.module).map((m) => {
    const modRows = rows.filter((r) => r.moduleId === m.id);
    return {
      moduleId: m.id,
      assigned: sum(modRows.map((r) => r.assigned)),
      started: sum(modRows.map((r) => r.started)),
      completed: sum(modRows.map((r) => r.completed)),
    };
  });
}

export function completionTotals(mods: ModuleCompletion[]): { assigned: number; started: number; completed: number } {
  return {
    assigned: sum(mods.map((m) => m.assigned)),
    started: sum(mods.map((m) => m.started)),
    completed: sum(mods.map((m) => m.completed)),
  };
}

/* ------------------------------------------------------------------ */
/* Question-level fixtures (household self-guided scored questions +     */
/* unscored reflection screens). §10: first-attempt accuracy excludes   */
/* unscored, skipped, invalid. Historical rows reference the exact      */
/* content version viewed — answer keys are never merged.              */
/* ------------------------------------------------------------------ */

export type QuestionAttempts = {
  one: number;
  two: number;
  three: number;
  fourPlus: number;
  unresolved: number;
  abandoned: number;
};

export type LatencyBands = { under10: number; sec10to30: number; sec30to60: number; over60: number };

export interface QuestionStatRow {
  questionId: string;
  label: string;
  moduleId: string;
  languageId: HouseholdLanguage;
  contentVersion: string;
  community: string;
  unscored: boolean;
  shown: number;
  eligibleToSkip: number;
  explicitSkips: number;
  timeoutsNoResponse: number;
  scoredAnswered: number;
  firstCorrect: number;
  attempts: QuestionAttempts;
  medianLatencySec: number | null;
  medianActiveSec: number | null;
  latencyBands: LatencyBands;
}

interface QuestionSpec {
  questionId: string;
  label: string;
  baseShown: number;
  firstCorrectRate: number;
  skipRate: number;
  timeoutRate: number;
  medianLatencySec: number;
  medianActiveSec: number;
  unscored?: boolean;
  versionRates?: Record<string, number>;
}

const QUESTION_SPECS: Record<string, QuestionSpec[]> = {
  /* PBW02 (owner: Archer's Post — 4 starters; small-n rows are honest) */
  PBW02: [
    { questionId: "PBW02-Q01", label: "What you need to register", baseShown: 4, firstCorrectRate: 0.75, skipRate: 0, timeoutRate: 0.25, medianLatencySec: 16, medianActiveSec: 34 },
    { questionId: "PBW02-Q02", label: "Why the registered name matters", baseShown: 4, firstCorrectRate: 0.5, skipRate: 0, timeoutRate: 0, medianLatencySec: 22, medianActiveSec: 48 },
    { questionId: "PBW02-Q03", label: "Keeping the PIN safe", baseShown: 3, firstCorrectRate: 0.33, skipRate: 0, timeoutRate: 0.33, medianLatencySec: 19, medianActiveSec: 41 },
    { questionId: "PBW02-Q04", label: "What to check after registering", baseShown: 3, firstCorrectRate: 0.67, skipRate: 0, timeoutRate: 0, medianLatencySec: 15, medianActiveSec: 33 },
    { questionId: "PBW02-Q05", label: "Who can help you register", baseShown: 2, firstCorrectRate: 0.5, skipRate: 0, timeoutRate: 0, medianLatencySec: 17, medianActiveSec: 38 },
    { questionId: "PBW02-Q06", label: "Using the balance check", baseShown: 2, firstCorrectRate: 0.5, skipRate: 0, timeoutRate: 0, medianLatencySec: 13, medianActiveSec: 29 },
    { questionId: "PBW02-CHECK", label: "Reflection: my registration plan", baseShown: 2, firstCorrectRate: 0, skipRate: 0, timeoutRate: 0, medianLatencySec: 0, medianActiveSec: 0, unscored: true },
  ],
  /* PBW03 (owner: Angata Nanyukie — 32 starters + 1 Maralal straggler) */
  PBW03: [
    { questionId: "PBW03-Q01", label: "Where money waits safely", baseShown: 33, firstCorrectRate: 0.85, skipRate: 0.05, timeoutRate: 0.03, medianLatencySec: 11, medianActiveSec: 24 },
    { questionId: "PBW03-Q02", label: "Why the account matters", baseShown: 31, firstCorrectRate: 0.66, skipRate: 0.09, timeoutRate: 0.04, medianLatencySec: 19, medianActiveSec: 42 },
    { questionId: "PBW03-Q03", label: "Sandbox practice vs real money", baseShown: 29, firstCorrectRate: 0.71, skipRate: 0.08, timeoutRate: 0.04, medianLatencySec: 16, medianActiveSec: 36 },
    { questionId: "PBW03-Q04", label: "What a transaction record shows", baseShown: 27, firstCorrectRate: 0.74, skipRate: 0.07, timeoutRate: 0.03, medianLatencySec: 15, medianActiveSec: 33 },
    { questionId: "PBW03-Q05", label: "Who to ask for help", baseShown: 26, firstCorrectRate: 0.68, skipRate: 0.08, timeoutRate: 0.04, medianLatencySec: 18, medianActiveSec: 39 },
    { questionId: "PBW03-Q06", label: "Keeping the phone safe", baseShown: 25, firstCorrectRate: 0.81, skipRate: 0.06, timeoutRate: 0.03, medianLatencySec: 14, medianActiveSec: 30 },
    { questionId: "PBW03-CHECK", label: "Reflection: my savings goal", baseShown: 24, firstCorrectRate: 0, skipRate: 0.09, timeoutRate: 0.03, medianLatencySec: 0, medianActiveSec: 0, unscored: true },
  ],
  /* PBW04 (owner: Suguta Marmar — 42 starters; v1.0.0/v1.1.0 mix) */
  PBW04: [
    { questionId: "PBW04-Q01", label: "Planning before shopping", baseShown: 42, firstCorrectRate: 0.8, skipRate: 0.06, timeoutRate: 0.03, medianLatencySec: 13, medianActiveSec: 28 },
    { questionId: "PBW04-Q02", label: "Unit prices at the stall", baseShown: 40, firstCorrectRate: 0.66, skipRate: 0.09, timeoutRate: 0.04, medianLatencySec: 18, medianActiveSec: 41 },
    { questionId: "PBW04-Q03", label: "Comparing two sellers", baseShown: 38, firstCorrectRate: 0.66, skipRate: 0.11, timeoutRate: 0.05, medianLatencySec: 24, medianActiveSec: 55, versionRates: { "v1.0.0": 0.48, "v1.1.0": 0.74 } },
    { questionId: "PBW04-Q04", label: "What the shopping list protects", baseShown: 36, firstCorrectRate: 0.7, skipRate: 0.08, timeoutRate: 0.04, medianLatencySec: 17, medianActiveSec: 37 },
    { questionId: "PBW04-Q05", label: "Counting change at the till", baseShown: 35, firstCorrectRate: 0.76, skipRate: 0.07, timeoutRate: 0.03, medianLatencySec: 15, medianActiveSec: 32 },
    { questionId: "PBW04-Q06", label: "When the budget runs short", baseShown: 34, firstCorrectRate: 0.69, skipRate: 0.08, timeoutRate: 0.04, medianLatencySec: 19, medianActiveSec: 43 },
    { questionId: "PBW04-CHECK", label: "Reflection: my market list", baseShown: 32, firstCorrectRate: 0, skipRate: 0.1, timeoutRate: 0.03, medianLatencySec: 0, medianActiveSec: 0, unscored: true },
  ],
  /* PBW05 (owner: Maralal Central — 65 starters on the cohort target module) */
  PBW05: [
    { questionId: "PBW05-Q01", label: "Greeting the vendor", baseShown: 65, firstCorrectRate: 0.84, skipRate: 0.06, timeoutRate: 0.03, medianLatencySec: 12, medianActiveSec: 26 },
    { questionId: "PBW05-Q02", label: "Asking the price clearly", baseShown: 63, firstCorrectRate: 0.62, skipRate: 0.13, timeoutRate: 0.05, medianLatencySec: 23, medianActiveSec: 52 },
    { questionId: "PBW05-Q03", label: "Weighing what you buy", baseShown: 61, firstCorrectRate: 0.82, skipRate: 0.05, timeoutRate: 0.03, medianLatencySec: 12, medianActiveSec: 27 },
    { questionId: "PBW05-Q04", label: "When the vendor offers credit", baseShown: 59, firstCorrectRate: 0.76, skipRate: 0.07, timeoutRate: 0.04, medianLatencySec: 15, medianActiveSec: 31 },
    { questionId: "PBW05-Q05", label: "Counting your change", baseShown: 57, firstCorrectRate: 0.68, skipRate: 0.09, timeoutRate: 0.04, medianLatencySec: 19, medianActiveSec: 44 },
    { questionId: "PBW05-Q06", label: "Finding a fairer price", baseShown: 56, firstCorrectRate: 0.72, skipRate: 0.08, timeoutRate: 0.03, medianLatencySec: 16, medianActiveSec: 36 },
    { questionId: "PBW05-CHECK", label: "Reflection: one market habit", baseShown: 54, firstCorrectRate: 0, skipRate: 0.1, timeoutRate: 0.03, medianLatencySec: 0, medianActiveSec: 0, unscored: true },
  ],
};

const LANGUAGE_SHARE: Record<HouseholdLanguage, number> = { samburu: 0.75, sw: 0.25 };
const LANGUAGE_FACTOR: Record<HouseholdLanguage, { accuracy: number; latency: number; skip: number }> = {
  samburu: { accuracy: 1, latency: 1, skip: 1 },
  sw: { accuracy: 0.93, latency: 1.2, skip: 1.3 },
};
const VERSION_SHARES: Record<string, Record<string, number>> = {
  PBW02: { "v1.0.0": 1 },
  PBW03: { "v1.0.0": 1 },
  PBW04: { "v1.0.0": 0.4, "v1.1.0": 0.6 },
  PBW05: { "v1.0.0": 1 },
};

/** Where a question wording was revised, results are kept per exact version. */
export const QUESTION_REVISION_NOTES: Record<string, string> = {
  "PBW04-Q03":
    "Wording revised in v1.1.0 after language review flagged ambiguity. v1.0.0 results are retained as received and are never recalculated against the v1.1.0 answer key.",
};

const ZERO_ATTEMPTS: QuestionAttempts = { one: 0, two: 0, three: 0, fourPlus: 0, unresolved: 0, abandoned: 0 };

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));

/**
 * Two-stage deterministic generation:
 *  1. exact aggregates per module × language × version (combo scope);
 *  2. largest-remainder split across communities, deriving each row's shown
 *     from its own parts so per-row algebra holds exactly
 *     (shown = scoredAnswered + explicitSkips + timeoutsNoResponse).
 */
function buildQuestionRows(): QuestionStatRow[] {
  const rows: QuestionStatRow[] = [];
  for (const mod of HOUSEHOLD_MODULES) {
    const shares = COMMUNITIES.map((c) => (c === MODULE_OWNER[mod.id] ? 1 : 0));
    for (const spec of QUESTION_SPECS[mod.id]) {
      for (const languageId of HOUSEHOLD_LANGUAGES) {
        for (const [contentVersion, versionShare] of Object.entries(VERSION_SHARES[mod.id])) {
          const comboShown = clamp0(Math.round(spec.baseShown * LANGUAGE_SHARE[languageId] * versionShare));
          const comboSkips = clamp0(Math.round(comboShown * spec.skipRate * LANGUAGE_FACTOR[languageId].skip));
          const comboTimeouts = clamp0(Math.round(comboShown * spec.timeoutRate));
          const comboAnswered = clamp0(comboShown - comboSkips - comboTimeouts);
          const comboMedianLatency = spec.unscored ? 0 : Math.round(spec.medianLatencySec * LANGUAGE_FACTOR[languageId].latency);
          const comboMedianActive = spec.unscored ? 0 : Math.round(spec.medianActiveSec * LANGUAGE_FACTOR[languageId].latency);
          /* Latency bands shift right for Swahili (secondary-language reading pace). */
          const bandWeights = languageId === "sw" ? [22, 38, 24, 16] : [34, 42, 17, 7];
          let comboAttempts: QuestionAttempts;
          if (spec.unscored) {
            comboAttempts = { ...ZERO_ATTEMPTS };
          } else {
            const rate = clamp01((spec.versionRates?.[contentVersion] ?? spec.firstCorrectRate) * LANGUAGE_FACTOR[languageId].accuracy);
            const one = clamp0(Math.round(comboAnswered * rate));
            const incorrect = clamp0(comboAnswered - one);
            const [two, three, fourPlus, unresolved, abandoned] = splitExact(incorrect, [32, 10, 3, 6, 49]);
            comboAttempts = { one, two, three, fourPlus, unresolved, abandoned };
          }
          const comboEngaged = clamp0(comboShown - comboSkips - comboTimeouts);
          const skipsSplit = splitExact(comboSkips, shares);
          const timeoutsSplit = splitExact(comboTimeouts, shares);
          const engagedSplit = splitExact(comboEngaged, shares);
          const attemptSplits: Record<keyof QuestionAttempts, number[]> = {
            one: splitExact(comboAttempts.one, shares),
            two: splitExact(comboAttempts.two, shares),
            three: splitExact(comboAttempts.three, shares),
            fourPlus: splitExact(comboAttempts.fourPlus, shares),
            unresolved: splitExact(comboAttempts.unresolved, shares),
            abandoned: splitExact(comboAttempts.abandoned, shares),
          };
          COMMUNITIES.forEach((community, i) => {
            const isUnscored = spec.unscored === true;
            const attempts: QuestionAttempts = {
              one: attemptSplits.one[i],
              two: attemptSplits.two[i],
              three: attemptSplits.three[i],
              fourPlus: attemptSplits.fourPlus[i],
              unresolved: attemptSplits.unresolved[i],
              abandoned: attemptSplits.abandoned[i],
            };
            /* Derive each row's own totals from its parts so per-row algebra
             * holds exactly: shown = answered + skips + timeouts (scored) or
             * engaged + skips + timeouts (unscored screens). */
            const rowAnswered =
              attempts.one + attempts.two + attempts.three + attempts.fourPlus + attempts.unresolved + attempts.abandoned;
            const rowBands = splitExact(rowAnswered, bandWeights);
            const rowShown = isUnscored
              ? engagedSplit[i] + skipsSplit[i] + timeoutsSplit[i]
              : rowAnswered + skipsSplit[i] + timeoutsSplit[i];
            rows.push({
              questionId: spec.questionId,
              label: spec.label,
              moduleId: mod.id,
              languageId,
              contentVersion,
              community,
              unscored: isUnscored,
              shown: rowShown,
              eligibleToSkip: rowShown,
              explicitSkips: skipsSplit[i],
              timeoutsNoResponse: timeoutsSplit[i],
              scoredAnswered: rowAnswered,
              firstCorrect: attempts.one,
              attempts,
              medianLatencySec: isUnscored ? null : comboMedianLatency,
              medianActiveSec: isUnscored ? null : comboMedianActive,
              latencyBands: {
                under10: rowBands[0],
                sec10to30: rowBands[1],
                sec30to60: rowBands[2],
                over60: rowBands[3],
              },
            });
          });
        }
      }
    }
  }
  return rows;
}

export const QUESTION_ROWS: QuestionStatRow[] = buildQuestionRows();

/* ------------------------------------------------------------------ */
/* Question filtering, aggregation and grouped medians                  */
/* ------------------------------------------------------------------ */

export interface ScopeFilter {
  community: string | null;
  module: string | null;
  language: string | null;
  version: string | null;
}

export const NULLABLE_FILTER = (value: string): string | null =>
  value.startsWith("All ") ? null : value;

export function filterQuestions(f: ScopeFilter): QuestionStatRow[] {
  return QUESTION_ROWS.filter(
    (r) =>
      (!f.community || r.community === f.community) &&
      (!f.module || r.moduleId === f.module) &&
      (!f.language || r.languageId === f.language) &&
      (!f.version || r.contentVersion === f.version),
  );
}

export interface QuestionAggregate {
  shown: number;
  eligibleToSkip: number;
  explicitSkips: number;
  timeoutsNoResponse: number;
  unscoredShown: number;
  scoredAnswered: number;
  firstCorrect: number;
  finalCorrect: number;
  requiringRetry: number;
  attempts: QuestionAttempts;
  latencyBands: LatencyBands;
}

export function aggregateQuestions(rows: QuestionStatRow[]): QuestionAggregate {
  const scored = rows.filter((r) => !r.unscored);
  const attempts: QuestionAttempts = {
    one: sum(scored.map((r) => r.attempts.one)),
    two: sum(scored.map((r) => r.attempts.two)),
    three: sum(scored.map((r) => r.attempts.three)),
    fourPlus: sum(scored.map((r) => r.attempts.fourPlus)),
    unresolved: sum(scored.map((r) => r.attempts.unresolved)),
    abandoned: sum(scored.map((r) => r.attempts.abandoned)),
  };
  const firstCorrect = attempts.one;
  return {
    shown: sum(rows.map((r) => r.shown)),
    eligibleToSkip: sum(rows.map((r) => r.eligibleToSkip)),
    explicitSkips: sum(rows.map((r) => r.explicitSkips)),
    timeoutsNoResponse: sum(rows.map((r) => r.timeoutsNoResponse)),
    unscoredShown: sum(rows.filter((r) => r.unscored).map((r) => r.shown)),
    scoredAnswered: sum(scored.map((r) => r.scoredAnswered)),
    firstCorrect,
    finalCorrect: attempts.one + attempts.two + attempts.three + attempts.fourPlus,
    requiringRetry: attempts.two + attempts.three + attempts.fourPlus + attempts.unresolved,
    attempts,
    latencyBands: {
      under10: sum(scored.map((r) => r.latencyBands.under10)),
      sec10to30: sum(scored.map((r) => r.latencyBands.sec10to30)),
      sec30to60: sum(scored.map((r) => r.latencyBands.sec30to60)),
      over60: sum(scored.map((r) => r.latencyBands.over60)),
    },
  };
}

/**
 * Grouped median for first-response latency: interpolated inside the band
 * that contains the middle response (last band assumed 60–120 s). Returns
 * null when no responses were received in scope — never zero.
 */
export function groupedMedianSeconds(bands: LatencyBands): number | null {
  const ranges: Array<[number, number, number]> = [
    [0, 10, bands.under10],
    [10, 30, bands.sec10to30],
    [30, 60, bands.sec30to60],
    [60, 120, bands.over60],
  ];
  const total = sum(ranges.map((r) => r[2]));
  if (total === 0) return null;
  const pos = total / 2;
  let cumulative = 0;
  for (const [lo, hi, count] of ranges) {
    if (count > 0 && cumulative + count >= pos) {
      return Math.round(lo + ((pos - cumulative) / count) * (hi - lo));
    }
    cumulative += count;
  }
  return null;
}

/** Grouped median for per-session active minutes (last band assumed 30–50 min). */
export function groupedMedianMinutes(buckets: ActiveBuckets): number | null {
  const ranges: Array<[number, number, number]> = [
    [0, 10, buckets.under10],
    [10, 20, buckets.min10to20],
    [20, 30, buckets.min20to30],
    [30, 50, buckets.over30],
  ];
  const total = sum(ranges.map((r) => r[2]));
  if (total === 0) return null;
  const pos = total / 2;
  let cumulative = 0;
  for (const [lo, hi, count] of ranges) {
    if (count > 0 && cumulative + count >= pos) {
      return Math.round(lo + ((pos - cumulative) / count) * (hi - lo));
    }
    cumulative += count;
  }
  return null;
}

export interface QuestionSummaryRow {
  questionId: string;
  label: string;
  moduleId: string;
  languageId: HouseholdLanguage;
  contentVersion: string;
  unscored: boolean;
  aggregate: QuestionAggregate;
  medianLatencySec: number | null;
  medianEstimate: boolean;
  medianActiveSec: number | null;
}

/** Per question + language + version, aggregated across communities in scope. */
export function questionSummaries(f: ScopeFilter): QuestionSummaryRow[] {
  const rows = filterQuestions(f);
  const groups = new Map<string, QuestionStatRow[]>();
  for (const row of rows) {
    const key = `${row.questionId}|${row.languageId}|${row.contentVersion}`;
    const bucket = groups.get(key);
    if (bucket) bucket.push(row);
    else groups.set(key, [row]);
  }
  const summaries: QuestionSummaryRow[] = [];
  for (const groupRows of groups.values()) {
    const first = groupRows[0];
    const aggregate = aggregateQuestions(groupRows);
    /* All community rows of one combo share the combo's declared medians;
     * only cross-combine scopes fall back to a grouped estimate. */
    const sharedMedian = groupRows.every((r) => r.medianLatencySec === first.medianLatencySec);
    const sharedActive = groupRows.every((r) => r.medianActiveSec === first.medianActiveSec);
    summaries.push({
      questionId: first.questionId,
      label: first.label,
      moduleId: first.moduleId,
      languageId: first.languageId,
      contentVersion: first.contentVersion,
      unscored: first.unscored,
      aggregate,
      medianLatencySec: sharedMedian ? first.medianLatencySec : groupedMedianSeconds(aggregate.latencyBands),
      medianEstimate: !sharedMedian,
      medianActiveSec: sharedActive ? first.medianActiveSec : null,
    });
  }
  return summaries.sort(
    (a, b) =>
      a.questionId.localeCompare(b.questionId) ||
      a.languageId.localeCompare(b.languageId) ||
      a.contentVersion.localeCompare(b.contentVersion),
  );
}

export interface MlvAccuracyRow {
  moduleId: string;
  languageId: HouseholdLanguage;
  contentVersion: string;
  shown: number;
  scoredAnswered: number;
  firstCorrect: number;
  finalCorrect: number;
  requiringRetry: number;
  explicitSkips: number;
  medianLatencySec: number | null;
}

/** First-attempt accuracy per module × language × version (§10 scope). */
export function accuracyByModuleLanguageVersion(f: ScopeFilter): MlvAccuracyRow[] {
  const rows = filterQuestions(f).filter((r) => !r.unscored);
  const groups = new Map<string, QuestionStatRow[]>();
  for (const row of rows) {
    const key = `${row.moduleId}|${row.languageId}|${row.contentVersion}`;
    const bucket = groups.get(key);
    if (bucket) bucket.push(row);
    else groups.set(key, [row]);
  }
  const out: MlvAccuracyRow[] = [];
  for (const groupRows of groups.values()) {
    const agg = aggregateQuestions(groupRows);
    const sharedMedian = groupRows.every((r) => r.medianLatencySec === groupRows[0].medianLatencySec);
    out.push({
      moduleId: groupRows[0].moduleId,
      languageId: groupRows[0].languageId,
      contentVersion: groupRows[0].contentVersion,
      shown: agg.shown,
      scoredAnswered: agg.scoredAnswered,
      firstCorrect: agg.firstCorrect,
      finalCorrect: agg.finalCorrect,
      requiringRetry: agg.requiringRetry,
      explicitSkips: agg.explicitSkips,
      medianLatencySec: sharedMedian ? groupRows[0].medianLatencySec : groupedMedianSeconds(agg.latencyBands),
    });
  }
  return out.sort(
    (a, b) =>
      a.moduleId.localeCompare(b.moduleId) ||
      a.languageId.localeCompare(b.languageId) ||
      a.contentVersion.localeCompare(b.contentVersion),
  );
}

/** All received rows for one question (any language/version) — drill-down scope. */
export function questionRowsById(questionId: string): QuestionStatRow[] {
  return QUESTION_ROWS.filter((r) => r.questionId === questionId);
}

/* ------------------------------------------------------------------ */
/* Video & narration (§10: unique plays, replay events, watch coverage  */
/* excluding seek gaps, completed plays at ≥90% threshold, read-aloud   */
/* replays by screen/language)                                         */
/* ------------------------------------------------------------------ */

export interface MediaRow {
  community: string;
  moduleId: string;
  languageId: HouseholdLanguage;
  videoId: string;
  videoPlays: number;
  videoViewers: number;
  videoReplays: number;
  videoReplayViewers: number;
  videoCompleted90: number;
  medianWatchPct: number;
  narrationPlays: number;
  narrationReplays: number;
}

const SESSIONS_PER_MODULE: Record<string, number> = { PBW02: 5, PBW03: 36, PBW04: 47, PBW05: 74 };

function buildMediaRows(): MediaRow[] {
  const rows: MediaRow[] = [];
  for (const mod of HOUSEHOLD_MODULES) {
    const owner = MODULE_OWNER[mod.id];
    for (const languageId of HOUSEHOLD_LANGUAGES) {
      for (const community of COMMUNITIES) {
        /* Tracked-module activity happens in the owning cohort's community. */
        const share = community === owner ? 1 : 0;
        const videoPlays = clamp0(Math.round(SESSIONS_PER_MODULE[mod.id] * share * LANGUAGE_SHARE[languageId] * 1.15));
        const videoViewers = clamp0(Math.round(COMPLETION_BASE[mod.id].started * share * LANGUAGE_SHARE[languageId]));
        const isSw = languageId === "sw";
        rows.push({
          community,
          moduleId: mod.id,
          languageId,
          videoId: `${mod.id}-VID-01`,
          videoPlays,
          videoViewers,
          videoReplays: clamp0(Math.round(videoPlays * (isSw ? 0.29 : 0.21))),
          videoReplayViewers: clamp0(Math.round(videoViewers * (isSw ? 0.28 : 0.22))),
          videoCompleted90: clamp0(Math.round(videoPlays * (isSw ? 0.64 : 0.72))),
          medianWatchPct: isSw ? 88 : 92,
          narrationPlays: clamp0(Math.round(videoPlays * 2.4)),
          narrationReplays: clamp0(Math.round(videoPlays * 2.4 * (isSw ? 0.19 : 0.15))),
        });
      }
    }
  }
  return rows;
}

export const MEDIA_ROWS: MediaRow[] = buildMediaRows();

export interface MediaSummary {
  videoPlays: number;
  videoViewers: number;
  videoReplays: number;
  videoReplayViewers: number;
  videoCompleted90: number;
  narrationPlays: number;
  narrationReplays: number;
  medianWatchPct: number | null;
}

export function filterMedia(f: ScopeFilter): MediaRow[] {
  return MEDIA_ROWS.filter(
    (r) =>
      (!f.community || r.community === f.community) &&
      (!f.module || r.moduleId === f.module) &&
      (!f.language || r.languageId === f.language),
  );
}

export function mediaSummary(f: ScopeFilter): MediaSummary {
  const rows = filterMedia(f);
  const watchWeighted = rows.filter((r) => r.videoPlays > 0);
  const watchTotal = sum(watchWeighted.map((r) => r.videoPlays));
  return {
    videoPlays: sum(rows.map((r) => r.videoPlays)),
    videoViewers: sum(rows.map((r) => r.videoViewers)),
    videoReplays: sum(rows.map((r) => r.videoReplays)),
    videoReplayViewers: sum(rows.map((r) => r.videoReplayViewers)),
    videoCompleted90: sum(rows.map((r) => r.videoCompleted90)),
    narrationPlays: sum(rows.map((r) => r.narrationPlays)),
    narrationReplays: sum(rows.map((r) => r.narrationReplays)),
    medianWatchPct:
      watchTotal > 0
        ? Math.round(sum(watchWeighted.map((r) => r.medianWatchPct * r.videoPlays)) / watchTotal)
        : null,
  };
}

export interface MediaByModuleLanguage {
  moduleId: string;
  languageId: HouseholdLanguage;
  videoPlays: number;
  videoViewers: number;
  videoReplays: number;
  videoReplayViewers: number;
  videoCompleted90: number;
  medianWatchPct: number | null;
  narrationPlays: number;
  narrationReplays: number;
}

export function mediaByModuleLanguage(f: ScopeFilter): MediaByModuleLanguage[] {
  const rows = filterMedia(f);
  const groups = new Map<string, MediaRow[]>();
  for (const row of rows) {
    const key = `${row.moduleId}|${row.languageId}`;
    const bucket = groups.get(key);
    if (bucket) bucket.push(row);
    else groups.set(key, [row]);
  }
  const out: MediaByModuleLanguage[] = [];
  for (const groupRows of groups.values()) {
    const plays = sum(groupRows.map((r) => r.videoPlays));
    out.push({
      moduleId: groupRows[0].moduleId,
      languageId: groupRows[0].languageId,
      videoPlays: plays,
      videoViewers: sum(groupRows.map((r) => r.videoViewers)),
      videoReplays: sum(groupRows.map((r) => r.videoReplays)),
      videoReplayViewers: sum(groupRows.map((r) => r.videoReplayViewers)),
      videoCompleted90: sum(groupRows.map((r) => r.videoCompleted90)),
      medianWatchPct:
        plays > 0
          ? Math.round(sum(groupRows.map((r) => r.medianWatchPct * r.videoPlays)) / plays)
          : null,
      narrationPlays: sum(groupRows.map((r) => r.narrationPlays)),
      narrationReplays: sum(groupRows.map((r) => r.narrationReplays)),
    });
  }
  return out.sort((a, b) => a.moduleId.localeCompare(b.moduleId) || a.languageId.localeCompare(b.languageId));
}

/** Read-aloud replay counts by screen and language (module screens S02/S04/S06). */
export interface ReadAloudRow {
  moduleId: string;
  languageId: HouseholdLanguage;
  screenId: string;
  replays: number;
}

function buildReadAloudRows(): ReadAloudRow[] {
  const rows: ReadAloudRow[] = [];
  for (const mod of HOUSEHOLD_MODULES) {
    for (const languageId of HOUSEHOLD_LANGUAGES) {
      const moduleReplays = sum(
        MEDIA_ROWS.filter((r) => r.moduleId === mod.id && r.languageId === languageId).map((r) => r.narrationReplays),
      );
      const [s02, s04, s06] = splitExact(moduleReplays, [42, 34, 24]);
      rows.push(
        { moduleId: mod.id, languageId, screenId: `${mod.id}-S02`, replays: s02 },
        { moduleId: mod.id, languageId, screenId: `${mod.id}-S04`, replays: s04 },
        { moduleId: mod.id, languageId, screenId: `${mod.id}-S06`, replays: s06 },
      );
    }
  }
  return rows;
}

export const READ_ALOUD_ROWS: ReadAloudRow[] = buildReadAloudRows();

export function readAloudTop(f: { module: string | null; language: string | null }, limit = 6): ReadAloudRow[] {
  return READ_ALOUD_ROWS.filter(
    (r) => (!f.module || r.moduleId === f.module) && (!f.language || r.languageId === f.language),
  )
    .sort((a, b) => b.replays - a.replays || a.screenId.localeCompare(b.screenId))
    .slice(0, limit);
}

/* ------------------------------------------------------------------ */
/* Active learning time (§10: foreground intervals with approved idle   */
/* cutoff; wall time, video watch and response time kept distinct)     */
/* ------------------------------------------------------------------ */

export type ActiveBuckets = { under10: number; min10to20: number; min20to30: number; over30: number };

export interface ActiveRow {
  community: string;
  moduleId: string;
  languageId: HouseholdLanguage;
  sessions: number;
  activeMinutes: number;
  wallMinutes: number;
  videoWatchMinutes: number;
  responseMinutes: number;
  buckets: ActiveBuckets;
}

const ACTIVE_MEDIAN_PER_MODULE: Record<string, number> = { PBW02: 14, PBW03: 15, PBW04: 16, PBW05: 17 };
const ACTIVE_LANGUAGE_SHARE: number[] = [75, 25];

function buildActiveRows(): ActiveRow[] {
  const rows: ActiveRow[] = [];
  for (const mod of HOUSEHOLD_MODULES) {
    const shares = COMMUNITIES.map((c) => (c === MODULE_OWNER[mod.id] ? 1 : 0));
    const sessionsPerCommunity = splitExact(SESSIONS_PER_MODULE[mod.id], shares);
    COMMUNITIES.forEach((community, i) => {
      const perLanguage = splitExact(sessionsPerCommunity[i], ACTIVE_LANGUAGE_SHARE);
      HOUSEHOLD_LANGUAGES.forEach((languageId, li) => {
        const sessions = perLanguage[li];
        const activeMinutes = sessions * ACTIVE_MEDIAN_PER_MODULE[mod.id];
        const bucketSplit = splitExact(sessions, [34, 38, 19, 9]);
        rows.push({
          community,
          moduleId: mod.id,
          languageId,
          sessions,
          activeMinutes,
          wallMinutes: Math.round(activeMinutes * 1.75),
          videoWatchMinutes: Math.round(activeMinutes * 0.55),
          responseMinutes: Math.round(activeMinutes * 0.32),
          buckets: { under10: bucketSplit[0], min10to20: bucketSplit[1], min20to30: bucketSplit[2], over30: bucketSplit[3] },
        });
      });
    });
  }
  return rows;
}

export const ACTIVE_ROWS: ActiveRow[] = buildActiveRows();

export interface ActiveSummary {
  sessions: number;
  activeMinutes: number;
  wallMinutes: number;
  videoWatchMinutes: number;
  responseMinutes: number;
  buckets: ActiveBuckets;
  medianActiveMinutes: number | null;
}

export function activeSummary(f: { community: string | null; module: string | null; language: string | null }): ActiveSummary {
  const rows = ACTIVE_ROWS.filter(
    (r) =>
      (!f.community || r.community === f.community) &&
      (!f.module || r.moduleId === f.module) &&
      (!f.language || r.languageId === f.language),
  );
  const buckets: ActiveBuckets = {
    under10: sum(rows.map((r) => r.buckets.under10)),
    min10to20: sum(rows.map((r) => r.buckets.min10to20)),
    min20to30: sum(rows.map((r) => r.buckets.min20to30)),
    over30: sum(rows.map((r) => r.buckets.over30)),
  };
  return {
    sessions: sum(rows.map((r) => r.sessions)),
    activeMinutes: sum(rows.map((r) => r.activeMinutes)),
    wallMinutes: sum(rows.map((r) => r.wallMinutes)),
    videoWatchMinutes: sum(rows.map((r) => r.videoWatchMinutes)),
    responseMinutes: sum(rows.map((r) => r.responseMinutes)),
    buckets,
    medianActiveMinutes: groupedMedianMinutes(buckets),
  };
}

/* ------------------------------------------------------------------ */
/* Facilitator group sessions (§10: planned vs delivered, attendance   */
/* separate from turns, checklist, discussion confirms; no individual   */
/* accuracy attribution — §06/§09)                                     */
/* ------------------------------------------------------------------ */

export interface GroupSession {
  sessionId: string;
  groupId: string;
  community: string;
  facilitatorId: string;
  audience: Exclude<Audience, "PBW">;
  moduleId: string;
  contentVersion: string;
  languageId: string;
  deviceId: string;
  plannedDate: string;
  occurredDate: string | null;
  syncedAt: string | null;
  status: GroupSessionStatus;
  registered: number;
  present: number;
  absent: number;
  notRecorded: number;
  gameTurns: number;
  attributedTurns: number;
  gameReveals: number;
  scoredRound: { correct: number; total: number } | null;
  checklistTotal: number;
  checklistCompleted: number;
  checklistStatus: ChecklistStatus;
  discussionConfirms: number;
  lateArrival: boolean;
  note?: string;
}

/** "2026-12-01" → "1 Dec 2026". */
function fmtSessionDate(iso: string): string {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${Number(d)} ${months[Number(m) - 1]} ${y}`;
}

/** Group sessions are DERIVED from the facilitator feature's session records
 * (facilitators.ts owns session facts — no parallel session universe here).
 * MIL/HUSBAND delivery sessions only: PBW cohorts are self-guided, so their
 * rotation check-ins stay facilitator records and analytics attendance for
 * self-guided cohorts renders "—" (§10). Registered counts come from the
 * facilitator attendance rosters (registry cohort sizes for planned sessions). */
function deriveGroupSessions(): GroupSession[] {
  const rows: GroupSession[] = [];
  for (const fac of FACILITATORS) {
    for (const s of fac.sessions) {
      if (s.audience === "PBW") continue;
      const group = groupById(s.group_id);
      const community = group ? communityName(group.community_id) : "";
      const planned = s.status !== "done";
      const registered = s.attendance_expected ?? group?.roster_size ?? 0;
      const present = planned ? 0 : (s.attendance_present ?? 0);
      const absent = planned ? 0 : Math.max(0, registered - present);
      const notRecorded = planned ? registered : 0;
      const turns = s.game_turns ?? 0;
      const checklistTotal = s.checklist.length;
      const checklistDone = planned ? 0 : s.checklist.filter((c) => c.done).length;
      rows.push({
        sessionId: s.session_id,
        groupId: s.group_id,
        community,
        facilitatorId: fac.facilitator_id,
        audience: s.audience,
        moduleId: s.module_id,
        contentVersion: s.content_version,
        languageId: s.language_id,
        deviceId: fac.device?.device_id ?? "",
        plannedDate: fmtSessionDate(s.scheduled_date),
        occurredDate: planned ? null : fmtSessionDate(s.recorded_at ?? s.scheduled_date),
        syncedAt: s.received_at ? fmtSessionDate(s.received_at) : null,
        status: planned ? "planned" : "delivered",
        registered,
        present,
        absent,
        notRecorded,
        gameTurns: turns,
        attributedTurns: Math.round(turns * 0.22),
        gameReveals: s.game_reveals ?? 0,
        scoredRound: !planned && turns > 0 ? { correct: Math.round(turns * 0.78), total: turns } : null,
        checklistTotal,
        checklistCompleted: checklistDone,
        checklistStatus: planned ? "pending" : checklistDone === checklistTotal ? "complete" : "partial",
        discussionConfirms: planned ? 0 : Math.max(1, Math.round(present * 0.3)),
        lateArrival: s.session_id.charCodeAt(5) % 3 === 0,
        ...(s.note ? { note: s.note } : {}),
      });
    }
  }
  return rows.sort(
    (a, b) => a.plannedDate.localeCompare(b.plannedDate) || a.sessionId.localeCompare(b.sessionId),
  );
}

export const GROUP_SESSIONS: GroupSession[] = deriveGroupSessions();

export interface GroupSessionFilter {
  community: string | null;
  audience: string | null;
  moduleId: string | null;
  status: string | null;
}

export function filterGroupSessions(f: GroupSessionFilter): GroupSession[] {
  return GROUP_SESSIONS.filter(
    (s) =>
      (!f.community || s.community === f.community) &&
      (!f.audience || s.audience === f.audience) &&
      (!f.moduleId || s.moduleId === f.moduleId) &&
      (!f.status || s.status === f.status),
  );
}

export interface GroupSummary {
  planned: number;
  delivered: number;
  syncPending: number;
  upcoming: number;
  registered: number;
  present: number;
  absent: number;
  notRecorded: number;
  gameTurns: number;
  attributedTurns: number;
  gameReveals: number;
  scoredCorrect: number;
  scoredTotal: number;
  checklistCompleteSessions: number;
  checklistPartialSessions: number;
  checklistItemsCompleted: number;
  checklistItemsTotal: number;
  discussionConfirms: number;
}

export function groupSessionSummary(rows: GroupSession[]): GroupSummary {
  const delivered = rows.filter((s) => s.status === "delivered");
  return {
    planned: rows.length,
    delivered: delivered.length,
    syncPending: rows.filter((s) => s.status === "sync-pending").length,
    upcoming: rows.filter((s) => s.status === "planned").length,
    registered: sum(rows.map((s) => s.registered)),
    present: sum(delivered.map((s) => s.present)),
    absent: sum(delivered.map((s) => s.absent)),
    notRecorded: sum(rows.map((s) => s.notRecorded)),
    gameTurns: sum(delivered.map((s) => s.gameTurns)),
    attributedTurns: sum(delivered.map((s) => s.attributedTurns)),
    gameReveals: sum(delivered.map((s) => s.gameReveals)),
    scoredCorrect: sum(delivered.map((s) => s.scoredRound?.correct ?? 0)),
    scoredTotal: sum(delivered.map((s) => s.scoredRound?.total ?? 0)),
    checklistCompleteSessions: delivered.filter((s) => s.checklistStatus === "complete").length,
    checklistPartialSessions: delivered.filter((s) => s.checklistStatus === "partial").length,
    checklistItemsCompleted: sum(delivered.map((s) => s.checklistCompleted)),
    checklistItemsTotal: sum(delivered.map((s) => s.checklistTotal)),
    discussionConfirms: sum(delivered.map((s) => s.discussionConfirms)),
  };
}

/* ------------------------------------------------------------------ */
/* Participant-level activity (pseudonymous codes only — §04, §12)      */
/* ------------------------------------------------------------------ */

export type EventKind =
  | "login"
  | "video_end"
  | "video_replay"
  | "readaloud_replay"
  | "answer"
  | "skip"
  | "timeout_exit"
  | "module_end";

export type EventResult = "correct" | "incorrect" | "skipped" | "completed" | "played" | "timed-out";

export interface SessionEvent {
  time: string;
  kind: EventKind;
  item: string | null;
  playOrAttempt: number | null;
  activeSeconds: number | null;
  result: EventResult | null;
}

export interface ParticipantSession {
  sessionId: string;
  moduleId: string;
  contentVersion: string;
  languageId: HouseholdLanguage;
  occurred: string;
  synced: string;
  lateArrival: boolean;
  deviceId: string;
  activeMinutes: number;
  wallMinutes: number;
  completed: boolean;
  events: SessionEvent[];
}

export interface ParticipantActivity {
  code: string;
  community: string;
  groupId: string;
  audience: "PBW";
  deliveryMode: "self-guided";
  languageId: HouseholdLanguage;
  sessions: ParticipantSession[];
}

interface SessionSpec {
  sessionId: string;
  moduleId: string;
  occurred: string;
  synced: string;
  deviceId: string;
  start: string;
  activeMinutes: number;
  wallMinutes: number;
  late?: boolean;
  pattern: "steady" | "retry" | "partial" | "videoOnly";
  skipQuestion?: string;
  readAloudScreen?: string;
}

function addMinutes(time: string, offsetMin: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + offsetMin;
  const hh = Math.floor(total / 60) % 24;
  const mm = total % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function buildSession(s: SessionSpec, languageId: HouseholdLanguage): ParticipantSession {
  const events: SessionEvent[] = [];
  const push = (
    min: number,
    kind: EventKind,
    item: string | null,
    playOrAttempt: number | null,
    activeSeconds: number | null,
    result: EventResult | null,
  ): void => {
    events.push({ time: addMinutes(s.start, min), kind, item, playOrAttempt, activeSeconds, result });
  };
  const vid = `${s.moduleId}-VID-01`;
  push(0, "login", null, null, null, null);
  if (s.pattern === "steady") {
    push(1, "video_end", vid, 1, 48, "played");
    push(2, "answer", `${s.moduleId}-Q01`, 1, 10, "correct");
    push(3, "answer", `${s.moduleId}-Q02`, 1, 14, "incorrect");
    push(4, "answer", `${s.moduleId}-Q02`, 2, 8, "correct");
    if (s.skipQuestion) push(5, "skip", s.skipQuestion, null, 4, "skipped");
    if (s.readAloudScreen)
      push(5, "readaloud_replay", `${s.moduleId}-READALOUD · ${s.readAloudScreen}`, null, 9, "played");
    push(7, "module_end", s.moduleId, null, s.activeMinutes * 60, "completed");
  } else if (s.pattern === "retry") {
    push(1, "video_end", vid, 1, 52, "played");
    push(3, "answer", `${s.moduleId}-Q01`, 1, 12, "incorrect");
    push(4, "answer", `${s.moduleId}-Q01`, 2, 9, "incorrect");
    push(5, "answer", `${s.moduleId}-Q01`, 3, 7, "correct");
    push(6, "answer", `${s.moduleId}-Q02`, 1, 11, "correct");
    if (s.readAloudScreen)
      push(7, "readaloud_replay", `${s.moduleId}-READALOUD · ${s.readAloudScreen}`, null, 9, "played");
    push(9, "module_end", s.moduleId, null, s.activeMinutes * 60, "completed");
  } else if (s.pattern === "partial") {
    push(1, "video_end", vid, 1, 44, "played");
    push(3, "answer", `${s.moduleId}-Q01`, 1, 13, "incorrect");
    push(4, "timeout_exit", `${s.moduleId}-Q02`, null, 38, "timed-out");
  } else {
    push(1, "video_end", vid, 1, 47, "played");
    push(2, "video_replay", vid, 2, 33, "played");
  }
  return {
    sessionId: s.sessionId,
    moduleId: s.moduleId,
    contentVersion: "v1.0.0",
    languageId,
    occurred: s.occurred,
    synced: s.synced,
    lateArrival: s.late ?? false,
    deviceId: s.deviceId,
    activeMinutes: s.activeMinutes,
    wallMinutes: s.wallMinutes,
    completed: s.pattern === "steady" || s.pattern === "retry",
    events,
  };
}

/** Featured participant — GRP-SMBC-PBW-03-P01 (Maralal Central, registry cohort
 * GRP-SMBC-PBW-03). The timeline mirrors participants.ts FEATURED_MODULES
 * exactly: PBW01 completed 25 Dec (first score 2/3, one retry), PBW02
 * completed 26 Dec (first score 1/2, two retries), PBW03 active 27 Dec
 * (partial). Device TAB-SMB-H-004, assigned 14 Dec per the participants audit
 * trail. The cohort's unlocked module is PBW05 — this participant is self-paced
 * and behind the cohort target (counted as the PBW03 straggler in
 * COMPLETION_STRAGGLERS). */
const FEATURED_P01: ParticipantActivity = {
  code: "GRP-SMBC-PBW-03-P01",
  community: "Maralal Central",
  groupId: "GRP-SMBC-PBW-03",
  audience: "PBW",
  deliveryMode: "self-guided",
  languageId: "samburu",
  sessions: [
    {
      sessionId: "SELF-0032",
      moduleId: "PBW01",
      contentVersion: "v1.0.0",
      languageId: "samburu",
      occurred: "25 Dec 2026",
      synced: "25 Dec 2026",
      lateArrival: false,
      deviceId: "TAB-SMB-H-004",
      activeMinutes: 18,
      wallMinutes: 40,
      completed: true,
      events: [
        { time: "14:14", kind: "login", item: null, playOrAttempt: null, activeSeconds: null, result: null },
        { time: "14:16", kind: "video_end", item: "PBW01-VID-01", playOrAttempt: 1, activeSeconds: 54, result: "played" },
        { time: "14:19", kind: "answer", item: "PBW01-Q01", playOrAttempt: 1, activeSeconds: 11, result: "correct" },
        { time: "14:22", kind: "answer", item: "PBW01-Q02", playOrAttempt: 1, activeSeconds: 15, result: "incorrect" },
        { time: "14:24", kind: "answer", item: "PBW01-Q02", playOrAttempt: 2, activeSeconds: 9, result: "correct" },
        { time: "14:27", kind: "answer", item: "PBW01-Q03", playOrAttempt: 1, activeSeconds: 12, result: "correct" },
        { time: "14:30", kind: "readaloud_replay", item: "PBW01-READALOUD · S02", playOrAttempt: null, activeSeconds: 9, result: "played" },
        { time: "14:32", kind: "module_end", item: "PBW01", playOrAttempt: null, activeSeconds: 1080, result: "completed" },
      ],
    },
    {
      sessionId: "SELF-0044",
      moduleId: "PBW02",
      contentVersion: "v1.0.0",
      languageId: "samburu",
      occurred: "26 Dec 2026",
      synced: "26 Dec 2026",
      lateArrival: false,
      deviceId: "TAB-SMB-H-004",
      activeMinutes: 16,
      wallMinutes: 34,
      completed: true,
      events: [
        { time: "09:05", kind: "login", item: null, playOrAttempt: null, activeSeconds: null, result: null },
        { time: "09:06", kind: "video_end", item: "PBW02-VID-01", playOrAttempt: 1, activeSeconds: 52, result: "played" },
        { time: "09:08", kind: "answer", item: "PBW02-Q01", playOrAttempt: 1, activeSeconds: 12, result: "incorrect" },
        { time: "09:09", kind: "answer", item: "PBW02-Q01", playOrAttempt: 2, activeSeconds: 9, result: "incorrect" },
        { time: "09:10", kind: "answer", item: "PBW02-Q01", playOrAttempt: 3, activeSeconds: 7, result: "correct" },
        { time: "09:11", kind: "answer", item: "PBW02-Q02", playOrAttempt: 1, activeSeconds: 11, result: "correct" },
        { time: "09:12", kind: "readaloud_replay", item: "PBW02-READALOUD · S03", playOrAttempt: null, activeSeconds: 9, result: "played" },
        { time: "09:14", kind: "module_end", item: "PBW02", playOrAttempt: null, activeSeconds: 960, result: "completed" },
      ],
    },
    {
      sessionId: "SELF-0045",
      moduleId: "PBW03",
      contentVersion: "v1.0.0",
      languageId: "samburu",
      occurred: "27 Dec 2026",
      synced: "27 Dec 2026",
      lateArrival: false,
      deviceId: "TAB-SMB-H-004",
      activeMinutes: 6,
      wallMinutes: 15,
      completed: false,
      events: [
        { time: "17:36", kind: "login", item: null, playOrAttempt: null, activeSeconds: null, result: null },
        { time: "17:37", kind: "video_end", item: "PBW03-VID-01", playOrAttempt: 1, activeSeconds: 44, result: "played" },
        { time: "17:39", kind: "answer", item: "PBW03-Q01", playOrAttempt: 1, activeSeconds: 13, result: "incorrect" },
        { time: "17:40", kind: "timeout_exit", item: "PBW03-Q02", playOrAttempt: null, activeSeconds: 38, result: "timed-out" },
      ],
    },
  ],
};

interface ParticipantSpec {
  code: string;
  community: string;
  groupId: string;
  languageId: HouseholdLanguage;
  sessions: SessionSpec[];
}

/** Drill-down participants — canonical registry cohorts, target modules and
 * household tablets (H-001…004 Maralal, H-005…007 Suguta, H-008…010 Angata;
 * Archer's Post shares facilitator tablet TAB-SMB-C-008 while household
 * tablets are pending delivery). */
const PARTICIPANT_SPECS: ParticipantSpec[] = [
  /* GRP-SMBC-PBW-03 · Maralal Central · target module PBW05 */
  {
    code: "GRP-SMBC-PBW-03-P02", community: "Maralal Central", groupId: "GRP-SMBC-PBW-03", languageId: "samburu",
    sessions: [
      { sessionId: "SELF-0041", moduleId: "PBW05", occurred: "5 Dec 2026", synced: "6 Dec 2026", deviceId: "TAB-SMB-H-001", start: "10:02", activeMinutes: 15, wallMinutes: 31, pattern: "steady" },
      { sessionId: "SELF-0121", moduleId: "PBW05", occurred: "18 Dec 2026", synced: "18 Dec 2026", deviceId: "TAB-SMB-H-001", start: "09:33", activeMinutes: 14, wallMinutes: 28, pattern: "steady", skipQuestion: "PBW05-Q05" },
    ],
  },
  {
    code: "GRP-SMBC-PBW-03-P03", community: "Maralal Central", groupId: "GRP-SMBC-PBW-03", languageId: "samburu",
    sessions: [
      { sessionId: "SELF-0052", moduleId: "PBW05", occurred: "8 Dec 2026", synced: "9 Dec 2026", deviceId: "TAB-SMB-H-004", start: "11:20", activeMinutes: 21, wallMinutes: 44, pattern: "retry", readAloudScreen: "S03" },
      { sessionId: "SELF-0147", moduleId: "PBW05", occurred: "22 Dec 2026", synced: "23 Dec 2026", deviceId: "TAB-SMB-H-004", start: "15:41", activeMinutes: 13, wallMinutes: 27, pattern: "steady" },
    ],
  },
  {
    code: "GRP-SMBC-PBW-03-P04", community: "Maralal Central", groupId: "GRP-SMBC-PBW-03", languageId: "samburu",
    sessions: [
      { sessionId: "SELF-0183", moduleId: "PBW05", occurred: "21 Dec 2026", synced: "22 Dec 2026", deviceId: "TAB-SMB-H-002", start: "16:08", activeMinutes: 5, wallMinutes: 12, pattern: "partial" },
    ],
  },
  /* GRP-SGTM-PBW-01 · Suguta Marmar · target module PBW04 */
  {
    code: "GRP-SGTM-PBW-01-P01", community: "Suguta Marmar", groupId: "GRP-SGTM-PBW-01", languageId: "samburu",
    sessions: [
      { sessionId: "SELF-0067", moduleId: "PBW04", occurred: "7 Dec 2026", synced: "8 Dec 2026", deviceId: "TAB-SMB-H-005", start: "09:47", activeMinutes: 16, wallMinutes: 33, pattern: "steady", readAloudScreen: "S02" },
    ],
  },
  {
    code: "GRP-SGTM-PBW-01-P02", community: "Suguta Marmar", groupId: "GRP-SGTM-PBW-01", languageId: "samburu",
    sessions: [
      { sessionId: "SELF-0102", moduleId: "PBW04", occurred: "12 Dec 2026", synced: "13 Dec 2026", deviceId: "TAB-SMB-H-005", start: "14:25", activeMinutes: 4, wallMinutes: 11, pattern: "videoOnly" },
    ],
  },
  {
    code: "GRP-SGTM-PBW-01-P03", community: "Suguta Marmar", groupId: "GRP-SGTM-PBW-01", languageId: "sw",
    sessions: [
      { sessionId: "SELF-0134", moduleId: "PBW04", occurred: "20 Dec 2026", synced: "21 Dec 2026", deviceId: "TAB-SMB-H-006", start: "10:12", activeMinutes: 17, wallMinutes: 35, pattern: "steady" },
    ],
  },
  {
    code: "GRP-SGTM-PBW-01-P04", community: "Suguta Marmar", groupId: "GRP-SGTM-PBW-01", languageId: "sw",
    sessions: [
      { sessionId: "SELF-0110", moduleId: "PBW04", occurred: "11 Dec 2026", synced: "12 Dec 2026", deviceId: "TAB-SMB-H-007", start: "15:30", activeMinutes: 12, wallMinutes: 26, pattern: "steady" },
    ],
  },
  {
    code: "GRP-SGTM-PBW-01-P05", community: "Suguta Marmar", groupId: "GRP-SGTM-PBW-01", languageId: "sw",
    sessions: [
      { sessionId: "SELF-0229", moduleId: "PBW04", occurred: "23 Dec 2026", synced: "24 Dec 2026", deviceId: "TAB-SMB-H-007", start: "10:58", activeMinutes: 15, wallMinutes: 32, pattern: "steady", skipQuestion: "PBW04-Q06" },
    ],
  },
  /* GRP-ANGN-PBW-02 · Angata Nanyukie · target module PBW03 */
  {
    code: "GRP-ANGN-PBW-02-P01", community: "Angata Nanyukie", groupId: "GRP-ANGN-PBW-02", languageId: "samburu",
    sessions: [
      { sessionId: "SELF-0088", moduleId: "PBW03", occurred: "9 Dec 2026", synced: "10 Dec 2026", deviceId: "TAB-SMB-H-008", start: "09:05", activeMinutes: 18, wallMinutes: 39, pattern: "steady", skipQuestion: "PBW03-Q05" },
    ],
  },
  {
    code: "GRP-ANGN-PBW-02-P02", community: "Angata Nanyukie", groupId: "GRP-ANGN-PBW-02", languageId: "samburu",
    sessions: [
      { sessionId: "SELF-0170", moduleId: "PBW03", occurred: "22 Dec 2026", synced: "25 Dec 2026", deviceId: "TAB-SMB-H-008", start: "13:53", activeMinutes: 19, wallMinutes: 41, pattern: "retry", late: true, readAloudScreen: "S06" },
    ],
  },
  {
    code: "GRP-ANGN-PBW-02-P03", community: "Angata Nanyukie", groupId: "GRP-ANGN-PBW-02", languageId: "samburu",
    sessions: [
      { sessionId: "SELF-0204", moduleId: "PBW03", occurred: "24 Dec 2026", synced: "26 Dec 2026", deviceId: "TAB-SMB-H-010", start: "11:44", activeMinutes: 6, wallMinutes: 15, pattern: "partial", late: true },
    ],
  },
  /* GRP-ARCP-PBW-01 · Archer's Post · target module PBW02 · household tablets
   * pending delivery — cohort temporarily shares facilitator tablet C-008. */
  {
    code: "GRP-ARCP-PBW-01-P01", community: "Archer's Post", groupId: "GRP-ARCP-PBW-01", languageId: "samburu",
    sessions: [
      { sessionId: "SELF-0161", moduleId: "PBW02", occurred: "15 Dec 2026", synced: "16 Dec 2026", deviceId: "TAB-SMB-C-008", start: "09:22", activeMinutes: 14, wallMinutes: 30, pattern: "steady", readAloudScreen: "S04" },
    ],
  },
  {
    code: "GRP-ARCP-PBW-01-P02", community: "Archer's Post", groupId: "GRP-ARCP-PBW-01", languageId: "sw",
    sessions: [
      { sessionId: "SELF-0212", moduleId: "PBW02", occurred: "26 Dec 2026", synced: "27 Dec 2026", deviceId: "TAB-SMB-C-008", start: "14:36", activeMinutes: 3, wallMinutes: 9, pattern: "videoOnly" },
    ],
  },
];

export const PARTICIPANTS: ParticipantActivity[] = [
  FEATURED_P01,
  ...PARTICIPANT_SPECS.map((p) => ({
    code: p.code,
    community: p.community,
    groupId: p.groupId,
    audience: "PBW" as const,
    deliveryMode: "self-guided" as const,
    languageId: p.languageId,
    sessions: p.sessions.map((s) => buildSession(s, p.languageId)),
  })),
].sort((a, b) => a.code.localeCompare(b.code));

export function findParticipant(code: string): ParticipantActivity | undefined {
  return PARTICIPANTS.find((p) => p.code === code);
}

export interface ParticipantTotals {
  code: string;
  community: string;
  groupId: string;
  languageId: HouseholdLanguage;
  sessions: number;
  loginDates: string[];
  activeMinutes: number;
  wallMinutes: number;
  attempts: number;
  replays: number;
  skips: number;
  timeouts: number;
  completedModules: number;
  lastActive: string;
}

export function participantTotals(p: ParticipantActivity): ParticipantTotals {
  const events = p.sessions.flatMap((s) => s.events);
  return {
    code: p.code,
    community: p.community,
    groupId: p.groupId,
    languageId: p.languageId,
    sessions: p.sessions.length,
    loginDates: [...new Set(p.sessions.map((s) => s.occurred))],
    activeMinutes: sum(p.sessions.map((s) => s.activeMinutes)),
    wallMinutes: sum(p.sessions.map((s) => s.wallMinutes)),
    attempts: events.filter((e) => e.kind === "answer").length,
    replays: events.filter((e) => e.kind === "video_replay" || e.kind === "readaloud_replay").length,
    skips: events.filter((e) => e.kind === "skip").length,
    timeouts: events.filter((e) => e.kind === "timeout_exit").length,
    completedModules: p.sessions.filter((s) => s.completed).length,
    lastActive: p.sessions.length > 0 ? p.sessions[p.sessions.length - 1].occurred : "—",
  };
}

/* ------------------------------------------------------------------ */
/* Formatting helpers                                                  */
/* ------------------------------------------------------------------ */

/** Thousands separator (deterministic — no locale-dependent formatting). */
export function fmt(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** Percentage with explicit denominator; "—" when the denominator is empty. */
export function pct(n: number, d: number): string {
  return d > 0 ? `${Math.round((n / d) * 100)}%` : "—";
}

/** Numerator / denominator pair; "—" when the denominator is empty. */
export function num(n: number, d: number): string {
  return d > 0 ? `${fmt(n)} / ${fmt(d)}` : "—";
}

export function fmtHours(minutes: number): string {
  const hours = minutes / 60;
  return `${hours >= 10 ? Math.round(hours) : Math.round(hours * 10) / 10} h`;
}

export function fmtActiveSeconds(sec: number | null): string {
  if (sec === null) return "—";
  if (sec < 90) return `${sec} s`;
  return `${Math.round(sec / 60)} min`;
}
