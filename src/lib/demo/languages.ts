/**
 * Languages & support — typed demo fixtures (ticket WFP-41, admin brief §05).
 *
 * Deterministic synthetic data only; no real personal data. Screen/message
 * keys mirror the tablet engine block model (welcome, house_rules, story,
 * game, promise_close blocks of MIL01–06 — see
 * wfp-snd-mulitplatform contracts/content-manifest.schema.json), so the
 * coverage matrix maps exactly onto what tablets render. Language list per
 * the Dec 29 meeting decision: English, Swahili, Samburu, Turkana, Maasai.
 */

/* ---------- Translation workflow (admin brief §05) ---------- */

export type WorkflowStage =
  | "draft"
  | "translate"
  | "linguistic_review"
  | "cultural_approval"
  | "published";

export interface WorkflowStep {
  id: WorkflowStage;
  label: string;
  description: string;
}

/** Draft → Translate → Linguistic review → Cultural/content approval → Publish. */
export const WORKFLOW_STAGES: readonly WorkflowStep[] = [
  {
    id: "draft",
    label: "Draft",
    description: "English master copy and screen-key list drafted.",
  },
  {
    id: "translate",
    label: "Translate",
    description: "Local-language text and narration scripts produced.",
  },
  {
    id: "linguistic_review",
    label: "Linguistic review",
    description: "Reviewer checks clarity, cultural fit and completeness.",
  },
  {
    id: "cultural_approval",
    label: "Cultural/content approval",
    description: "OLM content owner approves cultural and programme fit.",
  },
  {
    id: "published",
    label: "Publish",
    description: "Approved language package released to tablets.",
  },
];

export const stageIndex = (stage: WorkflowStage): number =>
  WORKFLOW_STAGES.findIndex((s) => s.id === stage);

/* ---------- Status & asset types ---------- */

export type TextStatus = "missing" | "draft" | "translated" | "review" | "approved";
export type AudioStatus =
  | "missing"
  | "uploaded"
  | "review"
  | "approved"
  | "not_required";

export interface AudioAsset {
  /** Pre-recorded, approved narration file (never online/on-device TTS). */
  file: string;
  durationSec: number;
  version: string;
  /** Read-aloud replays logged from synced playback events; null → no synced events yet. */
  replaysLogged: number | null;
}

/** Per-language workflow state of one screen/message key. */
export interface KeyCoverage {
  /** null → the key carries no translatable text (audio-only asset, e.g. the jingle). */
  text: TextStatus | null;
  audio: AudioStatus;
  asset: AudioAsset | null;
}

/** Release gate for a single key (or a whole language package). */
export type ReleaseGateState = "cleared" | "review" | "blocked" | "not_started";

/* ---------- Languages (Dec 29 meeting decision) ---------- */

export interface LanguageRecord {
  /** Stable identifier — never reused, independent of display labels. */
  language_id: string;
  /** Tablet engine language key (content-manifest `language`). */
  code: string;
  /** ISO 639-3 locale used for labels and exports. */
  locale: string;
  nameNative: string;
  nameEnglish: string;
  isActive: boolean;
  /** English is the master text and review-reference source. */
  isMaster: boolean;
  stage: WorkflowStage;
  /** Explicitly approved fallback language (admin brief §05), null for the master. */
  fallbackCode: string | null;
  /** false → coverage intentionally not tracked yet; the UI shows "—", never zero. */
  configured: boolean;
  /** Group IDs that list this language as their preferred language. */
  preferredByGroups: string[];
  videoNarration: { approved: number; total: number } | null;
  note: string;
}

