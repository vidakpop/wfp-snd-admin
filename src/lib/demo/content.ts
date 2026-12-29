/**
 * Demo content fixtures — Course content (WFP-43).
 *
 * Deterministic synthetic fixtures for the course library, module editor,
 * media library, game authoring and release pages. Module titles come from
 * the programme curriculum ("06 Curriculum & Content Gates": 6 MIL + 6
 * HUSBAND + 12 PBW, 2212 script series for MIL). Screen copy is short
 * illustrative English for portal review only — production tablet text,
 * translations and media come exclusively from approved OLM manifests
 * (Decision log #14: English master scripts; approved Samburu VO is the
 * source of truth). Samburu fields therefore carry provenance labels such
 * as "[Samburu — approved copy, OLM master script]" rather than invented
 * curriculum text (spec rule 0.1: engineering never authors curriculum).
 *
 * No real personal data: staff are synthetic role codes (ED-01, RV-02,
 * PM-01), groups follow the GRP-SMBC-<AUD>-NN convention, phones never
 * appear. Checksums are truncated display forms of synthetic SHA-256
 * digests.
 *
 * As-of stamp for the catalogue: 28 Dec 2026, 14:30 EAT (demo date).
 */

/* ------------------------------------------------------------------ */
/* Languages                                                            */
/* ------------------------------------------------------------------ */

export type LanguageCode = "EN" | "SAQ" | "SW";

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  EN: "English",
  SAQ: "Samburu",
  SW: "Kiswahili",
};

export const LANGUAGE_CODES: LanguageCode[] = ["EN", "SAQ", "SW"];

/* ------------------------------------------------------------------ */
/* Pathways                                                             */
/* ------------------------------------------------------------------ */

export type Audience = "MIL" | "HUSBAND" | "PBW";
export type DeliveryMode = "facilitator-guided" | "self-guided";

export interface Pathway {
  id: string;
  tab: string;
  name: string;
  audience: Audience;
  deliveryMode: DeliveryMode;
  moduleOrder: string[];
  availabilityRule: string;
  languages: LanguageCode[];
  status: "published" | "draft" | "awaiting approval";
  approvalNote?: string;
}

export const PATHWAYS: Pathway[] = [
  {
    id: "PW-MIL",
    tab: "MIL",
    name: "Mothers-in-law — facilitator sessions",
    audience: "MIL",
    deliveryMode: "facilitator-guided",
    moduleOrder: ["MIL01", "MIL02", "MIL03", "MIL04", "MIL05", "MIL06"],
    availabilityRule:
      "Open module list — facilitators may run any module in a gathering; modules are not locked for facilitators.",
    languages: ["EN", "SAQ"],
    status: "published",
  },
  {
    id: "PW-HUSB",
    tab: "Husbands",
    name: "Husbands — facilitator sessions",
    audience: "HUSBAND",
    deliveryMode: "facilitator-guided",
    moduleOrder: ["HUSB01", "HUSB02", "HUSB03", "HUSB04", "HUSB05", "HUSB06"],
    availabilityRule:
      "Open module list — facilitators may run any module in a gathering; modules are not locked for facilitators.",
    languages: ["EN", "SAQ"],
    status: "draft",
  },
  {
    id: "PW-PBW-HOME",
    tab: "PBW household",
    name: "PBW household — self-guided",
    audience: "PBW",
    deliveryMode: "self-guided",
    moduleOrder: [
      "PBW01",
      "PBW02",
      "PBW03",
      "PBW04",
      "PBW05",
      "PBW06",
      "PBW07",
      "PBW08",
      "PBW09",
      "PBW10",
      "PBW11",
      "PBW12",
    ],
    availabilityRule:
      "Monthly unlock — module N unlocks in month N on the household rotation tablet; PBW12 is conditional.",
    languages: ["EN", "SAQ"],
    status: "draft",
  },
  {
    id: "PW-PBW-GROUP",
    tab: "PBW facilitated",
    name: "PBW facilitated sessions",
    audience: "PBW",
    deliveryMode: "facilitator-guided",
    moduleOrder: [],
    availabilityRule:
      "PBW group session content is maintained as a separate list from PBW home modules.",
    languages: ["EN", "SAQ"],
    status: "awaiting approval",
    approvalNote:
      "The PBW facilitator module list requires programme approval before authoring (initial planning scope: PBW facilitator sessions as approved).",
  },
];

export function getPathway(id: string): Pathway | undefined {
  return PATHWAYS.find((p) => p.id === id);
}

/* ------------------------------------------------------------------ */
/* Screens — real tablet engine block types (WFP-43)                    */
/* ------------------------------------------------------------------ */

export type ScreenType =
  | "welcome"
  | "house_rules"
  | "recap"
  | "story"
  | "discuss"
  | "game"
  | "reflect"
  | "promise_close";

export const SCREEN_TYPE_ORDER: ScreenType[] = [
  "welcome",
  "house_rules",
  "recap",
  "story",
  "discuss",
  "game",
  "reflect",
  "promise_close",
];

export const SCREEN_TYPE_META: Record<ScreenType, { label: string; blurb: string }> = {
  welcome: { label: "Welcome", blurb: "Opening remarks and session greeting." },
  house_rules: { label: "House rules", blurb: "Group rules read aloud at the start." },
  recap: { label: "Recap / icebreaker", blurb: "Warm-up or recap of the previous session." },
  story: { label: "Story / video", blurb: "Approved video or narrated story scene." },
  discuss: { label: "Guided discussion", blurb: "Facilitator questions, tap-to-hear prompts, unscored." },
  game: { label: "Game", blurb: "Pass-and-play activity with repeatable turns." },
  reflect: { label: "Reflect", blurb: "Personal or pair reflection." },
  promise_close: { label: "Promise & close", blurb: "Commitment, closing jingle and completion." },
};

/** Screens that must exist (required) in every module before release. */
export const REQUIRED_SCREEN_TYPES: ScreenType[] = ["welcome", "house_rules", "promise_close"];

export type TranslationState = "approved" | "pending" | "missing";

export type AssetKind = "video" | "audio" | "image" | "jingle" | "captions" | "game";

export const ASSET_KIND_LABELS: Record<AssetKind, string> = {
  video: "Video",
  audio: "Audio",
  image: "Image",
  jingle: "Jingle",
  captions: "Captions",
  game: "Game",
};

export interface ScreenAssetSlot {
  kind: AssetKind;
  label: string;
  /** Asset file id (see CONTENT_ASSETS) — null when not attached. */
  assetId: string | null;
  required: boolean;
}

export interface Screen {
  id: string;
  /** Stable content key — strings and read-aloud audio attach to this key. */
  key: string;
  type: ScreenType;
  title: string;
  required: boolean;
  facilitatorInstructions: string;
  text: Partial<Record<LanguageCode, string>>;
  translationState: Partial<Record<LanguageCode, TranslationState>>;
  assetSlots: ScreenAssetSlot[];
  navigation: string;
  accessibilityLabel: string;
}

/* ------------------------------------------------------------------ */
/* Assets — versioned media library (admin brief §06/§07)               */
/* ------------------------------------------------------------------ */

export type AssetState = "ready" | "in_review" | "placeholder";
export type RightsStatus = "cleared" | "pending" | "restricted";

export interface AssetRecord {
  id: string;
  moduleId: string | null;
  file: string;
  kind: AssetKind;
  language: LanguageCode | null;
  mime: string;
  version: string;
  size: string;
  duration: string;
  checksum: string;
  rights: RightsStatus;
  rightsNote?: string;
  state: AssetState;
  note?: string;
}

/** Illustrative upload budgets — final limits are set after target-tablet testing. */
export const ASSET_BUDGETS: Record<
  AssetKind,
  { limit: string; bytes: number; extensions: string[]; mime: string[] }
> = {
  video: { limit: "25 MB", bytes: 25 * 1024 * 1024, extensions: [".mp4"], mime: ["video/mp4"] },
  audio: { limit: "2 MB", bytes: 2 * 1024 * 1024, extensions: [".mp3"], mime: ["audio/mpeg"] },
  image: {
    limit: "1 MB",
    bytes: 1 * 1024 * 1024,
    extensions: [".jpg", ".jpeg", ".png"],
    mime: ["image/jpeg", "image/png"],
  },
  jingle: { limit: "2 MB · ≤55s", bytes: 2 * 1024 * 1024, extensions: [".wav"], mime: ["audio/wav"] },
  captions: { limit: "64 KB", bytes: 64 * 1024, extensions: [".vtt"], mime: ["text/vtt"] },
  game: {
    limit: "2 MB",
    bytes: 2 * 1024 * 1024,
    extensions: [".jpg", ".jpeg", ".png", ".mp3"],
    mime: ["image/jpeg", "image/png", "audio/mpeg"],
  },
};

