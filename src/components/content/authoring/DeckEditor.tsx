"use client";

/**
 * The game on a screen: which game it runs, and its cards, edited one at a
 * time beside the tablet preview. Codes and file names are made for the
 * author; they only name things people can see or hear.
 */
import { useState } from "react";
import { ArrowLeft, ArrowRight, Plus, Trash2 } from "lucide-react";
import {
  GAME_CODES,
  GAME_LABELS,
  addModuleGame,
  deleteModuleGame,
  patchModuleGame,
  patchModuleScreen,
  type AgeBand,
  type AssetLanguage,
  type DeckCard,
  type DeckChoice,
  type GameCode,
  type GameDeck,
  type GameMode,
  type ModuleAsset,
  type ModuleGameOut,
  type ModuleScreenBlock,
} from "@/lib/api";
import { Button, ConfirmDialog } from "@/components/ui";
import { notify } from "@/lib/notify";
import { textareaCls } from "./TextField";
import { FileField, FileImage } from "./media";
import {
  cardFiles,
  cardName,
  fileFor,
  gameFieldId,
  keyState,
  needsChoices,
  type FilesByKey,
} from "./readiness";

export const inputCls =
  "h-9 w-full rounded-lg border border-input bg-card px-2.5 text-sm text-foreground placeholder:text-muted-foreground/80 focus-visible:border-primary disabled:bg-secondary/40";

const MODES: Record<GameCode, { value: GameMode; label: string }[]> = {
  G01: [
    { value: "flip_and_discover", label: "Flip and discover" },
    { value: "multiple_valid_no_correct", label: "Several good answers" },
  ],
  G02: [{ value: "choose_outcome", label: "Choose what happens next" }],
  G03: [
    { value: "classify_one_by_one", label: "Sort foods one by one" },
    { value: "build_plate", label: "Build a healthy plate" },
  ],
  G04: [{ value: "multi_select_helpers", label: "Pick everyone who can help" }],
  G05: [{ value: "promise", label: "Family promise" }],
};

const BUCKETS = [
  { value: "GO", label: "Go" },
  { value: "GROW", label: "Grow" },
  { value: "GLOW", label: "Glow" },
] as const;

/** Family Promise always allows skipping and never records who chose what;
 * the server refuses it otherwise. */
const emptyDeck = (code: GameCode): GameDeck => ({
  mode: MODES[code][0]!.value,
  skip_allowed: code === "G05",
  aggregate_only: code === "G05",
  categories: code === "G03" ? BUCKETS.map((b) => b.value) : [],
  cards: [],
});

/** First free name in a numbered series, so a deleted card's code is never
 * handed to a second live card. */
function freeName(prefix: string, taken: string[]): string {
  for (let n = 1; ; n += 1) {
    const name = `${prefix}_${String(n).padStart(2, "0")}`;
    if (!taken.includes(name)) return name;
  }
}

const orNull = (v: string | null | undefined) => v?.trim() || null;

/** The deck as the server stores it. Starts from the whole deck, so a field
 * this editor does not show is kept, never erased. */
export const cleanDeck = (deck: GameDeck): GameDeck => ({
  ...deck,
  question_en: orNull(deck.question_en),
  instruction_en: orNull(deck.instruction_en),
  categories: deck.categories.map((c) => c.trim()).filter(Boolean),
  cards: deck.cards.map((card, order) => ({
    ...card,
    order,
    label: orNull(card.label),
    image_asset_key: orNull(card.image_asset_key),
    question_audio_asset_key: orNull(card.question_audio_asset_key),
    explanation_audio_asset_key: orNull(card.explanation_audio_asset_key),
    prompt_text_en: orNull(card.prompt_text_en),
    action_code: orNull(card.action_code),
    answer_items_en: (card.answer_items_en ?? []).map((a) => a.trim()).filter(Boolean),
    choices: (card.choices ?? []).map((choice) => ({
      ...choice,
      option_id: choice.option_id.trim(),
    })),
  })),
});

/** A file field for a place on a card. The stored name is made on first
 * upload and the card is pointed at it. */
