/**
 * What a module still needs, worked out from its screens, its game decks and
 * its uploaded files. One source for the screen list, the header count and
 * the publish check, so the three can never disagree.
 *
 * Two kinds of gap:
 *   tablet    the tablet cannot show this item, so it uses the version built
 *             into the app. For a game, ONE missing file drops the whole deck.
 *   language  the item works, but not yet in both Samburu and Swahili.
 */
import type {
  DeckCard,
  GameCode,
  GameDeck,
  ModuleAsset,
  ModuleGameOut,
  ModuleScreenBlock,
  ScreenSlot,
} from "@/lib/api";
import { FIELD_LANGUAGES } from "./coverage";

export type ItemState = "ready" | "partial" | "missing";

export interface Issue {
  level: "tablet" | "language";
  blockId: string;
  /** DOM id of the field that fixes it. */
  fieldId: string;
  /** Game issues: the card to open. */
  cardIndex?: number;
  text: string;
}

export interface ScreenReadiness {
  ready: number;
  total: number;
  issues: Issue[];
}

export type FilesByKey = Map<string, Map<string, ModuleAsset>>;

/** asset_key -> language -> file. */
export function indexFiles(assets: ModuleAsset[]): FilesByKey {
  const files: FilesByKey = new Map();
  for (const asset of assets) {
    const byLanguage = files.get(asset.asset_key) ?? new Map<string, ModuleAsset>();
    byLanguage.set(asset.language, asset);
    files.set(asset.asset_key, byLanguage);
  }
  return files;
}

/** The order the tablet picks a language in when a file exists in several. */
const TABLET_ORDER = ["samburu", "sw", "en"];

/** The file to show for a language, or the one the tablet would use instead. */
export function fileFor(
  files: FilesByKey,
  key: string | null | undefined,
  language: string,
): ModuleAsset | null {
  const byLanguage = key ? files.get(key) : undefined;
  if (!byLanguage) return null;
  for (const code of [language, ...TABLET_ORDER]) {
    const file = byLanguage.get(code);
    if (file) return file;
  }
  return byLanguage.values().next().value ?? null;
}

export function keyState(
  files: FilesByKey,
  key: string | null | undefined,
  kind: "image" | "other",
): ItemState {
  const byLanguage = key ? files.get(key) : undefined;
  if (!byLanguage || byLanguage.size === 0) return "missing";
  // Pictures do not translate: one file serves every language.
  if (kind === "image") return "ready";
  return FIELD_LANGUAGES.every((l) => byLanguage.has(l.code)) ? "ready" : "partial";
}

const missingLanguages = (files: FilesByKey, key: string) =>
  FIELD_LANGUAGES.filter((l) => !files.get(key)?.has(l.code))
    .map((l) => l.label)
    .join(" and ");

/* ---------------------------------------------------------- questions --- */

/** One question per line, as the tablet reads them. */
export const splitLines = (text: string) =>
  text.split("\n").map((l) => l.trim()).filter(Boolean);

/** The screens whose questions the group can tap to hear. A story's
 * questions are only in the facilitator's guide, so they have no button. */
const SPOKEN_QUESTIONS = new Set(["icebreaker", "recap", "discuss", "reflect"]);
export const hasSpokenQuestions = (block: ModuleScreenBlock) =>
  SPOKEN_QUESTIONS.has(block.block_type);

const keyPart = (blockId: string) => blockId.replace(/-/g, "_");

/** Where a question's recording is stored. The tablet builds the same key
 * (questionAudioKey in its moduleAsset.ts): change both or neither. */
export const questionAudioKey = (blockId: string, number: number) =>
  `question_${number}_audio_${keyPart(blockId)}`;

/** The highest question number with a recording in this language. */
export function recordedQuestions(files: FilesByKey, blockId: string, language: string): number {
  let highest = 0;
  for (const [key, byLanguage] of files) {
    const number = Number(/^question_(\d+)_audio_/.exec(key)?.[1] ?? 0);
    if (number > highest && key === questionAudioKey(blockId, number) && byLanguage.has(language)) {
      highest = number;
    }
  }
  return highest;
}

