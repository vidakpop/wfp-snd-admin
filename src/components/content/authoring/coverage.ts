/**
 * The programme's languages, and which uploads a module actually uses.
 */
import type { AssetLanguage, GameDeck, ModuleScreenBlock } from "@/lib/api";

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

/** What groups hear in the field. English is for review, so a missing
 * English file is not a gap. */
export const FIELD_LANGUAGES = GOV_LANGUAGES.filter((l) => l.code !== "en");

export type GovLanguage = { code: AssetLanguage; label: string };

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
      for (const child of (slot.children ?? [])) {
        if (child.expected_key !== null) keys.add(child.expected_key);
      }
    }
  }
  return keys;
}