function CardFile({
  id,
  label,
  hint,
  kind,
  value,
  suggestedKey,
  onKey,
  shared,
}: {
  id: string;
  label: string;
  hint?: string;
  kind: "image" | "audio";
  value: string | null | undefined;
  suggestedKey: string;
  onKey: (key: string | null) => void;
  shared: {
    moduleCode: string;
    files: FilesByKey;
    language: AssetLanguage;
    canWrite: boolean;
    onUploaded: () => void;
  };
}) {
  const existing = [...shared.files.entries()].filter(
    ([, byLanguage]) => [...byLanguage.values()][0]?.asset_type === kind,
  );
  return (
    <FileField
      id={id}
      label={label}
      hint={hint}
      kind={kind}
      target={{ moduleCode: shared.moduleCode, assetKey: value || suggestedKey }}
      files={value ? shared.files : new Map<string, Map<string, ModuleAsset>>()}
      language={shared.language}
      required={Boolean(value)}
      canWrite={shared.canWrite}
      onUploaded={() => {
        if (!value) onKey(suggestedKey);
        shared.onUploaded();
      }}
    >
      {shared.canWrite && (existing.length > 0 || value) ? (
        <select
          aria-label={`${label}: use a file already uploaded`}
          value={value ?? ""}
          onChange={(e) => onKey(e.target.value || null)}
          className="mt-1.5 h-8 max-w-full rounded-lg border border-border bg-card px-2 text-sm text-muted-foreground"
        >
          <option value="">{value ? "No file" : "Or use a file already uploaded"}</option>
          {value && !shared.files.has(value) ? (
            <option value={value}>{value} (not uploaded)</option>
          ) : null}
          {existing.map(([key]) => (
            <option key={key} value={key}>
              {key}
            </option>
          ))}
        </select>
      ) : null}
    </FileField>
  );
}