export const CONTENT_ASSETS: AssetRecord[] = [
  /* MIL01 — flagship module, full asset set (walkthrough naming) */
  { id: "story_scene_01_saq.mp4", moduleId: "MIL01", file: "story_scene_01_saq.mp4", kind: "video", language: "SAQ", mime: "video/mp4", version: "v1.0.0", size: "8.4 MB", duration: "4:12", checksum: "9f3c81d2…7a41", rights: "cleared", state: "ready", note: "Naanyu's vision montage (chapterable)" },
  { id: "mil01_welcome_saq.mp3", moduleId: "MIL01", file: "mil01_welcome_saq.mp3", kind: "audio", language: "SAQ", mime: "audio/mpeg", version: "v1.0.0", size: "0.3 MB", duration: "0:36", checksum: "c2e70b4f…d913", rights: "cleared", state: "ready", note: "Welcome read-aloud" },
  { id: "rules_readout.mp3", moduleId: "MIL01", file: "rules_readout.mp3", kind: "audio", language: "SAQ", mime: "audio/mpeg", version: "v1.0.0", size: "0.2 MB", duration: "0:48", checksum: "5a91c3d0…08e7", rights: "cleared", state: "ready", note: "House rules read-aloud" },
  { id: "story_prompt_saq.mp3", moduleId: "MIL01", file: "story_prompt_saq.mp3", kind: "audio", language: "SAQ", mime: "audio/mpeg", version: "v1.0.0", size: "0.1 MB", duration: "0:22", checksum: "e44d7f21…bc65", rights: "cleared", state: "ready", note: "Story screen read-aloud prompt" },
  { id: "mil01_story_captions_en.vtt", moduleId: "MIL01", file: "mil01_story_captions_en.vtt", kind: "captions", language: "EN", mime: "text/vtt", version: "v1.0.0", size: "2 KB", duration: "—", checksum: "b1086ac2…41df", rights: "cleared", state: "ready", note: "Story captions (English master)" },
  { id: "support_card.jpg", moduleId: "MIL01", file: "support_card.jpg", kind: "image", language: null, mime: "image/jpeg", version: "v1.0.0", size: "0.1 MB", duration: "—", checksum: "77c9a1e3…9f2b", rights: "cleared", state: "ready", note: "Discussion support card" },
  { id: "mil01_close_saq.mp3", moduleId: "MIL01", file: "mil01_close_saq.mp3", kind: "audio", language: "SAQ", mime: "audio/mpeg", version: "v1.0.0", size: "0.2 MB", duration: "0:33", checksum: "3f0b9d54…6c8a", rights: "cleared", state: "ready", note: "Closing read-aloud" },
  { id: "MIL01-JINGLE-SAM-v01.wav", moduleId: "MIL01", file: "MIL01-JINGLE-SAM-v01.wav", kind: "jingle", language: "SAQ", mime: "audio/wav", version: "v1.0.0", size: "0.3 MB", duration: "0:38", checksum: "d1c6f8a0…53b7", rights: "cleared", state: "ready", note: "Closing jingle — IVR-ready derivative pending provider spec" },
  { id: "family_support.jpg", moduleId: "MIL01", file: "family_support.jpg", kind: "game", language: null, mime: "image/jpeg", version: "v1.0.0", size: "0.1 MB", duration: "—", checksum: "a90e2c77…1d64", rights: "cleared", state: "ready", note: "Flip card front — card 1" },
  { id: "support_reveal_saq.mp3", moduleId: "MIL01", file: "support_reveal_saq.mp3", kind: "game", language: "SAQ", mime: "audio/mpeg", version: "v1.0.0", size: "0.2 MB", duration: "0:41", checksum: "6b58e0d1…a3f9", rights: "cleared", state: "ready", note: "Flip card back audio — card 1" },
  { id: "mil01_chores_card.jpg", moduleId: "MIL01", file: "mil01_chores_card.jpg", kind: "game", language: null, mime: "image/jpeg", version: "v1.0.0", size: "—", duration: "—", checksum: "—", rights: "pending", state: "placeholder", note: "[ASSET PLACEHOLDER — OLM production pending] Flip card front — card 2" },
  { id: "mil01_checkup_card.jpg", moduleId: "MIL01", file: "mil01_checkup_card.jpg", kind: "game", language: null, mime: "image/jpeg", version: "v1.0.0", size: "—", duration: "—", checksum: "—", rights: "pending", state: "placeholder", note: "[ASSET PLACEHOLDER — OLM production pending] Flip card front — card 3" },
  { id: "mil01_foods_card.jpg", moduleId: "MIL01", file: "mil01_foods_card.jpg", kind: "game", language: null, mime: "image/jpeg", version: "v1.0.0", size: "—", duration: "—", checksum: "—", rights: "pending", state: "placeholder", note: "[ASSET PLACEHOLDER — OLM production pending] Flip card front — card 4" },
  /* MIL02 */
  { id: "mil02_story_saq.mp4", moduleId: "MIL02", file: "mil02_story_saq.mp4", kind: "video", language: "SAQ", mime: "video/mp4", version: "v1.0.0", size: "7.1 MB", duration: "3:54", checksum: "2d84c1f6…e0b9", rights: "cleared", state: "ready", note: "Go/Grow/Glow foods story" },
  { id: "MIL02-JINGLE-SAM-v01.wav", moduleId: "MIL02", file: "MIL02-JINGLE-SAM-v01.wav", kind: "jingle", language: "SAQ", mime: "audio/wav", version: "v1.0.0", size: "0.9 MB", duration: "0:52", checksum: "7e3a9b0c…4c21", rights: "cleared", state: "ready", note: "Go/Grow/Glow jingle — IVR derivative approved" },
  /* MIL03 */
  { id: "mil03_story_saq.mp4", moduleId: "MIL03", file: "mil03_story_saq.mp4", kind: "video", language: "SAQ", mime: "video/mp4", version: "v1.0.0", size: "6.8 MB", duration: "3:47", checksum: "f60a3e21…b7c4", rights: "cleared", state: "ready", note: "Water, goats and firewood — one continuous story" },
  { id: "MIL03-JINGLE-SAM-v01.wav", moduleId: "MIL03", file: "MIL03-JINGLE-SAM-v01.wav", kind: "jingle", language: "SAQ", mime: "audio/wav", version: "v1.0.0", size: "0.7 MB", duration: "0:44", checksum: "91d4b7e8…2f60", rights: "cleared", state: "ready", note: "Share the work, lend a hand — jingle" },
  /* MIL04 */
  { id: "MIL04-JINGLE-SAM-v01.wav", moduleId: "MIL04", file: "MIL04-JINGLE-SAM-v01.wav", kind: "jingle", language: "SAQ", mime: "audio/wav", version: "v0.3.0", size: "0.8 MB", duration: "0:47", checksum: "0c5f92ab…78d3", rights: "pending", rightsNote: "IVR-ready derivative approval outstanding", state: "in_review", note: "Check-up jingle — blocks REL-MIL04-110 until rights + IVR approval" },
  /* MIL05 */
  { id: "mil05_story_saq.mp4", moduleId: "MIL05", file: "mil05_story_saq.mp4", kind: "video", language: "SAQ", mime: "video/mp4", version: "v1.0.0", size: "7.6 MB", duration: "4:03", checksum: "48b1d9e7…0a2c", rights: "cleared", state: "ready", note: "8–10 month care plan + handwashing scenes" },
  /* HUSB placeholders (Phase 1B authoring) */
  { id: "husb01_mpesa_scene.mp4", moduleId: "HUSB01", file: "husb01_mpesa_scene.mp4", kind: "video", language: "SAQ", mime: "video/mp4", version: "v0.1.0", size: "—", duration: "—", checksum: "—", rights: "pending", state: "placeholder", note: "[ASSET PLACEHOLDER — OLM production pending] M-PESA scam scene" },
  { id: "husb02_myth_cards.jpg", moduleId: "HUSB02", file: "husb02_myth_cards.jpg", kind: "game", language: null, mime: "image/jpeg", version: "v0.1.0", size: "—", duration: "—", checksum: "—", rights: "pending", state: "placeholder", note: "[ASSET PLACEHOLDER — OLM production pending] Myth-or-fact cards" },
  /* PBW placeholders (Phase 2 authoring) */
  { id: "pbw01_tablet_care.jpg", moduleId: "PBW01", file: "pbw01_tablet_care.jpg", kind: "image", language: null, mime: "image/jpeg", version: "v0.1.0", size: "—", duration: "—", checksum: "—", rights: "pending", state: "placeholder", note: "[ASSET PLACEHOLDER — OLM production pending] Tablet care card" },
  { id: "pbw03_sandbox.jpg", moduleId: "PBW03", file: "pbw03_sandbox.jpg", kind: "image", language: null, mime: "image/jpeg", version: "v0.1.0", size: "—", duration: "—", checksum: "—", rights: "pending", state: "placeholder", note: "[ASSET PLACEHOLDER — sandbox dummies only, never real PINs]" },
  { id: "pbw05_vendor_sim.jpg", moduleId: "PBW05", file: "pbw05_vendor_sim.jpg", kind: "game", language: null, mime: "image/jpeg", version: "v0.1.0", size: "—", duration: "—", checksum: "—", rights: "pending", state: "placeholder", note: "[ASSET PLACEHOLDER — OLM production pending] Market vendor sim cards" },
  { id: "pbw08_garden_tour.mp4", moduleId: "PBW08", file: "pbw08_garden_tour.mp4", kind: "video", language: "SAQ", mime: "video/mp4", version: "v0.1.0", size: "—", duration: "—", checksum: "—", rights: "pending", state: "placeholder", note: "[ASSET PLACEHOLDER — OLM production pending] Kitchen garden tour" },
  { id: "pbw10_meal_cards.jpg", moduleId: "PBW10", file: "pbw10_meal_cards.jpg", kind: "game", language: null, mime: "image/jpeg", version: "v0.1.0", size: "—", duration: "—", checksum: "—", rights: "pending", state: "placeholder", note: "[ASSET PLACEHOLDER — MC/RP village variants]" },
];

