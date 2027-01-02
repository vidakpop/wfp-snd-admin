"use client";

/**
 * Everything the selected screen needs, in the order the tablet uses it, in
 * one language at a time.
 */
import { Fragment } from "react";
import type {
  AssetLanguage,
  GameDeck,
  ModuleGameOut,
  ModuleScreenBlock,
  ScreenSlot,
} from "@/lib/api";
import { DeckEditor } from "./DeckEditor";
import { FileField } from "./media";
import { QuestionRecordings } from "./QuestionRecordings";
import { TextField, useSavedText } from "./TextField";
import { hasSpokenQuestions, slotFieldId, type FilesByKey } from "./readiness";

/** What the slot is, in words that do not need the registry's. */
function slotWords(slot: ScreenSlot, recap: boolean): { label: string; hint?: string } {
  if (slot.field === "prompts") {
    return {
      label: "Questions to ask",
      hint: recap
        ? "One per line. The first line is the recap, shown above the questions."
        : "One per line.",
    };
  }
  return { label: slot.label.replace(/\s*\(.*\)$/, "") };
}

function SavedText({
  slot,
  blockId,
  recap,
  ...rest
}: {
  slot: ScreenSlot;
  blockId: string;
  recap: boolean;
  moduleCode: string;
  language: AssetLanguage;
  files: FilesByKey;
  canWrite: boolean;
  onDraft?: (text: string | null) => void;
  onDirty: (id: string, dirty: boolean) => void;
  onChanged: () => void;
}) {
  const file = slot.expected_key
    ? rest.files.get(slot.expected_key)?.get(rest.language)
    : undefined;
  const saved = useSavedText(
    rest.moduleCode,
    slot.expected_key,
    rest.language,
    file !== undefined,
    file?.sha256 ?? "",
  );
  const words = slotWords(slot, recap);
  return (
    <TextField
      id={slotFieldId(blockId, slot.field)}
      moduleCode={rest.moduleCode}
      slot={slot}
      label={words.label}
      hint={words.hint}
      language={rest.language}
      saved={saved.text}
      failure={saved.failure}
      blocked={saved.blocked}
      canWrite={rest.canWrite}
      onDraft={rest.onDraft}
      onDirty={rest.onDirty}
      onSaved={rest.onChanged}
    />
  );
}

export function ScreenFields({
  moduleCode,
  block,
  language,
  files,
  canWrite,
  onPromptDraft,
  onDirty,
  onChanged,
  game,
}: {
  moduleCode: string;
  block: ModuleScreenBlock;
  language: AssetLanguage;
  files: FilesByKey;
  canWrite: boolean;
  onPromptDraft: (text: string | null) => void;
  onDirty: (id: string, dirty: boolean) => void;
  onChanged: () => void;
  game: {
    current: ModuleGameOut | null;
    all: ModuleGameOut[];
    sharedWith: string[];
    boundTo: string[];
    deck: GameDeck | null;
    dirty: boolean;
    cardIndex: number | null;
    onDeck: (next: GameDeck | null) => void;
    onDeckSaved: () => void;
    onPickCard: (index: number | null) => void;
  };
}) {
  const recap = block.block_type === "recap";
  // Pictures and video first, then the words, then recordings; the game last.
  const order: Record<ScreenSlot["type"], number> = {
    image: 0,
    video: 1,
    document: 2,
    audio: 3,
    game_ref: 4,
  };
  const gameFirst = block.block_type === "promise_close";
  const slots = [...block.slots].sort((a, b) => {
    const rank = (s: ScreenSlot) =>
      gameFirst && s.type === "game_ref" ? -1 : order[s.type];
    return rank(a) - rank(b) || a.order - b.order;
  });
  const text = { moduleCode, language, files, canWrite, onDirty, onChanged, recap, blockId: block.block_id };

  if (slots.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nothing to add. This screen is built into the tablet.
      </p>
    );
  }
  return (
    <div className="space-y-6">
      {slots.map((slot) => {
        if (slot.type === "game_ref") {
          return (
            <DeckEditor
              key={slot.field}
              moduleCode={moduleCode}
              block={block}
              game={game.current}
              games={game.all}
              sharedWith={game.sharedWith}
              boundTo={game.boundTo}
              deck={game.deck}
              dirty={game.dirty}
              cardIndex={game.cardIndex}
              files={files}
              language={language}
              canWrite={canWrite}
              onDeck={game.onDeck}
              onDeckSaved={game.onDeckSaved}
              onPickCard={game.onPickCard}
              onChanged={onChanged}
            />
          );
        }
        if (slot.type === "document") {
          const spoken = slot.field === "prompts" && hasSpokenQuestions(block);
          return (
            <Fragment key={`${slot.field}-${language}`}>
              <SavedText
                slot={slot}
                {...text}
                onDraft={slot.field === "prompts" ? onPromptDraft : undefined}
              />
              {spoken && slot.expected_key !== null ? (
                <QuestionRecordings
                  moduleCode={moduleCode}
                  blockId={block.block_id}
                  promptKey={slot.expected_key}
                  recap={recap}
                  language={language}
                  files={files}
                  canWrite={canWrite}
                  onChanged={onChanged}
                />
              ) : null}
            </Fragment>
          );
        }
        if (slot.expected_key === null) return null;
        const extras = slot.children ?? [];
        return (
          <FileField
            key={slot.field}
            id={slotFieldId(block.block_id, slot.field)}
            label={slotWords(slot, recap).label}
            kind={slot.type}
            target={{ moduleCode, assetKey: slot.expected_key }}
            files={files}
            language={language}
            required={slot.required}
            canWrite={canWrite}
            onUploaded={onChanged}
          >
            {extras.length > 0 ? (
              <details className="mt-2">
                <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">
                  {extras.map((e) => e.label.replace(/\s*\(.*\)$/, "")).join(" and ")} (optional)
                </summary>
                <div className="mt-2 space-y-4 border-l-2 border-border pl-3">
                  {extras.map((child) => (
                    <SavedText key={`${child.field}-${language}`} slot={child} {...text} />
                  ))}
                </div>
              </details>
            ) : null}
          </FileField>
        );
      })}
    </div>
  );
}