function Labelled({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-foreground">{label}</span>
      {hint ? <span className="mt-0.5 block text-sm text-muted-foreground">{hint}</span> : null}
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}

const iconBtn =
  "inline-grid size-9 place-items-center rounded-lg border border-border bg-card text-foreground hover:bg-secondary/60 disabled:opacity-40";

export function DeckEditor({
  moduleCode,
  block,
  game,
  games,
  sharedWith,
  boundTo,
  deck,
  dirty,
  cardIndex,
  files,
  language,
  canWrite,
  onDeck,
  onDeckSaved,
  onPickCard,
  onChanged,
}: {
  moduleCode: string;
  block: ModuleScreenBlock;
  /** The game this screen runs, null when none is chosen. */
  game: ModuleGameOut | null;
  games: ModuleGameOut[];
  /** Names of the other screens that run this same deck. */
  sharedWith: string[];
  /** Every screen that runs this deck, this one included. */
  boundTo: string[];
  /** The deck being edited, unsaved changes included. */
  deck: GameDeck | null;
  dirty: boolean;
  cardIndex: number | null;
  files: FilesByKey;
  language: AssetLanguage;
  canWrite: boolean;
  /** null drops the unsaved changes. */
  onDeck: (next: GameDeck | null) => void;
  onDeckSaved: () => void;
  onPickCard: (index: number | null) => void;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);
  const isPromise = block.block_type === "promise_close";
  const choosable = GAME_CODES.filter((code) => (code === "G05") === isPromise);
  const readOnly = !canWrite || busy;

  const act = async (
    labels: { loading: string; success: string; error: string },
    action: () => Promise<unknown>,
  ) => {
    setBusy(true);
    const ok = await notify.run(labels, action);
    setBusy(false);
    if (ok) onChanged();
    return ok;
  };

  const choose = (code: GameCode | null) =>
    act(
      {
        loading: "Changing the game…",
        success: code ? `This screen now runs ${GAME_LABELS[code]}` : "Game removed from this screen",
        error: "The game was not changed",
      },
      async () => {
        if (code && !games.some((g) => g.game_code === code)) {
          await addModuleGame(moduleCode, {
            game_code: code,
            deck: emptyDeck(code),
            order_in_module: Math.max(0, ...games.map((g) => g.order_in_module)) + 1,
            active: true,
          });
        }
        await patchModuleScreen(moduleCode, block.block_id, { game_code: code });
      },
    ).then((ok) => {
      if (ok) onPickCard(null);
    });

  const picker = (
    <div id={gameFieldId(block.block_id)} tabIndex={-1} className="scroll-mt-24 outline-none">
      <Labelled
        label="Game on this screen"
        hint={
          sharedWith.length > 0
            ? `${sharedWith.join(" and ")} uses these cards too. Changes here appear there.`
            : undefined
        }
      >
        <select
          value={game?.game_code ?? ""}
          disabled={readOnly || dirty}
          onChange={(e) => void choose((e.target.value || null) as GameCode | null)}
          className={inputCls}
        >
          <option value="">None chosen</option>
          {choosable.map((code) => {
            const mapped = games.find((g) => g.game_code === code);
            return (
              <option key={code} value={code}>
                {GAME_LABELS[code]}
                {mapped
                  ? `, ${mapped.deck.cards.length} card${mapped.deck.cards.length === 1 ? "" : "s"}`
                  : ", start new"}
              </option>
            );
          })}
        </select>
      </Labelled>
    </div>
  );

  if (!game || !deck) return picker;

  const edit = (fn: (draft: GameDeck) => void) => {
    const next = structuredClone(deck);
    fn(next);
    onDeck(next);
  };
  const editCard = (fn: (card: DeckCard) => void) =>
    edit((d) => {
      const card = cardIndex === null ? undefined : d.cards[cardIndex];
      if (card) fn(card);
    });
  const editChoice = (index: number, fn: (choice: DeckChoice) => void) =>
    editCard((card) => {
      const choice = card.choices?.[index];
      if (choice) fn(choice);
    });

  const addCard = () => {
    edit((d) =>
      d.cards.push({ key: freeName("card", d.cards.map((c) => c.key)), label: "" }),
    );
    onPickCard(deck.cards.length);
  };
  const moveCard = (from: number, to: number) => {
    edit((d) => {
      const [moved] = d.cards.splice(from, 1);
      if (moved) d.cards.splice(to, 0, moved);
    });
    onPickCard(to);
  };
  const removeCard = (index: number) => {
    const before = deck;
    edit((d) => d.cards.splice(index, 1));
    onPickCard(null);
    notify.success(`${cardName(before.cards[index]!, index)} removed`, {
      description: "Save the cards to keep this change.",
      action: { label: "Undo", onClick: () => onDeck(before) },
    });
  };

  const unnamedChoice = deck.cards.some((c) =>
    (c.choices ?? []).some((choice) => choice.option_id.trim() === ""),
  );
  const save = () =>
    act(
      {
        loading: "Saving the cards…",
        success: "Cards saved",
        error: "The cards were not saved",
      },
      () => patchModuleGame(moduleCode, game.id, { deck: cleanDeck(deck) }),
    ).then((ok) => {
      if (ok) onDeckSaved();
    });

  const setActive = (active: boolean) =>
    act(
      {
        loading: active ? "Turning the game on…" : "Pausing the game…",
        success: active ? `${game.game_label} is on` : `${game.game_label} is paused`,
        error: "The game was not changed",
      },
      () => patchModuleGame(moduleCode, game.id, { active }),
    );

  const code = game.game_code;
  const card = cardIndex === null ? undefined : deck.cards[cardIndex];
  const shared = { moduleCode, files, language, canWrite, onUploaded: onChanged };
  const keyFor = (...parts: string[]) =>
    [moduleCode, code, ...parts]
      .join("_")
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, "_")
      .slice(0, 64);

  return (
    <div className="space-y-5">
      {picker}

      {canWrite && dirty ? (
        <div className="sticky top-2 z-10 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/40 bg-secondary px-3 py-2">
          <p className="text-sm font-medium text-secondary-foreground">
            {unnamedChoice ? "Name every choice to save" : "Cards not saved"}
          </p>
          <div className="flex gap-2">
            <Button variant="ghost" disabled={busy} onClick={() => onDeck(null)}>
              Undo changes
            </Button>
            <Button disabled={busy || unnamedChoice} onClick={() => void save()}>
              {busy ? "Saving…" : "Save cards"}
            </Button>
          </div>
        </div>
      ) : null}

      <div>
        <p className="text-sm font-medium text-foreground">Cards</p>
        <ul className="mt-1.5 grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2">
          {deck.cards.map((c, i) => {
            const states = cardFiles(c, i).map((f) =>
              keyState(files, f.key, f.kind === "image" ? "image" : "other"),
            );
            const missing = states.includes("missing");
            const partial = states.includes("partial");
            const open = i === cardIndex;
            return (
              <li key={`${c.key}-${i}`}>
                <button
                  type="button"
                  aria-pressed={open}
                  onClick={() => onPickCard(open ? null : i)}
                  className={`w-full overflow-hidden rounded-lg border text-left ${
                    open ? "border-primary ring-2 ring-primary/30" : "border-border hover:border-primary/50"
                  } bg-card`}
                >
                  <span className="block h-14 bg-secondary">
                    <FileImage asset={fileFor(files, c.image_asset_key, language)} alt="" />
                  </span>
                  <span className="block truncate px-1.5 pt-1 text-xs font-medium text-foreground">
                    {cardName(c, i)}
                  </span>
                  <span
                    className={`block px-1.5 pb-1 text-xs ${missing ? "text-warning" : "text-muted-foreground"}`}
                  >
                    {missing ? "File missing" : partial ? "Language missing" : `Card ${i + 1}`}
                  </span>
                </button>
              </li>
            );
          })}
          {canWrite ? (
            <li>
              <button
                type="button"
                onClick={addCard}
                disabled={busy}
                className="grid h-full min-h-24 w-full place-items-center rounded-lg border border-dashed border-input text-sm font-medium text-primary hover:bg-secondary/60"
              >
                <span className="flex flex-col items-center gap-1">
                  <Plus className="size-4" aria-hidden />
                  Add card
                </span>
              </button>
            </li>
          ) : null}
        </ul>
      </div>

      {card && cardIndex !== null ? (
        <div key={card.key} className="space-y-4 border-t border-border pt-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-foreground">Card {cardIndex + 1}</h3>
            {canWrite ? (
              <div className="flex gap-1.5">
                <button
                  type="button"
                  className={iconBtn}
                  aria-label="Move card earlier"
                  title="Move earlier"
                  disabled={readOnly || cardIndex === 0}
                  onClick={() => moveCard(cardIndex, cardIndex - 1)}
                >
                  <ArrowLeft className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  className={iconBtn}
                  aria-label="Move card later"
                  title="Move later"
                  disabled={readOnly || cardIndex === deck.cards.length - 1}
                  onClick={() => moveCard(cardIndex, cardIndex + 1)}
                >
                  <ArrowRight className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  className={`${iconBtn} text-destructive`}
                  aria-label="Remove card"
                  title="Remove card"
                  disabled={readOnly}
                  onClick={() => removeCard(cardIndex)}
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            ) : null}
          </div>

          <CardFile
            id={`card-${cardIndex}-image`}
            label="Picture"
            kind="image"
            value={card.image_asset_key}
            suggestedKey={keyFor(card.key, "img")}
            onKey={(key) => editCard((c) => (c.image_asset_key = key))}
            shared={shared}
          />
          <Labelled label="Name on the card">
            <input
              value={card.label ?? ""}
              disabled={readOnly}
              maxLength={120}
              onChange={(e) => editCard((c) => (c.label = e.target.value))}
              className={inputCls}
            />
          </Labelled>
          <Labelled label={code === "G05" ? "What the family will do" : "Question on the card"}>
            <input
              value={card.prompt_text_en ?? ""}
              disabled={readOnly}
              onChange={(e) => editCard((c) => (c.prompt_text_en = e.target.value))}
              className={inputCls}
            />
          </Labelled>
          <CardFile
            id={`card-${cardIndex}-question`}
            label="Question recording"
            kind="audio"
            value={card.question_audio_asset_key}
            suggestedKey={keyFor(card.key, "q")}
            onKey={(key) => editCard((c) => (c.question_audio_asset_key = key))}
            shared={shared}
          />
          {code === "G01" ? (
            <Labelled label="Answer on the back" hint="One line each. Approved programme wording only.">
              <textarea
                value={(card.answer_items_en ?? []).join("\n")}
                disabled={readOnly}
                rows={3}
                onChange={(e) => editCard((c) => (c.answer_items_en = e.target.value.split("\n")))}
                className={textareaCls}
              />
            </Labelled>
          ) : null}
          {code === "G03" ? (
            <Labelled label="Food group">
              <select
                value={card.classify_target ?? ""}
                disabled={readOnly}
                onChange={(e) =>
                  editCard((c) => (c.classify_target = (e.target.value || null) as DeckCard["classify_target"]))
                }
                className={inputCls}
              >
                <option value="">Not set</option>
                {BUCKETS.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </Labelled>
          ) : null}
          {code === "G05" ? null : (
            <CardFile
              id={`card-${cardIndex}-answer`}
              label={code === "G03" ? "Explanation recording" : "Answer recording"}
              kind="audio"
              value={card.explanation_audio_asset_key}
              suggestedKey={keyFor(card.key, "exp")}
              onKey={(key) => editCard((c) => (c.explanation_audio_asset_key = key))}
              shared={shared}
            />
          )}
          {code === "G05" ? (
            <>
              <Labelled label="Code in reports" hint="Capital letters, numbers and underscores. Keep it the same once sessions have used it.">
                <input
                  value={card.action_code ?? ""}
                  disabled={readOnly}
                  spellCheck={false}
                  placeholder="ACT_WATER"
                  onChange={(e) =>
                    editCard((c) => (c.action_code = e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, "_")))
                  }
                  className={`${inputCls} font-mono`}
                />
              </Labelled>
              <Labelled label="Child's age">
                <select
                  value={card.age_band ?? ""}
                  disabled={readOnly}
                  onChange={(e) => editCard((c) => (c.age_band = (e.target.value || null) as AgeBand | null))}
                  className={inputCls}
                >
                  <option value="">All ages</option>
                  <option value="under_6m">Under 6 months</option>
                  <option value="6_to_23m">6 to 23 months</option>
                  <option value="24m_plus">24 months and older</option>
                </select>
              </Labelled>
            </>
          ) : null}

          {needsChoices(code) ? (
            <div id={`card-${cardIndex}-choices`} tabIndex={-1} className="scroll-mt-24 space-y-4 outline-none">
              <p className="text-sm font-medium text-foreground">Choices</p>
              {(card.choices ?? []).map((choice, c) => (
                <div key={c} className="space-y-3 border-l-2 border-border pl-3">
                  <div className="flex items-end gap-2">
                    <div className="min-w-0 flex-1">
                      <Labelled label={`Choice ${c + 1} name`} hint={c === 0 ? "Shown under the picture on the tablet." : undefined}>
                        <input
                          value={choice.option_id.replace(/_/g, " ")}
                          disabled={readOnly}
                          onChange={(e) =>
                            editChoice(c, (x) => (x.option_id = e.target.value.replace(/\s/g, "_")))
                          }
                          className={inputCls}
                        />
                      </Labelled>
                    </div>
                    {canWrite ? (
                      <button
                        type="button"
                        className={`${iconBtn} text-destructive`}
                        aria-label={`Remove choice ${c + 1}`}
                        title="Remove choice"
                        disabled={readOnly}
                        onClick={() => editCard((x) => x.choices?.splice(c, 1))}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </button>
                    ) : null}
                  </div>
                  {code === "G04" ? (
                    <label className="flex items-center gap-2 text-sm text-foreground">
                      <input
                        type="checkbox"
                        checked={choice.is_valid === true}
                        disabled={readOnly}
                        onChange={(e) => editChoice(c, (x) => (x.is_valid = e.target.checked))}
                        className="size-4 accent-teal"
                      />
                      This person can help
                    </label>
                  ) : null}
                  <CardFile
                    id={`card-${cardIndex}-choice-${c}-image`}
                    label="Picture"
                    kind="image"
                    value={choice.image_asset_key}
                    suggestedKey={keyFor(card.key, `o${c + 1}`, "img")}
                    onKey={(key) => editChoice(c, (x) => (x.image_asset_key = key))}
                    shared={shared}
                  />
                  {code === "G02" ? (
                    <>
                      <CardFile
                        id={`card-${cardIndex}-choice-${c}-outcome`}
                        label="Picture of what happens"
                        kind="image"
                        value={choice.outcome_asset_key}
                        suggestedKey={keyFor(card.key, `o${c + 1}`, "out")}
                        onKey={(key) => editChoice(c, (x) => (x.outcome_asset_key = key))}
                        shared={shared}
                      />
                      <CardFile
                        id={`card-${cardIndex}-choice-${c}-outcome-audio`}
                        label="Recording of what happens"
                        kind="audio"
                        value={choice.outcome_audio_asset_key}
                        suggestedKey={keyFor(card.key, `o${c + 1}`, "aud")}
                        onKey={(key) => editChoice(c, (x) => (x.outcome_audio_asset_key = key))}
                        shared={shared}
                      />
                    </>
                  ) : null}
                </div>
              ))}
              {canWrite ? (
                <Button
                  variant="secondary"
                  disabled={readOnly}
                  onClick={() =>
                    editCard((x) => {
                      x.choices = [
                        ...(x.choices ?? []),
                        { option_id: freeName("choice", (x.choices ?? []).map((o) => o.option_id)) },
                      ];
                    })
                  }
                >
                  Add choice
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      <details className="border-t border-border pt-4">
        <summary className="cursor-pointer text-sm font-medium text-foreground">Game settings</summary>
        <div className="mt-3 space-y-4">
          {/* Only the games whose heading the tablet takes from the deck. */}
          {code === "G01" || code === "G03" ? (
            <Labelled label="Question above the cards" hint="Leave empty to use the tablet's own heading.">
              <input
                value={deck.question_en ?? ""}
                disabled={readOnly}
                maxLength={160}
                onChange={(e) => edit((d) => (d.question_en = e.target.value))}
                className={inputCls}
              />
            </Labelled>
          ) : null}
          {code === "G01" ? (
            <Labelled label="Instruction under it">
              <input
                value={deck.instruction_en ?? ""}
                disabled={readOnly}
                maxLength={240}
                onChange={(e) => edit((d) => (d.instruction_en = e.target.value))}
                className={inputCls}
              />
            </Labelled>
          ) : null}
          {MODES[code].length > 1 ? (
            <Labelled label="How it plays">
              <select
                value={deck.mode ?? MODES[code][0]!.value}
                disabled={readOnly}
                onChange={(e) => edit((d) => (d.mode = e.target.value as GameMode))}
                className={inputCls}
              >
                {MODES[code].map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </Labelled>
          ) : null}
          {code === "G05" ? (
            <p className="text-sm text-muted-foreground">
              Families can always skip, and no one&apos;s choice is recorded against their name.
            </p>
          ) : (
            <label className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                checked={deck.skip_allowed}
                disabled={readOnly}
                onChange={(e) => edit((d) => (d.skip_allowed = e.target.checked))}
                className="size-4 accent-teal"
              />
              The group can skip this game
            </label>
          )}
          {canWrite ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" disabled={busy || dirty} onClick={() => void setActive(!game.active)}>
                {game.active ? "Pause game" : "Turn game on"}
              </Button>
              <Button variant="ghost" disabled={busy} className="text-destructive hover:text-destructive" onClick={() => setRemoving(true)}>
                Delete game and cards
              </Button>
            </div>
          ) : null}
        </div>
      </details>

      <ConfirmDialog
        open={removing}
        title={`Delete ${game.game_label} from ${moduleCode}?`}
        description={`Its ${deck.cards.length} cards are deleted and cannot be brought back. Uploaded pictures and recordings stay in the media library.${
          sharedWith.length > 0 ? ` ${sharedWith.join(" and ")} will lose this game too.` : ""
        }`}
        confirmLabel="Delete game"
        tone="danger"
        focusCancel
        busy={busy}
        onCancel={() => setRemoving(false)}
        onConfirm={() =>
          void act(
            {
              loading: "Deleting the game…",
              success: `${game.game_label} deleted`,
              error: "The game was not deleted",
            },
            async () => {
              for (const id of boundTo) {
                await patchModuleScreen(moduleCode, id, { game_code: null });
              }
              await deleteModuleGame(moduleCode, game.id);
            },
          ).then((ok) => {
            setRemoving(false);
            if (ok) {
              onDeck(null);
              onPickCard(null);
            }
          })
        }
      />
    </div>
  );
}