export const LANGUAGES: readonly LanguageRecord[] = [
  {
    language_id: "LANG-EN",
    code: "en",
    locale: "en",
    nameNative: "English",
    nameEnglish: "English",
    isActive: true,
    isMaster: true,
    stage: "published",
    fallbackCode: null,
    configured: true,
    preferredByGroups: [],
    videoNarration: { approved: 10, total: 10 },
    note: "Master text and review-reference narration; explicitly approved fallback for all local languages.",
  },
  {
    language_id: "LANG-SW",
    code: "sw",
    locale: "sw",
    nameNative: "Kiswahili",
    nameEnglish: "Swahili",
    isActive: true,
    isMaster: false,
    stage: "published",
    fallbackCode: "en",
    configured: true,
    preferredByGroups: ["GRP-SMBC-PBW-03"],
    videoNarration: { approved: 10, total: 10 },
    note: "Published fallback; preferred for the PBW household rotation group.",
  },
  {
    language_id: "LANG-SAM",
    code: "samburu",
    locale: "saq",
    nameNative: "Sampur",
    nameEnglish: "Samburu",
    isActive: true,
    isMaster: false,
    stage: "cultural_approval",
    fallbackCode: "en",
    configured: true,
    preferredByGroups: ["GRP-SMBC-MIL-01", "GRP-SMBC-HUSB-01"],
    videoNarration: { approved: 8, total: 10 },
    note: "Primary delivery language for Samburu County cohorts; MIL05–06 audio sign-off pending.",
  },
  {
    language_id: "LANG-TUR",
    code: "turkana",
    locale: "tuv",
    nameNative: "Ng'aturkana",
    nameEnglish: "Turkana",
    isActive: true,
    isMaster: false,
    stage: "translate",
    fallbackCode: "en",
    configured: true,
    preferredByGroups: [],
    videoNarration: { approved: 2, total: 10 },
    note: "Dec 29 meeting addition; translation in progress, MIL01–03 first.",
  },
  {
    language_id: "LANG-MAS",
    code: "maasai",
    locale: "mas",
    nameNative: "Maa",
    nameEnglish: "Maasai",
    isActive: false,
    isMaster: false,
    stage: "draft",
    fallbackCode: "en",
    configured: false,
    preferredByGroups: [],
    videoNarration: null,
    note: "Dec 29 meeting addition; not configured — awaiting screen-key list and translators.",
  },
];

export const LANGUAGE_CODES: readonly string[] = LANGUAGES.map((l) => l.code);

export const languageByCode = (code: string): LanguageRecord =>
  LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];

/* ---------- Modules (MIL pathway, tablet manifest titles) ---------- */

export interface ModuleMeta {
  id: string;
  title: string;
  /** Block-id prefix inside the tablet content manifest, e.g. "m1" → "m1-b1". */
  blockPrefix: string;
}

export const SHARED_MODULE_ID = "SHARED";

export const MIL_MODULES: readonly ModuleMeta[] = [
  { id: "MIL01", title: "Our Vision for a Happy, Healthy Family", blockPrefix: "m1" },
  { id: "MIL02", title: "Nutrition support for a healthy mother and a growing baby", blockPrefix: "m2" },
  { id: "MIL03", title: "Sharing the work, supporting the mother", blockPrefix: "m3" },
  { id: "MIL04", title: "Care that protects mother and baby", blockPrefix: "m4" },
  { id: "MIL05", title: "Caring for young children", blockPrefix: "m5" },
  { id: "MIL06", title: "Recognising illness and seeking care for young children", blockPrefix: "m6" },
];

export const MODULE_SCOPE_IDS: readonly string[] = [
  "all",
  SHARED_MODULE_ID,
  ...MIL_MODULES.map((m) => m.id),
];

export const moduleTitle = (moduleId: string): string =>
  MIL_MODULES.find((m) => m.id === moduleId)?.title ?? "Shared UI & help";

/* ---------- Stable screen / message keys ---------- */

interface KeyTemplate {
  key: string;
  label: string;
  block: string;
  screenType: string;
  textRequired: boolean;
  /** Mandatory read-aloud coverage flag (admin brief §05). */
  audioRequired: boolean;
  /** References a package-common audio asset shared by every module (manifest common_assets). */
  commonAsset: boolean;
  stem: string;
  durationSec: number;
  replaysBase: number;
}

/** Per-module keys — one row per module in the coverage matrix. */
const MODULE_KEYS: readonly KeyTemplate[] = [
  { key: "module.welcome.text", label: "Welcome remarks", block: "b1", screenType: "welcome", textRequired: true, audioRequired: true, commonAsset: true, stem: "WELCOME", durationSec: 38, replaysBase: 18 },
  { key: "module.rules.text", label: "House rules", block: "b2", screenType: "house_rules", textRequired: true, audioRequired: true, commonAsset: true, stem: "RULES", durationSec: 72, replaysBase: 9 },
  { key: "module.story.instructions", label: "Story instructions", block: "b4", screenType: "story", textRequired: true, audioRequired: true, commonAsset: false, stem: "STORY", durationSec: 52, replaysBase: 31 },
  { key: "module.story.caption", label: "Story caption", block: "b4", screenType: "story", textRequired: true, audioRequired: false, commonAsset: false, stem: "CAPTION", durationSec: 0, replaysBase: 0 },
  { key: "game.question.audio", label: "Game question voice-over", block: "b6", screenType: "game", textRequired: true, audioRequired: true, commonAsset: false, stem: "GAMEQ", durationSec: 21, replaysBase: 44 },
  { key: "game.feedback.text", label: "Answer feedback", block: "b6", screenType: "game", textRequired: true, audioRequired: true, commonAsset: false, stem: "FEEDBACK", durationSec: 14, replaysBase: 12 },
  { key: "promise.action.label", label: "Promise/action endboard", block: "b7", screenType: "promise_close", textRequired: true, audioRequired: true, commonAsset: false, stem: "ACTION", durationSec: 47, replaysBase: 9 },
  { key: "module.jingle.audio", label: "Closing jingle", block: "b7", screenType: "promise_close", textRequired: false, audioRequired: true, commonAsset: false, stem: "JINGLE", durationSec: 65, replaysBase: 4 },
];