export const ASSET_INDEX: Record<string, AssetRecord> = Object.fromEntries(
  CONTENT_ASSETS.map((a) => [a.id, a]),
);

export function assetsForModule(moduleId: string): AssetRecord[] {
  return CONTENT_ASSETS.filter((a) => a.moduleId === moduleId);
}

/* ------------------------------------------------------------------ */
/* Games — pass-and-play authoring (admin brief §06)                    */
/* ------------------------------------------------------------------ */

export type GameType = "flip_card" | "picture_choice" | "sorting";

export const GAME_TYPE_LABELS: Record<GameType, string> = {
  flip_card: "Flip card",
  picture_choice: "Picture choice",
  sorting: "Sorting",
};

export interface GameCard {
  id: string;
  frontImage: string;
  frontImageState: "attached" | "placeholder" | "missing";
  spokenPrompt: string;
  promptAudio: string | null;
  /** Reveal content for unscored cards / explanation shown after answering. */
  revealText: string;
  revealAudio: string | null;
  /** Scored questions only: */
  correctChoice?: string;
  feedbackCorrect?: string;
  feedbackIncorrect?: string;
}

export interface GameActivity {
  id: string;
  moduleId: string;
  name: string;
  type: GameType;
  scored: boolean;
  cards: GameCard[];
  variantNote?: string;
}

export const GAME_ACTIVITIES: GameActivity[] = [
  {
    id: "mil01_family_flip",
    moduleId: "MIL01",
    name: "Flip & discover",
    type: "flip_card",
    scored: false,
    cards: [
      {
        id: "mil01_card_01",
        frontImage: "family_support.jpg",
        frontImageState: "attached",
        spokenPrompt: "How can the family support a pregnant woman?",
        promptAudio: null,
        revealText: "Share the work at home and support her to attend every check-up.",
        revealAudio: "support_reveal_saq.mp3",
      },
      {
        id: "mil01_card_02",
        frontImage: "mil01_chores_card.jpg",
        frontImageState: "placeholder",
        spokenPrompt: "Who can share the daily chores this week?",
        promptAudio: null,
        revealText: "Everyone can lend a hand — children, husbands and elders too.",
        revealAudio: null,
      },
      {
        id: "mil01_card_03",
        frontImage: "mil01_checkup_card.jpg",
        frontImageState: "placeholder",
        spokenPrompt: "What helps a mother reach her check-up?",
        promptAudio: null,
        revealText: "A plan for transport, company and an agreed day makes the visit easier.",
        revealAudio: null,
      },
      {
        id: "mil01_card_04",
        frontImage: "mil01_foods_card.jpg",
        frontImageState: "placeholder",
        spokenPrompt: "Which foods help a mother stay strong?",
        promptAudio: null,
        revealText: "A mix of Go, Grow and Glow foods every day keeps her strong.",
        revealAudio: null,
      },
    ],
  },
  {
    id: "mil02_food_sort",
    moduleId: "MIL02",
    name: "Go / Grow / Glow food sort",
    type: "sorting",
    scored: false,
    variantNote:
      "Scripted 1-by-1 food classification (G03) — facilitator-led; reveals are discussion, never counted as correct responses.",
    cards: [
      {
        id: "mil02_card_01",
        frontImage: "mil02_story_saq.mp4",
        frontImageState: "placeholder",
        spokenPrompt: "Sort the food: does it make us Go, Grow or Glow?",
        promptAudio: null,
        revealText: "The group sorts each food together and explains their choice.",
        revealAudio: null,
      },
      {
        id: "mil02_card_02",
        frontImage: "mil02_story_saq.mp4",
        frontImageState: "placeholder",
        spokenPrompt: "Where does the egg belong — and what have you heard about it?",
        promptAudio: null,
        revealText: "Eggs help children grow; the egg-yolk taboo is discussed respectfully.",
        revealAudio: null,
      },
      {
        id: "mil02_card_03",
        frontImage: "mil02_story_saq.mp4",
        frontImageState: "placeholder",
        spokenPrompt: "Which foods give quick energy for the day?",
        promptAudio: null,
        revealText: "Go foods power the day — pair them with Grow and Glow foods.",
        revealAudio: null,
      },
    ],
  },
  {
    id: "mil03_share_work",
    moduleId: "MIL03",
    name: "Share the work",
    type: "flip_card",
    scored: false,
    cards: [
      {
        id: "mil03_card_01",
        frontImage: "mil03_story_saq.mp4",
        frontImageState: "placeholder",
        spokenPrompt: "Who carries water, goats and firewood in your home?",
        promptAudio: null,
        revealText: "Sharing these tasks protects the mother's health every day.",
        revealAudio: null,
      },
      {
        id: "mil03_card_02",
        frontImage: "mil03_story_saq.mp4",
        frontImageState: "placeholder",
        spokenPrompt: "What is one task you will take over this week?",
        promptAudio: null,
        revealText: "One promise, spoken aloud, is the first step to change.",
        revealAudio: null,
      },
    ],
  },
  {
    id: "mil04_plan_visit",
    moduleId: "MIL04",
    name: "Plan the visit",
    type: "picture_choice",
    scored: false,
    variantNote:
      "Practical planning only — zero hardcoded ANC schedules or dosages (content gate).",
    cards: [
      {
        id: "mil04_card_01",
        frontImage: "MIL04-JINGLE-SAM-v01.wav",
        frontImageState: "placeholder",
        spokenPrompt: "What does the mother need for her next check-up?",
        promptAudio: null,
        revealText: "Company, a plan and a chaperone make the visit possible.",
        revealAudio: null,
      },
      {
        id: "mil04_card_02",
        frontImage: "MIL04-JINGLE-SAM-v01.wav",
        frontImageState: "placeholder",
        spokenPrompt: "Who can go along with her?",
        promptAudio: null,
        revealText: "A husband or mother-in-law can offer to go along.",
        revealAudio: null,
      },
    ],
  },
  {
    id: "mil05_careplan",
    moduleId: "MIL05",
    name: "Care-plan cards",
    type: "flip_card",
    scored: false,
    variantNote: "Age-filtered 8–10 month care-plan cards (G04).",
    cards: [
      {
        id: "mil05_card_01",
        frontImage: "mil05_story_saq.mp4",
        frontImageState: "placeholder",
        spokenPrompt: "What does a young child need this month?",
        promptAudio: null,
        revealText: "Play, talk, feed and watch — care changes with the child's age.",
        revealAudio: null,
      },
      {
        id: "mil05_card_02",
        frontImage: "mil05_story_saq.mp4",
        frontImageState: "placeholder",
        spokenPrompt: "When do we wash hands with soap?",
        promptAudio: null,
        revealText: "Before feeding and after care — soap and water every time.",
        revealAudio: null,
      },
    ],
  },
  {
    id: "husb02_myth_sort",
    moduleId: "HUSB02",
    name: "Myth or fact?",
    type: "picture_choice",
    scored: true,
    variantNote:
      "Objective scoring marked: myth/fact has a correct answer; group discussion follows the feedback.",
    cards: [
      {
        id: "husb02_card_01",
        frontImage: "husb02_myth_cards.jpg",
        frontImageState: "placeholder",
        spokenPrompt: "Eating a lot in pregnancy makes the baby too big to deliver.",
        promptAudio: null,
        revealText:
          "A healthy baby grows from good care, not overeating — deliveries are safest with a skilled attendant.",
        revealAudio: null,
        correctChoice: "Myth",
        feedbackCorrect:
          "Myth — good care grows a healthy baby; plan the delivery with a skilled attendant.",
        feedbackIncorrect: "Let's listen again — discuss what really keeps mother and baby safe.",
      },
      {
        id: "husb02_card_02",
        frontImage: "husb02_myth_cards.jpg",
        frontImageState: "placeholder",
        spokenPrompt: "A big baby means the mother ate too much.",
        promptAudio: null,
        revealText: "Baby size follows health and care, not blame — husbands support, they do not judge.",
        revealAudio: null,
        correctChoice: "Myth",
        feedbackCorrect: "Myth — size reflects care and health, never the mother's fault.",
        feedbackIncorrect: "Listen once more — the group discusses where this idea comes from.",
      },
    ],
  },
  {
    id: "pbw05_vendor_sim",
    moduleId: "PBW05",
    name: "At the market",
    type: "picture_choice",
    scored: false,
    variantNote: "Market vendor simulation — sandbox dummies only, never real money or PINs.",
    cards: [
      {
        id: "pbw05_card_01",
        frontImage: "pbw05_vendor_sim.jpg",
        frontImageState: "placeholder",
        spokenPrompt: "Ask the vendor: how much for these tomatoes?",
        promptAudio: null,
        revealText: "Practice counting the price aloud before you pay.",
        revealAudio: null,
      },
      {
        id: "pbw05_card_02",
        frontImage: "pbw05_vendor_sim.jpg",
        frontImageState: "placeholder",
        spokenPrompt: "What will you say if the price is too high?",
        promptAudio: null,
        revealText: "A polite question and a smile go a long way at the market.",
        revealAudio: null,
      },
    ],
  },
  {
    id: "pbw10_meal_builder",
    moduleId: "PBW10",
    name: "Build a balanced meal",
    type: "picture_choice",
    scored: false,
    variantNote: "MC/RP village variants — market vocabulary adapts per community.",
    cards: [
      {
        id: "pbw10_card_01",
        frontImage: "pbw10_meal_cards.jpg",
        frontImageState: "placeholder",
        spokenPrompt: "Choose foods to build today's balanced meal.",
        promptAudio: null,
        revealText: "Mix Go, Grow and Glow foods — build the plate you can afford.",
        revealAudio: null,
      },
      {
        id: "pbw10_card_02",
        frontImage: "pbw10_meal_cards.jpg",
        frontImageState: "placeholder",
        spokenPrompt: "What could you swap for a cheaper food that still nourishes?",
        promptAudio: null,
        revealText: "Seasonal and local foods nourish at a lower price.",
        revealAudio: null,
      },
    ],
  },
];

