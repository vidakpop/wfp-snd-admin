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
import type { AssetLanguage, ModuleScreenBlock, ScreenSlot } from "@/lib/api";

/** Upload slots only - game_ref slots are authored, not uploaded. */
export function uploadSlots(block: ModuleScreenBlock): ScreenSlot[] {
  return block.slots.filter((s) => s.type !== "game_ref");
}

/** The programme's narration languages. This set mirrors the backend's
 * closed upload literal (samburu | sw) and its seeded language
 * catalogue - the two must move together when a language is added. */
export const GOV_LANGUAGES: { code: AssetLanguage; label: string }[] = [
  { code: "samburu", label: "Samburu" },
  { code: "sw", label: "Swahili" },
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
): { filled: number; total: number; missingScreens: number } {
  let filled = 0;
  let total = 0;
  let missingScreens = 0;
  for (const block of blocks) {
    const c = screenCompletion(block, languages);
    filled += c.filled;
    total += c.total;
    if (!c.complete) missingScreens += 1;
  }
  return { filled, total, missingScreens };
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