/** A recording that belongs to a screen still in the module. */
export function isQuestionAudio(key: string, blocks: ModuleScreenBlock[]): boolean {
  const part = /^question_\d+_audio_(.+)$/.exec(key)?.[1];
  return part !== undefined && blocks.some((b) => hasSpokenQuestions(b) && keyPart(b.block_id) === part);
}

/* ------------------------------------------------------------- fields --- */

export const slotFieldId = (blockId: string, field: string) =>
  `field-${blockId}-${field}`;
export const gameFieldId = (blockId: string) => `field-${blockId}-game`;

export interface CardFile {
  name: string;
  key: string;
  kind: "image" | "audio";
  fieldId: string;
}

/** Every file one card refers to, named the way the editor names it. */
export function cardFiles(card: DeckCard, index: number): CardFile[] {
  const id = (field: string) => `card-${index}-${field}`;
  const files: (CardFile | null)[] = [
    card.image_asset_key
      ? { name: "Picture", key: card.image_asset_key, kind: "image", fieldId: id("image") }
      : null,
    card.question_audio_asset_key
      ? {
          name: "Question recording",
          key: card.question_audio_asset_key,
          kind: "audio",
          fieldId: id("question"),
        }
      : null,
    card.explanation_audio_asset_key
      ? {
          name: "Answer recording",
          key: card.explanation_audio_asset_key,
          kind: "audio",
          fieldId: id("answer"),
        }
      : null,
  ];
  (card.choices ?? []).forEach((choice, c) => {
    const choiceId = (field: string) => id(`choice-${c}-${field}`);
    if (choice.image_asset_key) {
      files.push({
        name: `Choice ${c + 1} picture`,
        key: choice.image_asset_key,
        kind: "image",
        fieldId: choiceId("image"),
      });
    }
    if (choice.outcome_asset_key) {
      files.push({
        name: `Choice ${c + 1} result picture`,
        key: choice.outcome_asset_key,
        kind: "image",
        fieldId: choiceId("outcome"),
      });
    }
    if (choice.outcome_audio_asset_key) {
      files.push({
        name: `Choice ${c + 1} result recording`,
        key: choice.outcome_audio_asset_key,
        kind: "audio",
        fieldId: choiceId("outcome-audio"),
      });
    }
  });
  return files.filter((f): f is CardFile => f !== null);
}

export const needsChoices = (code: GameCode) => code === "G02" || code === "G04";

export const cardName = (card: DeckCard, index: number) =>
  card.label?.trim() || card.prompt_text_en?.trim() || `Card ${index + 1}`;

/* ------------------------------------------------------------ screens --- */

const gameSlot = (block: ModuleScreenBlock): ScreenSlot | undefined =>
  block.slots.find((s) => s.type === "game_ref");

export function deckIssues(
  blockId: string,
  game: ModuleGameOut,
  deck: GameDeck,
  files: FilesByKey,
): { ready: number; total: number; issues: Issue[] } {
  const issues: Issue[] = [];
  let ready = 0;
  let total = 0;
  if (!game.active) {
    total += 1;
    issues.push({
      level: "tablet",
      blockId,
      fieldId: gameFieldId(blockId),
      text: `${game.game_label} is paused, so it will not be published`,
    });
  }
  if (deck.cards.length === 0) {
    issues.push({
      level: "tablet",
      blockId,
      fieldId: gameFieldId(blockId),
      text: `${game.game_label} has no cards`,
    });
    return { ready, total: total + 1, issues };
  }
  deck.cards.forEach((card, cardIndex) => {
    const name = cardName(card, cardIndex);
    for (const file of cardFiles(card, cardIndex)) {
      total += 1;
      const state = keyState(files, file.key, file.kind === "image" ? "image" : "other");
      if (state === "ready") {
        ready += 1;
        continue;
      }
      issues.push({
        level: state === "missing" ? "tablet" : "language",
        blockId,
        cardIndex,
        fieldId: file.fieldId,
        text:
          state === "missing"
            ? `${name}: ${file.name.toLowerCase()} has no file`
            : `${name}: ${file.name.toLowerCase()} needs ${missingLanguages(files, file.key)}`,
      });
    }
    if (needsChoices(game.game_code) && (card.choices ?? []).length === 0) {
      total += 1;
      issues.push({
        level: "tablet",
        blockId,
        cardIndex,
        fieldId: `card-${cardIndex}-choices`,
        text: `${name}: no choices to pick from`,
      });
    }
  });
  return { ready, total, issues };
}