export function gamesForModule(moduleId: string): GameActivity[] {
  return GAME_ACTIVITIES.filter((g) => g.moduleId === moduleId);
}

/* ------------------------------------------------------------------ */
/* Screen builders                                                      */
/* ------------------------------------------------------------------ */

const saqApproved = "[Samburu — approved copy, OLM master script]";
const saqPending = "[Samburu — translation pending linguistic review]";
const accessibilityDefault =
  "Read-aloud speaker on every text element; large type; high contrast.";

function slot(
  kind: AssetKind,
  label: string,
  assetId: string | null,
  required: boolean,
): ScreenAssetSlot {
  return { kind, label, assetId, required };
}

interface ScreenSpec {
  type: ScreenType;
  title: string;
  required: boolean;
  en: string;
  facilitator: string;
  navigation: string;
  saq?: string;
  saqState?: TranslationState;
  slots: ScreenAssetSlot[];
  accessibility?: string;
}

function buildScreens(moduleId: string, specs: ScreenSpec[]): Screen[] {
  return specs.map((spec, i) => {
    const n = String(i + 1).padStart(2, "0");
    const saqState: TranslationState = spec.saqState ?? "approved";
    const text: Partial<Record<LanguageCode, string>> = { EN: spec.en };
    const translationState: Partial<Record<LanguageCode, TranslationState>> = {
      EN: "approved",
    };
    if (spec.saq !== undefined) {
      text.SAQ = spec.saq;
      translationState.SAQ = saqState;
    } else {
      translationState.SAQ = "missing";
    }
    return {
      id: moduleId.toLowerCase() + "_s" + n,
      key: moduleId.toLowerCase() + "_" + spec.type + "_" + n,
      type: spec.type,
      title: spec.title,
      required: spec.required,
      facilitatorInstructions: spec.facilitator,
      text,
      translationState,
      assetSlots: spec.slots,
      navigation: spec.navigation,
      accessibilityLabel: spec.accessibility ?? accessibilityDefault,
    };
  });
}

/* ------------------------------------------------------------------ */
/* Modules                                                              */
/* ------------------------------------------------------------------ */

export type ModuleStatus = "published" | "in_review" | "draft" | "locked";

export interface Module {
  id: string;
  pathwayId: string;
  sequence: number;
  title: string;
  version: string;
  draftVersion: string | null;
  status: ModuleStatus;
  statusNote?: string;
  languages: LanguageCode[];
  availability: string;
  prerequisites: string[];
  objectives: string[];
  jingleId: string | null;
  screens: Screen[];
  flags?: string[];
  notes?: string[];
}

/** 8-screen facilitator sequence used by group modules. */
function groupModuleSpecs(opts: {
  storyTitle: string;
  storyEn: string;
  videoAsset: string | null;
  discussTitle: string;
  discussEn: string;
  gameId: string | null;
  gameTitle: string;
  gameEn: string;
  reflectEn: string;
  closeEn: string;
  jingleId: string | null;
  saqPending?: ScreenType[];
  welcomeAudio: string | null;
  rulesAudio: string | null;
  discussAudio: string | null;
  closeAudio: string | null;
}): ScreenSpec[] {
  const pendingSet = new Set<ScreenType>(opts.saqPending ?? []);
  const saqFor = (t: ScreenType): { saq?: string; state: TranslationState } =>
    pendingSet.has(t) ? { saq: saqPending, state: "pending" } : { saq: saqApproved, state: "approved" };
  const w = saqFor("welcome");
  const h = saqFor("house_rules");
  const r = saqFor("recap");
  const st = saqFor("story");
  const d = saqFor("discuss");
  const g = saqFor("game");
  const rf = saqFor("reflect");
  const pc = saqFor("promise_close");
  return [
    {
      type: "welcome",
      title: "Welcome remarks",
      required: true,
      en: "Welcome, everyone. Today we learn together.",
      saq: w.saq,
      saqState: w.state,
      facilitator:
        "Greet the group in Samburu, introduce the session theme and confirm attendance before starting.",
      navigation: "Facilitator advances after the welcome audio.",
      slots: [slot("audio", "Read-aloud audio", opts.welcomeAudio, true)],
    },
    {
      type: "house_rules",
      title: "House rules",
      required: true,
      en: "Our rules: listen with respect, everyone speaks, what is shared stays here.",
      saq: h.saq,
      saqState: h.state,
      facilitator: "Read the group rules aloud; ask one participant to repeat them back.",
      navigation: "Facilitator advances after the read-aloud.",
      slots: [slot("audio", "Read-aloud audio", opts.rulesAudio, true)],
    },
    {
      type: "recap",
      title: "Recap of the last session",
      required: false,
      en: "Who remembers one thing from our last meeting?",
      saq: r.saq,
      saqState: r.state,
      facilitator: "Optional icebreaker; skip for the first session of a group.",
      navigation: "Facilitator may skip this screen.",
      slots: [],
    },
    {
      type: "story",
      title: opts.storyTitle,
      required: true,
      en: opts.storyEn,
      saq: st.saq,
      saqState: st.state,
      facilitator: "Play the story; pause when the group asks; replay is allowed.",
      navigation: "Auto-advances when the video ends; replay allowed.",
      slots: [
        slot("video", "Video asset", opts.videoAsset, true),
        slot("audio", "Read-aloud prompt", null, true),
        slot("captions", "Captions", null, false),
      ],
    },
    {
      type: "discuss",
      title: opts.discussTitle,
      required: true,
      en: opts.discussEn,
      saq: d.saq,
      saqState: d.state,
      facilitator:
        "Ask each question aloud, tap to hear it read out, and let the group respond — there are no correct or incorrect answers.",
      navigation: "Facilitator marks the discussion complete.",
      slots: [slot("audio", "Prompt audio", opts.discussAudio, true)],
    },
    {
      type: "game",
      title: opts.gameTitle,
      required: true,
      en: opts.gameEn,
      saq: g.saq,
      saqState: g.state,
      facilitator:
        "Pass the tablet around — every reveal is its own turn; the game persists until you advance it.",
      navigation: "Repeat turns allowed; only facilitator Participation complete advances.",
      slots: [slot("game", "Game activity", opts.gameId, true)],
    },
    {
      type: "reflect",
      title: "Reflect",
      required: false,
      en: opts.reflectEn,
      saq: rf.saq,
      saqState: rf.state,
      facilitator: "Optional pair discussion; keep it brief.",
      navigation: "Facilitator advances when the group is ready.",
      slots: [],
    },
    {
      type: "promise_close",
      title: "Family promise & close",
      required: true,
      en: opts.closeEn,
      saq: pc.saq,
      saqState: pc.state,
      facilitator:
        "Invite each participant to make one promise aloud; play the closing jingle; complete the checklist and sync.",
      navigation: "Session end: completion summary and sync reminder.",
      slots: [
        slot("audio", "Read-aloud audio", opts.closeAudio, true),
        slot("jingle", "Closing jingle", opts.jingleId, false),
      ],
    },
  ];
}