/** App-shell keys shared across modules (interface labels, buttons, help text). */
const SHARED_KEYS: readonly KeyTemplate[] = [
  { key: "login.title", label: "Sign-in screen title", block: "app:login", screenType: "app_ui", textRequired: true, audioRequired: false, commonAsset: false, stem: "LOGIN", durationSec: 0, replaysBase: 0 },
  { key: "help.helpline.label", label: "Help line contact card", block: "app:help", screenType: "app_ui", textRequired: true, audioRequired: true, commonAsset: false, stem: "HELPLINE", durationSec: 26, replaysBase: 7 },
];

export interface ScreenKeyDef {
  /** Unique id: `${moduleId}:${key}` (package-common keys still get one row per module). */
  keyId: string;
  /** Stable message key from the tablet engine. */
  key: string;
  moduleId: string;
  /** Stable screen/block reference, e.g. "m1-b1" or "app:login". */
  screen: string;
  screenType: string;
  label: string;
  textRequired: boolean;
  audioRequired: boolean;
  commonAsset: boolean;
  stem: string;
  durationSec: number;
  replaysBase: number;
}

const moduleIndexOf = (moduleId: string): number =>
  MIL_MODULES.findIndex((m) => m.id === moduleId);

const SCREEN_KEYS: readonly ScreenKeyDef[] = [
  ...SHARED_KEYS.map((t): ScreenKeyDef => ({
    keyId: `${SHARED_MODULE_ID}:${t.key}`,
    key: t.key,
    moduleId: SHARED_MODULE_ID,
    screen: t.block,
    screenType: t.screenType,
    label: t.label,
    textRequired: t.textRequired,
    audioRequired: t.audioRequired,
    commonAsset: t.commonAsset,
    stem: t.stem,
    durationSec: t.durationSec,
    replaysBase: t.replaysBase,
  })),
  ...MIL_MODULES.flatMap((mod): ScreenKeyDef[] =>
    MODULE_KEYS.map((t) => ({
      keyId: `${mod.id}:${t.key}`,
      key: t.key,
      moduleId: mod.id,
      screen: `${mod.blockPrefix}-${t.block}`,
      screenType: t.screenType,
      label: t.label,
      textRequired: t.textRequired,
      audioRequired: t.audioRequired,
      commonAsset: t.commonAsset,
      stem: t.stem,
      durationSec: t.durationSec,
      replaysBase: t.replaysBase,
    })),
  ),
];

export const getScreenKeys = (): readonly ScreenKeyDef[] => SCREEN_KEYS;

/* ---------- Coverage fixtures ---------- */

const ASSET_SUFFIX: Record<string, string> = {
  en: "EN",
  sw: "SW",
  samburu: "SAM",
  turkana: "TUR",
  maasai: "MAS",
};

/** Read-aloud replay scale per language (deterministic; null → no synced events yet). */
const REPLAY_FACTOR: Record<string, number | null> = {
  en: 0.15,
  sw: 0.4,
  samburu: 1,
  turkana: null,
  maasai: null,
};

interface CoverageOverrides {
  text?: TextStatus;
  audio?: AudioStatus;
}

interface LanguageCoverageSpec {
  /** Baseline for every text-bearing key. */
  text: TextStatus;
  /** Baseline for every read-aloud-required key. */
  audio: AudioStatus;
  /**
   * Key-level overrides, addressed either by message key (package-common
   * assets, e.g. "module.welcome.text" — applies to every module row) or by
   * `${moduleId}:${key}` for module-specific keys.
   */
  keys?: Record<string, CoverageOverrides>;
  /** Module-level baseline for all keys inside a module (common keys still win via keys). */
  modules?: Record<string, CoverageOverrides>;
}