export function screenReadiness(
  block: ModuleScreenBlock,
  games: ModuleGameOut[],
  files: FilesByKey,
): ScreenReadiness {
  const issues: Issue[] = [];
  let ready = 0;
  let total = 0;

  for (const slot of block.slots) {
    if (slot.type === "game_ref" || !slot.required) continue;
    total += 1;
    const state = keyState(
      files,
      slot.expected_key,
      slot.type === "image" ? "image" : "other",
    );
    if (state === "ready") {
      ready += 1;
      continue;
    }
    issues.push({
      level: state === "missing" ? "tablet" : "language",
      blockId: block.block_id,
      fieldId: slotFieldId(block.block_id, slot.field),
      text:
        state === "missing"
          ? `${slot.label} has no file`
          : `${slot.label} needs ${missingLanguages(files, slot.expected_key ?? "")}`,
    });
  }

  const slot = gameSlot(block);
  if (slot) {
    const game = games.find((g) => g.game_code === slot.game_code);
    if (!game) {
      total += 1;
      issues.push({
        level: "tablet",
        blockId: block.block_id,
        fieldId: gameFieldId(block.block_id),
        text: "No game chosen",
      });
    } else {
      const deck = deckIssues(block.block_id, game, game.deck, files);
      ready += deck.ready;
      total += deck.total;
      issues.push(...deck.issues);
    }
  }
  return { ready, total, issues };
}

export function moduleReadiness(
  blocks: ModuleScreenBlock[],
  games: ModuleGameOut[],
  files: FilesByKey,
): { byScreen: Map<string, ScreenReadiness>; ready: number; total: number; issues: Issue[] } {
  const byScreen = new Map(
    blocks.map((b) => [b.block_id, screenReadiness(b, games, files)]),
  );
  // Two screens can run the same deck. The module counts it once.
  const counted = new Set<string>();
  const all = blocks.map((b) => {
    const code = gameSlot(b)?.game_code;
    const repeat = code != null && counted.has(code);
    if (code != null) counted.add(code);
    return repeat
      ? screenReadiness({ ...b, slots: b.slots.filter((s) => s.type !== "game_ref") }, games, files)
      : byScreen.get(b.block_id)!;
  });
  return {
    byScreen,
    ready: all.reduce((n, s) => n + s.ready, 0),
    total: all.reduce((n, s) => n + s.total, 0),
    issues: all.flatMap((s) => s.issues),
  };
}

/** What each kind of screen is for, in the facilitator's terms. */
const PURPOSE: Record<string, string> = {
  module_card: "The module's picture and title on the course map.",
  welcome: "Greets the group and opens the session.",
  house_rules: "The six ground rules, as pictures.",
  icebreaker: "A short warm-up before the story.",
  recap: "Brings back what the group agreed last time.",
  story: "The story video the group watches together.",
  learning_content: "The facilitator walks through the cards before the group plays.",
  discuss: "Questions the facilitator asks the group.",
  reflect: "Questions that link the story to home.",
  game: "The group passes the tablet and plays.",
  promise_close: "Each family chooses what to try, then the jingle, thanks and checklist.",
};

export const screenPurpose = (block: ModuleScreenBlock) =>
  PURPOSE[block.block_type] ?? "";

/** Names a person can tell apart: the "Block 5:" numbering goes, and
 * screens that share a name are numbered. */
export function screenNames(blocks: ModuleScreenBlock[]): Map<string, string> {
  const plain = (b: ModuleScreenBlock) =>
    b.block_type === "module_card"
      ? "Course map card"
      : b.label_en.replace(/^Block\s+\w+:\s*/i, "").trim() || b.label_en;
  const counts = new Map<string, number>();
  for (const b of blocks) counts.set(plain(b), (counts.get(plain(b)) ?? 0) + 1);
  const seen = new Map<string, number>();
  return new Map(
    blocks.map((b) => {
      const name = plain(b);
      if ((counts.get(name) ?? 0) < 2) return [b.block_id, name];
      const n = (seen.get(name) ?? 0) + 1;
      seen.set(name, n);
      return [b.block_id, `${name} ${n}`];
    }),
  );
}