/** 7-screen self-guided sequence for PBW household modules. */
function homeModuleSpecs(opts: {
  month: number;
  storyTitle: string;
  storyEn: string;
  videoAsset: string | null;
  discussEn: string;
  gameId: string | null;
  gameTitle: string | null;
  gameEn?: string;
  reflectEn: string;
  closeEn: string;
}): ScreenSpec[] {
  const saq: string = saqPending; // translations in progress for Phase 2 drafts
  const specs: ScreenSpec[] = [
    {
      type: "welcome",
      title: "Welcome",
      required: true,
      en: "Month " + opts.month + ". Take your time — the tablet will read everything aloud.",
      saq,
      saqState: "pending",
      facilitator: "Self-guided: no facilitator present; read-aloud carries the session.",
      navigation: "Continue when ready.",
      slots: [],
    },
    {
      type: "house_rules",
      title: "Using the tablet at home",
      required: true,
      en: "Keep the tablet dry, charge it with the solar charger, and pass it on on the agreed day.",
      saq,
      saqState: "pending",
      facilitator: "Household rotation rules; reinforces the handover agreement.",
      navigation: "Continue when ready.",
      slots: [],
    },
    {
      type: "story",
      title: opts.storyTitle,
      required: true,
      en: opts.storyEn,
      saq,
      saqState: "pending",
      facilitator: "Played to the household; replay is free and unlimited.",
      navigation: "Auto-advances when the video ends; replay allowed.",
      slots: [
        slot("video", "Video asset", opts.videoAsset, true),
        slot("audio", "Read-aloud prompt", null, true),
      ],
    },
    {
      type: "discuss",
      title: "Talk about it",
      required: true,
      en: opts.discussEn,
      saq,
      saqState: "pending",
      facilitator: "Household discussion — unscored, no right or wrong answers.",
      navigation: "Continue when ready.",
      slots: [slot("audio", "Prompt audio", null, true)],
    },
  ];
  if (opts.gameId !== null && opts.gameTitle !== null) {
    specs.push({
      type: "game",
      title: opts.gameTitle,
      required: true,
      en: opts.gameEn ?? "Try it yourself — you can replay as many times as you like.",
      saq,
      saqState: "pending",
      facilitator: "Practice game; retries are unlimited and never scored against you.",
      navigation: "Retry and next buttons; advance when ready.",
      slots: [slot("game", "Game activity", opts.gameId, true)],
    });
  }
  specs.push(
    {
      type: "reflect",
      title: "Think it over",
      required: false,
      en: opts.reflectEn,
      saq,
      saqState: "pending",
      facilitator: "Pause screen; optional.",
      navigation: "Continue when ready.",
      slots: [],
    },
    {
      type: "promise_close",
      title: "One small promise",
      required: true,
      en: opts.closeEn,
      saq,
      saqState: "pending",
      facilitator: "Closing promise; no jingle on home modules unless assigned.",
      navigation: "Module complete — return the tablet on the agreed day.",
      slots: [slot("audio", "Read-aloud audio", null, true)],
    },
  );
  return specs;
}

interface HusbSeed {
  id: string;
  sequence: number;
  title: string;
  gameId: string | null;
  flags?: string[];
  notes: string[];
}

const HUSB_SEEDS: HusbSeed[] = [
  { id: "HUSB01", sequence: 1, title: "M-PESA, PINs and Scam Safety", gameId: null, notes: ["husb_mpesa scene series"] },
  { id: "HUSB02", sequence: 2, title: "The Big-Baby Myth", gameId: "husb02_myth_sort", notes: ["myth_sort — scored myth/fact with discussion feedback"] },
  { id: "HUSB03", sequence: 3, title: "A Nutritious Basket for KES 300", gameId: null, notes: [] },
  { id: "HUSB04", sequence: 4, title: "Planning the ANC Visit Together", gameId: null, notes: ["Zero hardcoded ANC schedules or dosages"] },
  { id: "HUSB05", sequence: 5, title: "Comparing Two Loans Wisely", gameId: null, notes: [] },
  { id: "HUSB06", sequence: 6, title: "Protecting Women, Sharing Tasks", gameId: null, flags: ["Graduation flag"], notes: ["G05 Family Promise on all six husband modules", "aibu (shame) addressed via positive masculinities + post-delivery goat-slaughter lever"] },
];

interface PbwSeed {
  id: string;
  title: string;
  game: string | null;
  conditional?: boolean;
  note?: string;
}

const PBW_SEEDS: PbwSeed[] = [
  { id: "PBW01", title: "Our Vision & Caring for the Tablet", game: null },
  { id: "PBW02", title: "Registering with M-PESA", game: null },
  { id: "PBW03", title: "Your Phone Is Your Bank", game: null, note: "Sandbox dummies only — never real PINs" },
  { id: "PBW04", title: "Shopping Well with KES 300", game: null },
  { id: "PBW05", title: "At the Market: Working with Vendors", game: "pbw05_vendor_sim" },
  { id: "PBW06", title: "Saving a Little at a Time", game: null },
  { id: "PBW07", title: "ANC Visits & Emergencies", game: null },
  { id: "PBW08", title: "Kitchen Gardens", game: null },
  { id: "PBW09", title: "Eating Well in Pregnancy", game: null },
  { id: "PBW10", title: "Building a Balanced Meal", game: "pbw10_meal_builder", note: "MC/RP village variants" },
  { id: "PBW11", title: "Hygiene at Home", game: null },
  { id: "PBW12", title: "Mobility & Agency", game: null, conditional: true, note: "Safeguarding critical: no free-text conflict details; boolean referral flag only" },
];

const HUSB_MODULES: Module[] = HUSB_SEEDS.map(
  (m): Module => ({
    id: m.id,
    pathwayId: "PW-HUSB",
    sequence: m.sequence,
    title: m.title,
    version: "v0.9.0",
    draftVersion: null,
    status: "draft",
    languages: ["EN", "SAQ"],
    availability: "All husband groups — open list (facilitator choice)",
    prerequisites:
      m.sequence === 1 ? [] : ["HUSB" + String(m.sequence - 1).padStart(2, "0")],
    objectives: ["Authoring in progress — objectives pending OLM script"],
    jingleId: null,
    flags: m.flags,
    notes: m.notes,
    screens: buildScreens(
      m.id,
      groupModuleSpecs({
        storyTitle: "Story: " + m.title.toLowerCase(),
        storyEn: "English master script recorded; Samburu production pending.",
        videoAsset: m.id === "HUSB01" ? "husb01_mpesa_scene.mp4" : null,
        discussTitle: "Guided discussion",
        discussEn: "Facilitator prompts are drafted and pending review.",
        gameId: m.gameId,
        gameTitle: "Pass-and-play game",
        gameEn: "Game activity referenced from the manifest.",
        reflectEn: "One commitment for the week ahead.",
        closeEn: "G05 Family Promise and close.",
        jingleId: null,
        saqPending: ["welcome", "house_rules", "recap", "story", "discuss", "game", "reflect", "promise_close"],
        welcomeAudio: null,
        rulesAudio: null,
        discussAudio: null,
        closeAudio: null,
      }),
    ),
  }),
);