const COVERAGE_SPECS: Record<string, LanguageCoverageSpec> = {
  en: { text: "approved", audio: "approved" },
  sw: { text: "approved", audio: "approved" },
  samburu: {
    text: "approved",
    audio: "approved",
    keys: {
      "MIL06:module.story.instructions": { text: "review" },
      "MIL06:game.feedback.text": { text: "review" },
      "MIL05:module.jingle.audio": { audio: "missing" },
      "MIL06:promise.action.label": { audio: "missing" },
      "MIL06:module.jingle.audio": { audio: "review" },
    },
  },
  turkana: {
    text: "missing",
    audio: "missing",
    keys: {
      "SHARED:login.title": { text: "approved" },
      "SHARED:help.helpline.label": { text: "approved", audio: "approved" },
      // Package-common assets: recorded once, cover every module row.
      "module.welcome.text": { text: "approved", audio: "approved" },
      "module.rules.text": { text: "approved", audio: "approved" },
    },
    modules: {
      MIL01: { text: "approved", audio: "approved" },
      MIL02: { text: "approved", audio: "approved" },
      MIL03: { text: "approved", audio: "uploaded" },
      MIL04: { text: "translated" },
      MIL05: { text: "draft" },
    },
  },
  maasai: { text: "missing", audio: "missing" },
};

const assetFile = (def: ScreenKeyDef, code: string): string => {
  const suffix = ASSET_SUFFIX[code];
  if (def.moduleId === SHARED_MODULE_ID) return `APP-${def.stem}-${suffix}-v01.mp3`;
  if (def.commonAsset) return `MIL-COM-${def.stem}-${suffix}-v01.mp3`;
  return `${def.moduleId}-${def.stem}-${suffix}-v01.mp3`;
};

const resolveCoverage = (code: string, def: ScreenKeyDef): KeyCoverage => {
  const spec = COVERAGE_SPECS[code];
  // Package-common assets are resolved once by message key and never overridden per module.
  const keyOverride = def.commonAsset ? spec.keys?.[def.key] : spec.keys?.[def.keyId];
  const moduleOverride = def.commonAsset ? undefined : spec.modules?.[def.moduleId];
  const text: TextStatus | null = def.textRequired
    ? keyOverride?.text ?? moduleOverride?.text ?? spec.text
    : null;
  const audio: AudioStatus = def.audioRequired
    ? keyOverride?.audio ?? moduleOverride?.audio ?? spec.audio
    : "not_required";
  const hasAsset = audio === "approved" || audio === "uploaded" || audio === "review";
  const factor = REPLAY_FACTOR[code];
  const asset: AudioAsset | null = hasAsset
    ? {
        file: assetFile(def, code),
        // Common assets keep one duration; module-specific narration varies slightly.
        durationSec: def.durationSec + (def.commonAsset ? 0 : Math.max(moduleIndexOf(def.moduleId), 0)),
        version: "v01",
        replaysLogged:
          factor === null || def.replaysBase === 0
            ? null
            : Math.max(1, Math.round(def.replaysBase * factor)),
      }
    : null;
  return { text, audio, asset };
};

const COVERAGE: Record<string, Record<string, KeyCoverage>> = Object.fromEntries(
  LANGUAGES.map((lang) => [
    lang.code,
    Object.fromEntries(SCREEN_KEYS.map((def) => [def.keyId, resolveCoverage(lang.code, def)])),
  ]),
);

/* ---------- Derived rows & summaries ---------- */

export interface MatrixRow {
  def: ScreenKeyDef;
  coverage: KeyCoverage;
  gate: ReleaseGateState;
}

/** Per-key release gate: publish requires approved text and approved audio. */
export const keyGate = (def: ScreenKeyDef, coverage: KeyCoverage, configured: boolean): ReleaseGateState => {
  if (!configured) return "not_started";
  const textPending = coverage.text !== null && (coverage.text === "missing" || coverage.text === "draft");
  const audioPending = def.audioRequired && coverage.audio === "missing";
  if (textPending || audioPending) return "blocked";
  const textInReview = coverage.text === "translated" || coverage.text === "review";
  const audioInReview = def.audioRequired && (coverage.audio === "uploaded" || coverage.audio === "review");
  if (textInReview || audioInReview) return "review";
  return "cleared";
};

