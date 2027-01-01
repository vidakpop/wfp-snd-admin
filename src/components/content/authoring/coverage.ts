/**
 * Plain-language completion for the authoring workspace. Coverage comes
 * from the server (computed on read, never stored); these helpers turn
 * it into prose a non-technical staff member reads at a glance:
 *
 *   screen 4 of 9 - Story - 1 of 2 required uploads missing
 *   Missing: Swahili audio for Story
 *
 * Game decks are excluded from upload counts: they are authored on the
 * game authoring page, never uploaded here, so counting them would make
 * every screen look eternally incomplete.
 */
import type {
  AssetLanguage,
  GameDeck,
  ModuleScreenBlock,
  ScreenSlot,
} from "@/lib/api";

/** Upload slots only - game_ref slots are authored, not uploaded. */
export function uploadSlots(block: ModuleScreenBlock): ScreenSlot[] {
  return block.slots.filter((s) => s.type !== "game_ref");
}

/** What kind of screen this is, in plain words for rail dots and panel
 * headers: a screen that consumes uploads, a group-game screen whose
 * deck is authored on the game page, or a facilitation-only screen that
 * runs from the session script with no media at all. */
export type ScreenKind = "uploads" | "game" | "facilitation";

export function screenKind(block: ModuleScreenBlock): ScreenKind {
  if (block.slots.some((s) => s.type === "game_ref")) return "game";
  if (block.slots.length === 0) return "facilitation";
  return "uploads";
}

/** Every media key a game deck plays or shows: the spoken instruction,
 * each card's picture and audio, and each answer option's media. */
export function deckAssetKeys(deck: GameDeck): string[] {
  return [
    deck.instruction_audio_asset_key,
    ...deck.cards.flatMap((card) => [
      card.image_asset_key,
      card.question_audio_asset_key,
      card.explanation_audio_asset_key,
      ...(card.choices ?? []).flatMap((choice) => [
        choice.image_asset_key,
        choice.outcome_asset_key,
        choice.outcome_audio_asset_key,
      ]),
    ]),
  ].filter((key): key is string => Boolean(key));
}

/** Every asset key this module uses: its screens' slots (and their
 * children) plus all of its game decks, paused ones included. Anything
 * outside this set is unused and may be offered for removal, so a source
 * of keys missing here means live content offered for deletion. */
export function consumedAssetKeys(
  blocks: ModuleScreenBlock[],
  decks: GameDeck[],
): Set<string> {
  const keys = new Set<string>(decks.flatMap(deckAssetKeys));
  for (const block of blocks) {
    for (const slot of block.slots) {
      if (slot.expected_key !== null) keys.add(slot.expected_key);
      for (const child of childSlots(slot)) {
        if (child.expected_key !== null) keys.add(child.expected_key);
      }
    }
  }
  return keys;
}

/** The programme's governed media languages. This set mirrors the
 * backend's closed upload literal (samburu | sw | en) and its seeded
 * language catalogue - the two must move together when a language is
 * added. Samburu is the field voice, Swahili the approved secondary,
 * English serves review, the facilitator guide and partner QA. */
export const GOV_LANGUAGES: { code: AssetLanguage; label: string }[] = [
  { code: "samburu", label: "Samburu" },
  { code: "sw", label: "Swahili" },
  { code: "en", label: "English" },
];

export type GovLanguage = { code: AssetLanguage; label: string };

export function slotFilled(slot: ScreenSlot, lang: string): boolean {
  return slot.coverage.some((c) => c.language === lang);
}

export function childSlots(slot: ScreenSlot): ScreenSlot[] {
  return slot.children ?? [];
}

export interface ScreenCompletion {
  /** Required uploads filled / total across governance languages. */
  filled: number;
  total: number;
  /** Plain-language missing items, e.g. "Swahili audio for Story". */
  missing: string[];
  /** Optional attachments (transcripts, captions) filled / total. */
  optionalFilled: number;
  optionalTotal: number;
  /** True when every required upload exists in every governance language. */
  complete: boolean;
}

export function screenCompletion(
  block: ModuleScreenBlock,
  languages: GovLanguage[],
): ScreenCompletion {
  const filled: string[] = [];
  const missing: string[] = [];
  let total = 0;
  let optionalFilled = 0;
  let optionalTotal = 0;

  for (const slot of uploadSlots(block)) {
    for (const lang of languages) {
      if (slot.required) {
        total += 1;
        if (slotFilled(slot, lang.code)) {
          filled.push(`${lang.code}:${slot.field}`);
        } else {
          missing.push(`${lang.label} ${slotLabel(slot)}`);
        }
      }
    }
    for (const child of childSlots(slot)) {
      for (const lang of languages) {
        optionalTotal += 1;
        if (slotFilled(child, lang.code)) optionalFilled += 1;
      }
    }
  }
  return {
    filled: filled.length,
    total,
    missing,
    optionalFilled,
    optionalTotal,
    complete: total > 0 && filled.length === total,
  };
}

/** "Story" from "Block 4: Story" - the plain name of the screen. */
export function screenShortLabel(block: ModuleScreenBlock): string {
  const after = block.label_en.split(":").pop()?.trim();
  return after && after.length > 0 ? after : block.label_en;
}

/** "audio for Story" style suffix for missing-item prose. */
function slotLabel(slot: ScreenSlot): string {
  const base = slot.label
    .toLowerCase()
    .replace(/^the /, "")
    .replace(/\.$/, "");
  return `${base}`;
}

export function moduleCompletion(
  blocks: ModuleScreenBlock[],
  languages: GovLanguage[],
): {
  filled: number;
  total: number;
  /** How many of the module's screens consume uploads at all. */
  uploadScreens: number;
  /** Upload screens still missing at least one required file. */
  missingScreens: number;
} {
  let filled = 0;
  let total = 0;
  let uploadScreens = 0;
  let missingScreens = 0;
  for (const block of blocks) {
    const c = screenCompletion(block, languages);
    filled += c.filled;
    total += c.total;
    if (c.total > 0) {
      uploadScreens += 1;
      if (!c.complete) missingScreens += 1;
    }
  }
  return { filled, total, uploadScreens, missingScreens };
}

/** Destination copy: WHERE this upload lands, in plain words. */
export function slotDestination(slot: ScreenSlot, screenName: string): string {
  switch (slot.type) {
    case "video":
      return `Plays on the tablet during "${screenName}". The facilitator taps play; without it the screen cannot run its story.`;
    case "audio":
      return `The tablet's speaker button plays this recording on "${screenName}" to guide the facilitator.`;
    case "image":
      return `Shows on the tablet on "${screenName}".`;
    case "document":
      return `Reads alongside the media on "${screenName}" - the tablet shows it as supporting text.`;
    default:
      return `Fills "${screenName}" on the tablet.`;
  }
}

/** Screen destination prose for the panel header. */
export function screenDestination(block: ModuleScreenBlock): string {
  if (block.block_type === "module_card") {
    return "Lands on: the tablet's course map - the card the facilitator taps to choose this module.";
  }
  return `Lands on: the facilitator's tablet, screen ${block.block_order} of the session - "${screenShortLabel(block)}".`;
}