const PBW_MODULES: Module[] = PBW_SEEDS.map((m, idx): Module => {
  const month = idx + 1;
  const game = m.game !== null ? GAME_ACTIVITIES.find((g) => g.id === m.game) : undefined;
  const videoAsset =
    m.id === "PBW01"
      ? "pbw01_tablet_care.jpg"
      : m.id === "PBW03"
        ? "pbw03_sandbox.jpg"
        : m.id === "PBW08"
          ? "pbw08_garden_tour.mp4"
          : null;
  return {
    id: m.id,
    pathwayId: "PW-PBW-HOME",
    sequence: month,
    title: m.title,
    version: "v0.9.0",
    draftVersion: null,
    status: "draft",
    languages: ["EN", "SAQ"],
    availability: m.conditional
      ? "Unlocks with month " + String(month).padStart(2, "0") + " — conditional, pending WFP/SND confirmation (suggestion to omit)"
      : "Unlocks with month " + String(month).padStart(2, "0") + " on the household rotation tablet",
    prerequisites: month === 1 ? [] : ["PBW" + String(month - 1).padStart(2, "0")],
    objectives: ["Authoring in progress — objectives pending OLM script"],
    jingleId: null,
    flags: m.conditional ? ["Conditional — suggested to omit"] : undefined,
    notes: m.note ? [m.note] : undefined,
    screens: buildScreens(
      m.id,
      homeModuleSpecs({
        month,
        storyTitle: "Story: " + m.title.toLowerCase(),
        storyEn: "English master script recorded; Samburu production pending.",
        videoAsset,
        discussEn: "Talk about it with whoever is at home.",
        gameId: game ? game.id : null,
        gameTitle: game ? game.name : null,
        gameEn: game ? "Practice as many times as you like — nothing is scored." : undefined,
        reflectEn: "Think about one change for this month.",
        closeEn: "One small promise for this month.",
      }),
    ),
  };
});

export const ALL_MODULES: Module[] = [
  /* ---------------- MIL — facilitator-guided (Phase 1A) ------------ */
  {
    id: "MIL01",
    pathwayId: "PW-MIL",
    sequence: 1,
    title: "Our Vision for a Happy, Healthy Family",
    version: "v1.0.0",
    draftVersion: "v1.1.0",
    status: "published",
    languages: ["EN", "SAQ"],
    availability: "All MIL groups — open list (facilitator choice)",
    prerequisites: [],
    objectives: [
      "Set a shared vision for a happy, healthy family",
      "Introduce the cast and the session flow",
      "First voluntary family actions (G05)",
    ],
    jingleId: "MIL01-JINGLE-SAM-v01.wav",
    notes: ["Gate: character timeline + Naisula (M-PESA agent) inclusion"],
    screens: buildScreens("MIL01", [
      {
        type: "welcome",
        title: "Welcome remarks",
        required: true,
        en: "Welcome, everyone. Today we share our vision for a happy, healthy family.",
        saq: saqApproved,
        saqState: "approved",
        facilitator:
          "Greet the group in Samburu, introduce the session theme and confirm attendance before starting.",
        navigation: "Facilitator advances after the welcome audio.",
        slots: [slot("audio", "Read-aloud audio", "mil01_welcome_saq.mp3", true)],
      },
      {
        type: "house_rules",
        title: "House rules",
        required: true,
        en: "Our rules: listen with respect, everyone speaks, what is shared stays here.",
        saq: saqApproved,
        saqState: "approved",
        facilitator: "Read the group rules aloud; ask one participant to repeat them back.",
        navigation: "Facilitator advances after the read-aloud.",
        slots: [
          slot("audio", "Read-aloud audio", "rules_readout.mp3", true),
          slot("image", "Rules card", "support_card.jpg", false),
        ],
      },
      {
        type: "recap",
        title: "Getting to know you",
        required: false,
        en: "Introduce yourself: your name and one hope for your family.",
        saq: saqPending,
        saqState: "pending",
        facilitator: "Optional icebreaker for the first session of a new group.",
        navigation: "Facilitator may skip this screen.",
        slots: [],
      },
      {
        type: "story",
        title: "Story: Naanyu's vision",
        required: true,
        en: "Naanyu and Lesuuda sit under the tree and picture a healthy, happy family.",
        saq: saqApproved,
        saqState: "approved",
        facilitator: "Play the story; pause when the group asks; replay is allowed.",
        navigation: "Auto-advances when the video ends; replay allowed.",
        slots: [
          slot("video", "Video asset", "story_scene_01_saq.mp4", true),
          slot("audio", "Read-aloud prompt", "story_prompt_saq.mp3", true),
          slot("captions", "Captions", "mil01_story_captions_en.vtt", false),
        ],
      },
      {
        type: "discuss",
        title: "Guided discussion: our family vision",
        required: true,
        en: "What did you see in the story? What will you try at home?",
        saq: saqPending,
        saqState: "pending",
        facilitator:
          "Ask each question aloud, tap to hear it read out, and let the group respond — there are no correct or incorrect answers.",
        navigation: "Facilitator marks the discussion complete.",
        slots: [slot("audio", "Prompt audio", null, true)],
      },
      {
        type: "game",
        title: "Pass-and-play: Flip & discover",
        required: true,
        en: "Tap a card to hear the question, then flip to reveal. Everyone takes a turn.",
        saq: saqApproved,
        saqState: "approved",
        facilitator:
          "Pass the tablet around — every reveal is its own turn; the game persists until you advance it.",
        navigation: "Repeat turns allowed; only facilitator Participation complete advances.",
        slots: [slot("game", "Game activity", "mil01_family_flip", true)],
      },
      {
        type: "reflect",
        title: "Reflect",
        required: false,
        en: "Talk with the person beside you: one thing you will do for a healthy family.",
        saqState: "missing",
        facilitator: "Optional pair discussion; keep it brief.",
        navigation: "Facilitator advances when the group is ready.",
        slots: [slot("audio", "Read-aloud audio", null, false)],
      },
      {
        type: "promise_close",
        title: "Family promise & close",
        required: true,
        en: "Make your promise, and we will meet again for module two.",
        saq: saqApproved,
        saqState: "approved",
        facilitator:
          "Invite each participant to make one promise aloud; play the closing jingle; complete the checklist and sync.",
        navigation: "Session end: completion summary and sync reminder.",
        slots: [
          slot("audio", "Read-aloud audio", "mil01_close_saq.mp3", true),
          slot("jingle", "Closing jingle", "MIL01-JINGLE-SAM-v01.wav", false),
        ],
      },
    ]),
  },
  {
    id: "MIL02",
    pathwayId: "PW-MIL",
    sequence: 2,
    title: "Nutrition Support for a Healthy Mother and a Growing Baby",
    version: "v1.0.0",
    draftVersion: null,
    status: "published",
    languages: ["EN", "SAQ"],
    availability: "All MIL groups — open list (facilitator choice)",
    prerequisites: ["MIL01"],
    objectives: [
      "Go / Grow / Glow food groups",
      "Egg-yolk taboo scene and commitment",
      "Scripted 1-by-1 food classification (G03)",
    ],
    jingleId: "MIL02-JINGLE-SAM-v01.wav",
    screens: buildScreens(
      "MIL02",
      groupModuleSpecs({
        storyTitle: "Story: foods that help a mother grow a healthy baby",
        storyEn: "Naanyu sorts the family's foods into Go, Grow and Glow under Siria's guidance.",
        videoAsset: "mil02_story_saq.mp4",
        discussTitle: "Guided discussion: foods in our homes",
        discussEn: "Which Go, Grow and Glow foods do we already have at home?",
        gameId: "mil02_food_sort",
        gameTitle: "Pass-and-play: Go / Grow / Glow sort",
        gameEn: "One food at a time — the group sorts each card together.",
        reflectEn: "Which food will you add to the family pot this week?",
        closeEn: "Make your promise, and we will meet again for module three.",
        jingleId: "MIL02-JINGLE-SAM-v01.wav",
        saqPending: ["discuss"],
        welcomeAudio: null,
        rulesAudio: null,
        discussAudio: null,
        closeAudio: null,
      }),
    ),
  },
  {
    id: "MIL03",
    pathwayId: "PW-MIL",
    sequence: 3,
    title: "Sharing the Work, Supporting the Mother",
    version: "v1.0.0",
    draftVersion: null,
    status: "published",
    languages: ["EN", "SAQ"],
    availability: "All MIL groups — open list (facilitator choice)",
    prerequisites: ["MIL02"],
    objectives: [
      "See the daily load: water, goats, firewood",
      "Share the work, lend a hand",
      "Care-plan practice (G04)",
    ],
    jingleId: "MIL03-JINGLE-SAM-v01.wav",
    screens: buildScreens(
      "MIL03",
      groupModuleSpecs({
        storyTitle: "Story: a day of water, goats and firewood",
        storyEn:
          "One continuous story follows Naanyu's day — and what changes when Lesuuda lends a hand.",
        videoAsset: "mil03_story_saq.mp4",
        discussTitle: "Guided discussion: who does what at home",
        discussEn: "Who carries the water, tends the goats and collects firewood in your home?",
        gameId: "mil03_share_work",
        gameTitle: "Pass-and-play: Share the work",
        gameEn: "Flip each card and promise one task you will take over.",
        reflectEn: "Which task will you take over this week?",
        closeEn: "Make your promise, and we will meet again for module four.",
        jingleId: "MIL03-JINGLE-SAM-v01.wav",
        saqPending: [],
        welcomeAudio: null,
        rulesAudio: null,
        discussAudio: null,
        closeAudio: null,
      }),
    ),
  },
  {
    id: "MIL04",
    pathwayId: "PW-MIL",
    sequence: 4,
    title: "Care That Protects Mother and Baby",
    version: "v1.0.0",
    draftVersion: "v1.1.0",
    status: "published",
    languages: ["EN", "SAQ"],
    availability: "All MIL groups — open list (facilitator choice)",
    prerequisites: ["MIL03"],
    objectives: [
      "ANC / PNC chaperone planning",
      "Plan the Visit (G02/G04)",
      "Check-up jingle association",
    ],
    jingleId: "MIL04-JINGLE-SAM-v01.wav",
    notes: [
      "Guardrail: zero hardcoded ANC schedules or dosages — planning is practical only",
      "Draft v1.1.0 held: jingle / IVR approval outstanding (see Review & publish)",
    ],
    screens: buildScreens(
      "MIL04",
      groupModuleSpecs({
        storyTitle: "Story: the visit that protected mother and baby",
        storyEn:
          "Lesuuda walks Naanyu to the health centre and meets Siria, the community health promoter.",
        videoAsset: null,
        discussTitle: "Guided discussion: planning the next visit",
        discussEn: "What does the mother need for her next check-up — and who goes along?",
        gameId: "mil04_plan_visit",
        gameTitle: "Pass-and-play: Plan the visit",
        gameEn: "Choose what helps the visit happen — company, a plan, a chaperone.",
        reflectEn: "Who in your family can go along to the next visit?",
        closeEn: "Make your promise, and we will meet again for module five.",
        jingleId: "MIL04-JINGLE-SAM-v01.wav",
        saqPending: ["discuss"],
        welcomeAudio: null,
        rulesAudio: null,
        discussAudio: null,
        closeAudio: null,
      }),
    ),
  },
  {
    id: "MIL05",
    pathwayId: "PW-MIL",
    sequence: 5,
    title: "Caring for Young Children",
    version: "v1.0.0",
    draftVersion: null,
    status: "published",
    languages: ["EN", "SAQ"],
    availability: "All MIL groups — open list (facilitator choice)",
    prerequisites: ["MIL04"],
    objectives: [
      "8–10 month care plan",
      "Handwashing before feeding",
      "Age-filtered care-plan cards (G04)",
    ],
    jingleId: null,
    screens: buildScreens(
      "MIL05",
      groupModuleSpecs({
        storyTitle: "Story: Lenkume at eight months",
        storyEn: "Lenkume is eight months old — play, talk, feed and watch: care changes with age.",
        videoAsset: "mil05_story_saq.mp4",
        discussTitle: "Guided discussion: care that fits the age",
        discussEn: "What does your grandchild need this month — and what changed since last month?",
        gameId: "mil05_careplan",
        gameTitle: "Pass-and-play: Care-plan cards",
        gameEn: "Flip a card: match the care to the child's age.",
        reflectEn: "Which care habit will you start this week?",
        closeEn: "Make your promise, and we will meet again for module six.",
        jingleId: null,
        saqPending: [],
        welcomeAudio: null,
        rulesAudio: null,
        discussAudio: null,
        closeAudio: null,
      }),
    ),
  },
  {
    id: "MIL06",
    pathwayId: "PW-MIL",
    sequence: 6,
    title: "Recognising Illness and Seeking Care for Young Children",
    version: "v0.9.0",
    draftVersion: null,
    status: "locked",
    statusNote:
      "Locked pending clinical sign-off — publishable: false. Draft-merge defects (double openings, two CHP dialogue drafts) and the Naserian vs Nkoitoi mother-name conflict are unresolved.",
    languages: ["EN", "SAQ"],
    availability: "Not assignable — content gate (clinical sign-off pending)",
    prerequisites: ["MIL05"],
    objectives: [
      "Danger signs in young children",
      "When and where to seek care",
      "CHP dialogue (draft pending clinical review)",
    ],
    jingleId: null,
    flags: ["Content gate — publishable: false"],
    notes: [
      'Renders on device as "Locked pending clinical sign-off"',
      "Open conflict: Naserian vs Nkoitoi mother-name (see Hub 10 Open Questions)",
    ],
    screens: buildScreens(
      "MIL06",
      groupModuleSpecs({
        storyTitle: "Story: when Lenkume falls ill",
        storyEn: "Lenkume is hot and will not eat — the family must decide when and where to seek care.",
        videoAsset: null,
        discussTitle: "Guided discussion: danger signs",
        discussEn: "Which signs mean a child must be taken to care the same day?",
        gameId: null,
        gameTitle: "Pass-and-play (pending clinical review)",
        gameEn: "Game screen held until clinical sign-off.",
        reflectEn: "Where is the nearest place you would go for care?",
        closeEn: "Module held for clinical review — no promises are recorded yet.",
        jingleId: null,
        saqPending: ["story", "discuss", "game", "reflect", "promise_close"],
        welcomeAudio: null,
        rulesAudio: null,
        discussAudio: null,
        closeAudio: null,
      }),
    ),
  },
  ...HUSB_MODULES,
  ...PBW_MODULES,
];