const inScope = (moduleId: string, scope: string): boolean =>
  scope === "all" || moduleId === scope;

export function getCoverageRows(code: string, moduleScope = "all"): MatrixRow[] {
  const language = languageByCode(code);
  return SCREEN_KEYS.filter((def) => inScope(def.moduleId, moduleScope)).map((def) => {
    const coverage = COVERAGE[code][def.keyId];
    return { def, coverage, gate: keyGate(def, coverage, language.configured) };
  });
}

/** Rows whose required text or audio is not yet approved. */
export function getMissingRows(code: string, moduleScope = "all"): MatrixRow[] {
  return getCoverageRows(code, moduleScope).filter((row) => row.gate !== "cleared");
}

export interface AllLanguagesRow {
  def: ScreenKeyDef;
  cells: Record<string, KeyCoverage>;
}

export function getAllLanguagesRows(moduleScope = "all"): AllLanguagesRow[] {
  return SCREEN_KEYS.filter((def) => inScope(def.moduleId, moduleScope)).map((def) => ({
    def,
    cells: Object.fromEntries(LANGUAGES.map((l) => [l.code, COVERAGE[l.code][def.keyId]])),
  }));
}

export interface LanguageCoverageSummary {
  language: LanguageRecord;
  keysTotal: number;
  /** Keys with translatable text. */
  textTotal: number;
  /** Keys with a translation present (translated, in review or approved). */
  textTranslated: number;
  textApproved: number;
  textMissing: number;
  textDraft: number;
  /** Keys requiring read-aloud audio. */
  audioTotal: number;
  audioApproved: number;
  audioMissing: number;
  audioInReview: number;
  gameDecksApproved: number;
  gameDecksTotal: number;
  jinglesApproved: number;
  jinglesTotal: number;
  /** Required items (text or audio) that are missing / in draft / in approval review. */
  missingRequired: number;
  draftRequired: number;
  inReviewRequired: number;
  gate: ReleaseGateState;
  releaseBlocked: boolean;
}

export const getLanguageSummaries = (): LanguageCoverageSummary[] =>
  LANGUAGES.map((language) => {
    const rows = SCREEN_KEYS.map((def) => ({
      def,
      coverage: COVERAGE[language.code][def.keyId],
    }));
    const textRows = rows.filter((r) => r.def.textRequired);
    const audioRows = rows.filter((r) => r.def.audioRequired);
    const textTranslated = textRows.filter((r) => r.coverage.text !== "missing" && r.coverage.text !== "draft").length;
    const textApproved = textRows.filter((r) => r.coverage.text === "approved").length;
    const textMissing = textRows.filter((r) => r.coverage.text === "missing").length;
    const textDraft = textRows.filter((r) => r.coverage.text === "draft").length;
    const textInReview = textRows.filter(
      (r) => r.coverage.text === "translated" || r.coverage.text === "review",
    ).length;
    const audioApproved = audioRows.filter((r) => r.coverage.audio === "approved").length;
    const audioMissing = audioRows.filter((r) => r.coverage.audio === "missing").length;
    const audioInReview = audioRows.filter(
      (r) => r.coverage.audio === "uploaded" || r.coverage.audio === "review",
    ).length;
    const missingRequired = textMissing + audioMissing;
    const draftRequired = textDraft;
    const inReviewRequired = textInReview + audioInReview;
    const deckApproved = (moduleId: string): boolean => {
      const question = COVERAGE[language.code][`${moduleId}:game.question.audio`];
      const feedback = COVERAGE[language.code][`${moduleId}:game.feedback.text`];
      return question.audio === "approved" && feedback.text === "approved";
    };
    const jingleApproved = (moduleId: string): boolean =>
      COVERAGE[language.code][`${moduleId}:module.jingle.audio`].audio === "approved";
    const gate: ReleaseGateState = !language.configured
      ? "not_started"
      : missingRequired + draftRequired > 0
        ? "blocked"
        : inReviewRequired > 0
          ? "review"
          : "cleared";
    return {
      language,
      keysTotal: SCREEN_KEYS.length,
      textTotal: textRows.length,
      textTranslated,
      textApproved,
      textMissing,
      textDraft,
      audioTotal: audioRows.length,
      audioApproved,
      audioMissing,
      audioInReview,
      gameDecksApproved: MIL_MODULES.filter((m) => deckApproved(m.id)).length,
      gameDecksTotal: MIL_MODULES.length,
      jinglesApproved: MIL_MODULES.filter((m) => jingleApproved(m.id)).length,
      jinglesTotal: MIL_MODULES.length,
      missingRequired,
      draftRequired,
      inReviewRequired,
      gate,
      releaseBlocked: language.configured && gate !== "cleared",
    };
  });