export function getModule(id: string): Module | undefined {
  return ALL_MODULES.find((m) => m.id === id.toUpperCase());
}

export function modulesForPathway(pathwayId: string): Module[] {
  const pathway = getPathway(pathwayId);
  if (!pathway) return [];
  return pathway.moduleOrder
    .map((id) => getModule(id))
    .filter((m): m is Module => m !== undefined);
}

/* ------------------------------------------------------------------ */
/* Releases — review, approve and publish (admin brief §07)             */
/* ------------------------------------------------------------------ */

export interface ChecklistItemState {
  id: string;
  label: string;
  state: "done" | "todo" | "blocked";
  note?: string;
}

export interface ReleasePackage {
  id: string;
  moduleId: string;
  version: string;
  /** 1 Draft · 2 Validate · 3 Approve · 4 Release */
  stage: 1 | 2 | 3 | 4;
  languages: LanguageCode[];
  assignedGroups: string[];
  manifest: {
    screens: number;
    assets: number;
    sha256: string;
    minAppVersion: string;
    size: string;
  };
  author: { name: string; role: string; at: string };
  reviewer: { name: string; role: string; at: string } | null;
  publisher: { name: string; role: string };
  checklist: ChecklistItemState[];
  blockedReason: string | null;
  rollbackTarget: string | null;
  notes: string[];
}