export const getSummary = (code: string): LanguageCoverageSummary =>
  getLanguageSummaries().find((s) => s.language.code === code) ?? getLanguageSummaries()[0];

/* ---------- Asset coverage breakdown (catalogue side card) ---------- */

export interface AssetBreakdownRow {
  label: string;
  done: number;
  total: number;
  hint: string;
}

const jingleHint = (code: string): string => {
  const segments = MIL_MODULES.map((m) => {
    const audio = COVERAGE[code][`${m.id}:module.jingle.audio`].audio;
    if (audio === "approved") return null;
    return audio === "missing" ? `${m.id} missing` : `${m.id} ${audio.replace("_", " ")}`;
  }).filter((s): s is string => s !== null);
  return segments.length === 0 ? "All approved" : segments.join(" · ");
};

const deckHint = (code: string): string => {
  const segments = MIL_MODULES.map((m) => {
    const question = COVERAGE[code][`${m.id}:game.question.audio`];
    const feedback = COVERAGE[code][`${m.id}:game.feedback.text`];
    if (question.audio === "approved" && feedback.text === "approved") return null;
    if (question.audio === "missing") return `${m.id} audio missing`;
    if (feedback.text === "missing" || feedback.text === "draft")
      return `${m.id} text ${feedback.text}`;
    return `${m.id} in review`;
  }).filter((s): s is string => s !== null);
  return segments.length === 0 ? "All approved" : segments.join(" · ");
};

export interface LanguageAssetBreakdown {
  language: LanguageRecord;
  rows: AssetBreakdownRow[];
}

export function getLanguageAssetBreakdown(code: string): LanguageAssetBreakdown {
  const language = languageByCode(code);
  const summary = getSummary(code);
  if (!language.configured) {
    return {
      language,
      rows: [
        { label: "UI and module text", done: 0, total: summary.textTotal, hint: "Not configured" },
        { label: "Read-aloud clips", done: 0, total: summary.audioTotal, hint: "Not configured" },
        { label: "Video narration", done: 0, total: 0, hint: "Not configured" },
        { label: "Game decks", done: 0, total: summary.gameDecksTotal, hint: "Not configured" },
        { label: "Jingles", done: 0, total: summary.jinglesTotal, hint: "Not configured" },
      ],
    };
  }
  const textRemaining: string[] = [];
  if (summary.textTotal - summary.textTranslated > 0)
    textRemaining.push(`${summary.textTotal - summary.textTranslated} not translated`);
  if (summary.textTranslated - summary.textApproved > 0)
    textRemaining.push(`${summary.textTranslated - summary.textApproved} in review`);
  return {
    language,
    rows: [
      {
        label: "UI and module text",
        done: summary.textTranslated,
        total: summary.textTotal,
        hint: textRemaining.length === 0 ? "All approved" : textRemaining.join(" · "),
      },
      {
        label: "Read-aloud clips",
        done: summary.audioApproved,
        total: summary.audioTotal,
        hint:
          summary.audioMissing === 0 && summary.audioInReview === 0
            ? "All approved"
            : `${summary.audioMissing} missing · ${summary.audioInReview} in review`,
      },
      {
        label: "Video narration",
        done: language.videoNarration?.approved ?? 0,
        total: language.videoNarration?.total ?? 0,
        hint:
          (language.videoNarration?.total ?? 0) - (language.videoNarration?.approved ?? 0) === 0
            ? "All approved"
            : `${(language.videoNarration?.total ?? 0) - (language.videoNarration?.approved ?? 0)} narration masters pending`,
      },
      {
        label: "Game decks",
        done: summary.gameDecksApproved,
        total: summary.gameDecksTotal,
        hint: deckHint(code),
      },
      {
        label: "Jingles",
        done: summary.jinglesApproved,
        total: summary.jinglesTotal,
        hint: jingleHint(code),
      },
    ],
  };
}

/* ---------- Formatting helpers ---------- */

/** Data pages show an as-of EAT timestamp; demo snapshot is fixed. */
export const DATA_AS_OF_EAT = "28 Dec 2026, 14:30 EAT";

export const formatDuration = (sec: number): string =>
  `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