export const RELEASE_PACKAGES: ReleasePackage[] = [
  {
    id: "REL-MIL01-110",
    moduleId: "MIL01",
    version: "v1.1.0",
    stage: 2,
    languages: ["EN", "SAQ"],
    assignedGroups: ["GRP-SMBC-MIL-01", "GRP-SGTM-MIL-01"],
    manifest: {
      screens: 8,
      assets: 10,
      sha256: "c07d94af…92b1",
      minAppVersion: "1.4.0",
      size: "10.9 MB",
    },
    author: { name: "ED-01", role: "Content editor (OLM)", at: "22 Dec 2026, 10:12 EAT" },
    reviewer: null,
    publisher: { name: "PM-01", role: "Programme manager — designated publisher" },
    checklist: [
      { id: "order", label: "Screen order and required steps", state: "done" },
      { id: "text", label: "Approved text and read-aloud for selected language", state: "done" },
      { id: "media", label: "Video and game media verified", state: "done" },
      { id: "scoring", label: "Correct scoring/retry settings reviewed", state: "done" },
      { id: "jingle", label: "Jingle and IVR association approved", state: "done" },
      {
        id: "preview",
        label: "Tablet offline preview completed",
        state: "todo",
        note: "Run Preview package to record the offline walkthrough.",
      },
    ],
    blockedReason: null,
    rollbackTarget: "v1.0.0 — last good release (installed on 20 / 20 assigned devices at last sync)",
    notes: [
      "January refresh: jingle cue timing and discussion prompts for MIL01.",
      "Historical analytics keep referencing v1.0.0 for sessions already delivered.",
    ],
  },
  {
    id: "REL-MIL04-110",
    moduleId: "MIL04",
    version: "v1.1.0",
    stage: 3,
    languages: ["EN", "SAQ"],
    assignedGroups: ["GRP-SMBC-MIL-01", "GRP-SGTM-MIL-01"],
    manifest: {
      screens: 8,
      assets: 6,
      sha256: "8b21f7ce…4a09",
      minAppVersion: "1.4.0",
      size: "9.6 MB",
    },
    author: { name: "ED-01", role: "Content editor (OLM)", at: "23 Dec 2026, 16:40 EAT" },
    reviewer: { name: "RV-02", role: "Reviewer (MSC)", at: "26 Dec 2026, 09:05 EAT" },
    publisher: { name: "PM-01", role: "Programme manager — designated publisher" },
    checklist: [
      { id: "order", label: "Screen order and required steps", state: "done" },
      { id: "text", label: "Approved text and read-aloud for selected language", state: "done" },
      { id: "media", label: "Video and game media verified", state: "done" },
      { id: "scoring", label: "Correct scoring/retry settings reviewed", state: "done" },
      {
        id: "jingle",
        label: "Jingle and IVR association approved",
        state: "blocked",
        note: "MIL04-JINGLE-SAM-v01 rights review and IVR-ready derivative approval outstanding.",
      },
      { id: "preview", label: "Tablet offline preview completed", state: "done" },
    ],
    blockedReason: "Publishing blocked: jingle / IVR approval outstanding.",
    rollbackTarget: "v1.0.0 — last good release (installed on 20 / 20 assigned devices at last sync)",
    notes: ["Reviewer sign-off recorded for screens and media; jingle/IVR item blocks release."],
  },
  {
    id: "REL-HUSB01-090",
    moduleId: "HUSB01",
    version: "v0.9.0",
    stage: 1,
    languages: ["EN", "SAQ"],
    assignedGroups: [],
    manifest: {
      screens: 8,
      assets: 1,
      sha256: "31d0c8ab…77e2",
      minAppVersion: "1.4.0",
      size: "— (placeholder assets)",
    },
    author: { name: "ED-01", role: "Content editor (OLM)", at: "27 Dec 2026, 11:26 EAT" },
    reviewer: null,
    publisher: { name: "PM-01", role: "Programme manager — designated publisher" },
    checklist: [
      { id: "order", label: "Screen order and required steps", state: "todo" },
      { id: "text", label: "Approved text and read-aloud for selected language", state: "todo" },
      {
        id: "media",
        label: "Video and game media verified",
        state: "todo",
        note: "Assets are labeled placeholders — OLM production pending.",
      },
      { id: "scoring", label: "Correct scoring/retry settings reviewed", state: "todo" },
      { id: "jingle", label: "Jingle and IVR association approved", state: "todo" },
      { id: "preview", label: "Tablet offline preview completed", state: "todo" },
    ],
    blockedReason: null,
    rollbackTarget: null,
    notes: ["First husband module — built on the same engine, zero re-coding."],
  },
  {
    id: "REL-PBW01-090",
    moduleId: "PBW01",
    version: "v0.9.0",
    stage: 1,
    languages: ["EN", "SAQ"],
    assignedGroups: [],
    manifest: {
      screens: 7,
      assets: 1,
      sha256: "62f4e190…b3c8",
      minAppVersion: "1.5.0",
      size: "— (placeholder assets)",
    },
    author: { name: "ED-01", role: "Content editor (OLM)", at: "27 Dec 2026, 15:58 EAT" },
    reviewer: null,
    publisher: { name: "PM-01", role: "Programme manager — designated publisher" },
    checklist: [
      { id: "order", label: "Screen order and required steps", state: "done" },
      {
        id: "text",
        label: "Approved text and read-aloud for selected language",
        state: "todo",
        note: "Samburu translations pending linguistic review.",
      },
      { id: "media", label: "Video and game media verified", state: "todo" },
      { id: "scoring", label: "Correct scoring/retry settings reviewed", state: "todo" },
      { id: "jingle", label: "Jingle and IVR association approved", state: "todo" },
      { id: "preview", label: "Tablet offline preview completed", state: "todo" },
    ],
    blockedReason: null,
    rollbackTarget: null,
    notes: ["Month-1 household module; unlocks with month 01 on rotation tablets."],
  },
];

export function packagesForModule(moduleId: string): ReleasePackage[] {
  return RELEASE_PACKAGES.filter((r) => r.moduleId === moduleId);
}

/* Module release history for the editor's Release history tab. */

export interface ModuleReleaseEvent {
  version: string;
  at: string;
  actor: string;
  state: "released" | "in review" | "draft" | "locked";
  note: string;
}

const RELEASE_HISTORY: Record<string, ModuleReleaseEvent[]> = {
  MIL01: [
    {
      version: "v1.0.0",
      at: "18 Dec 2026, 12:04 EAT",
      actor: "PM-01 (publisher)",
      state: "released",
      note: "Pilot release — GRP-SMBC-MIL-01 and GRP-SGTM-MIL-01.",
    },
    {
      version: "v1.1.0",
      at: "22 Dec 2026, 10:12 EAT",
      actor: "ED-01 (content editor)",
      state: "in review",
      note: "January refresh — jingle cue timing, discussion prompts. In validation.",
    },
  ],
  MIL02: [
    {
      version: "v1.0.0",
      at: "18 Dec 2026, 12:31 EAT",
      actor: "PM-01 (publisher)",
      state: "released",
      note: "Pilot release with Go/Grow/Glow jingle.",
    },
  ],
  MIL03: [
    {
      version: "v1.0.0",
      at: "18 Dec 2026, 12:47 EAT",
      actor: "PM-01 (publisher)",
      state: "released",
      note: "Pilot release — one continuous story.",
    },
  ],
  MIL04: [
    {
      version: "v1.0.0",
      at: "18 Dec 2026, 13:02 EAT",
      actor: "PM-01 (publisher)",
      state: "released",
      note: "Pilot release.",
    },
    {
      version: "v1.1.0",
      at: "23 Dec 2026, 16:40 EAT",
      actor: "ED-01 (content editor)",
      state: "in review",
      note: "Reviewer signed off except jingle / IVR association — publishing blocked.",
    },
  ],
  MIL05: [
    {
      version: "v1.0.0",
      at: "18 Dec 2026, 13:15 EAT",
      actor: "PM-01 (publisher)",
      state: "released",
      note: "Pilot release — 8–10 month care plan.",
    },
  ],
  MIL06: [
    {
      version: "v0.9.0",
      at: "20 Dec 2026, 09:22 EAT",
      actor: "ED-01 (content editor)",
      state: "locked",
      note: "Locked pending clinical sign-off — publishable: false (content gate).",
    },
  ],
  HUSB01: [
    {
      version: "v0.9.0",
      at: "27 Dec 2026, 11:26 EAT",
      actor: "ED-01 (content editor)",
      state: "draft",
      note: "First authoring draft — placeholder assets.",
    },
  ],
  PBW01: [
    {
      version: "v0.9.0",
      at: "27 Dec 2026, 15:58 EAT",
      actor: "ED-01 (content editor)",
      state: "draft",
      note: "Month-1 draft — Samburu translations pending linguistic review.",
    },
  ],
};

export function releaseEventsForModule(moduleId: string): ModuleReleaseEvent[] {
  return RELEASE_HISTORY[moduleId] ?? [];
}

/* ------------------------------------------------------------------ */
/* Shared helpers                                                       */
/* ------------------------------------------------------------------ */

export const CONTENT_AS_OF = "28 Dec 2026, 14:30 EAT";

export function moduleStatusMeta(
  status: ModuleStatus,
): { label: string; tone: "teal" | "amber" | "rose" | "gray" } {
  switch (status) {
    case "published":
      return { label: "Published", tone: "teal" };
    case "in_review":
      return { label: "In review", tone: "amber" };
    case "draft":
      return { label: "Draft", tone: "gray" };
    case "locked":
      return { label: "Locked", tone: "rose" };
  }
}

export function rightsMeta(rights: RightsStatus): { label: string; tone: "mint" | "amber" | "rose" } {
  switch (rights) {
    case "cleared":
      return { label: "Cleared", tone: "mint" };
    case "pending":
      return { label: "Pending", tone: "amber" };
    case "restricted":
      return { label: "Restricted", tone: "rose" };
  }
}

export function assetStateMeta(state: AssetState): { label: string; tone: "teal" | "amber" | "gray" } {
  switch (state) {
    case "ready":
      return { label: "Ready", tone: "teal" };
    case "in_review":
      return { label: "In review", tone: "amber" };
    case "placeholder":
      return { label: "Placeholder", tone: "gray" };
  }
}

export function translationMeta(state: TranslationState): {
  label: string;
  tone: "mint" | "amber" | "rose";
} {
  switch (state) {
    case "approved":
      return { label: "Approved", tone: "mint" };
    case "pending":
      return { label: "Pending review", tone: "amber" };
    case "missing":
      return { label: "Missing", tone: "rose" };
  }
}

/** "MIL / Module 1" style label used in walkthrough breadcrumbs. */
export function moduleContextLabel(module: Module): string {
  const pathway = getPathway(module.pathwayId);
  const audienceTab = pathway?.tab ?? module.id.slice(0, 3);
  return audienceTab + " / Module " + module.sequence;
}
