"use client";

/**
 * Game authoring (WFP-43) — walkthrough screen "Game authoring and
 * pass-and-play". Card deck editor for picture cards, spoken prompts,
 * reveal content and choice feedback, with the unscored-reveal vs
 * scored-question toggle and the group game rules from admin brief §06:
 * repeatable turns, never infer an individual, only facilitator
 * Participation complete advances.
 */
import { useState } from "react";
import { Badge, Button, Card, CardHeader } from "@/components/ui";
import { TabletPreview } from "./TabletPreview";
import { CardFlipIcon, CheckIcon, PlusIcon } from "./icons";
import {
  GAME_TYPE_LABELS,
  type GameActivity,
  type GameCard,
  type GameType,
} from "@/lib/demo/content";

const inputClass =
  "w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark placeholder:text-muted/70";
const fieldLabel =
  "mb-1 block text-xs font-semibold uppercase tracking-wide text-muted";

function updateCard(game: GameActivity, cardId: string, patch: Partial<GameCard>): GameActivity {
  return {
    ...game,
    cards: game.cards.map((c) => (c.id === cardId ? { ...c, ...patch } : c)),
  };
}

export function GameAuthoring({
  games,
  moduleLabels,
}: {
  games: GameActivity[];
  moduleLabels: Record<string, string>;
}) {
  const [gameStates, setGameStates] = useState<Record<string, GameActivity>>(
    Object.fromEntries(games.map((g) => [g.id, g])),
  );
  const [selectedGameId, setSelectedGameId] = useState<string>(games[0]?.id ?? "");
  const [selectedCardId, setSelectedCardId] = useState<string>(games[0]?.cards[0]?.id ?? "");
  const [saved, setSaved] = useState<string | null>(null);

  const game = selectedGameId ? gameStates[selectedGameId] : undefined;
  const card = game?.cards.find((c) => c.id === selectedCardId) ?? game?.cards[0];

  const setGame = (next: GameActivity) => {
    setGameStates((prev) => ({ ...prev, [next.id]: next }));
    setSaved(null);
  };

  const addCard = () => {
    if (!game) return;
    const id = `${game.id}_card_${game.cards.length + 1}`;
    const newCard: GameCard = {
      id,
      frontImage: "",
      frontImageState: "missing",
      spokenPrompt: "",
      promptAudio: null,
      revealText: "",
      revealAudio: null,
    };
    setGame({ ...game, cards: [...game.cards, newCard] });
    setSelectedCardId(id);
  };

  if (!game || !card) {
    return (
      <Card>
        <CardHeader title="Game authoring" description="No games authored yet." />
        <p className="px-5 py-8 text-center text-sm text-muted">
          Game activities appear here once a module references them from a game
          screen.
        </p>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Game list */}
      <div className="lg:col-span-3">
        <Card>
          <CardHeader title="Games by module" description={`${games.length} activities`} />
          <ul className="py-2">
            {games.map((g) => {
              const state = gameStates[g.id];
              return (
                <li key={g.id} className="border-b border-border/60 px-3 py-2.5 last:border-b-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGameId(g.id);
                      setSelectedCardId(g.cards[0]?.id ?? "");
                      setSaved(null);
                    }}
                    className={`w-full rounded-lg px-2 py-1.5 text-left transition-colors ${
                      g.id === selectedGameId ? "bg-mint" : "hover:bg-mint-soft"
                    }`}
                    aria-current={g.id === selectedGameId ? "true" : undefined}
                  >
                    <p className="font-mono text-[11px] text-muted">
                      {moduleLabels[g.moduleId] ?? g.moduleId}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-teal-dark">
                      {state.name}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <Badge tone="mint">{GAME_TYPE_LABELS[state.type]}</Badge>
                      <Badge tone={state.scored ? "amber" : "gray"}>
                        {state.scored ? "Scored question" : "Unscored reveal"}
                      </Badge>
                      <span className="text-[11px] text-muted">
                        {state.cards.length} cards
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="mt-4 px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Group game rule
          </p>
          <p className="mt-2 text-xs leading-relaxed text-teal-dark">
            Repeatable pass-and-play attempts are saved independently. The only
            activity-completion control is facilitator “Participation complete”.
            Do not count reveals as correct responses or infer which individual
            played without explicit identification (admin brief §06).
          </p>
        </Card>
      </div>

      {/* Card deck editor */}
      <div className="lg:col-span-5">
        <Card>
          <CardHeader
            title={`${moduleLabels[game.moduleId] ?? game.moduleId} / Games`}
            description={`Game ID ${game.id} · ${game.cards.length} cards in the deck`}
          />
          <div className="space-y-4 px-5 py-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={fieldLabel} htmlFor="game-name">Activity name</label>
                <input
                  id="game-name"
                  className={inputClass}
                  value={game.name}
                  onChange={(e) => setGame({ ...game, name: e.target.value })}
                />
              </div>
              <div>
                <label className={fieldLabel} htmlFor="game-id">Game ID *</label>
                <input id="game-id" className={`${inputClass} font-mono`} value={game.id} readOnly />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={fieldLabel} htmlFor="game-type">Activity type</label>
                <select
                  id="game-type"
                  className={inputClass}
                  value={game.type}
                  onChange={(e) => setGame({ ...game, type: e.target.value as GameType })}
                >
                  {(Object.keys(GAME_TYPE_LABELS) as GameType[]).map((t) => (
                    <option key={t} value={t}>
                      {GAME_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-muted">
                  Flip card / picture-choice / sorting. Mark objective scoring
                  only where applicable.
                </p>
              </div>
              <div>
                <p className={fieldLabel}>Scoring</p>
                <label className="flex items-start gap-2 text-sm text-teal-dark">
                  <input
                    type="checkbox"
                    checked={game.scored}
                    onChange={(e) => setGame({ ...game, scored: e.target.checked })}
                  />
                  <span>
                    Scored question — requires a correct answer and choice
                    feedback
                    <span className="block text-xs text-muted">
                      Unchecked = unscored reveal (discussion, never counted as
                      a correct response).
                    </span>
                  </span>
                </label>
              </div>
            </div>

            {/* Deck tabs */}
            <div>
              <p className={fieldLabel}>Card deck</p>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                {game.cards.map((c, i) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCardId(c.id)}
                    aria-pressed={c.id === card.id}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      c.id === card.id
                        ? "bg-teal text-white"
                        : "border border-border bg-white text-teal-dark hover:bg-mint-soft"
                    }`}
                  >
                    Card {i + 1}
                  </button>
                ))}
                <Button variant="secondary" onClick={addCard} className="px-2.5! py-1.5! text-xs!">
                  <PlusIcon className="h-3.5 w-3.5" />
                  Add card
                </Button>
              </div>

              <div className="space-y-3 rounded-lg border border-border p-4">
                <p className="font-mono text-[11px] text-muted">{card.id}</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className={fieldLabel} htmlFor={`front-${card.id}`}>
                      Front image (picture card)
                    </label>
                    <input
                      id={`front-${card.id}`}
                      className={`${inputClass} font-mono`}
                      value={card.frontImage}
                      placeholder="e.g. family_support.jpg"
                      onChange={(e) =>
                        setGame(
                          updateCard(game, card.id, {
                            frontImage: e.target.value,
                            frontImageState: e.target.value ? "attached" : "missing",
                          }),
                        )
                      }
                    />
                  </div>
                  <div>
                    <label className={fieldLabel} htmlFor={`prompt-audio-${card.id}`}>
                      Spoken prompt audio
                    </label>
                    <input
                      id={`prompt-audio-${card.id}`}
                      className={`${inputClass} font-mono`}
                      value={card.promptAudio ?? ""}
                      placeholder="e.g. support_prompt_saq.mp3"
                      onChange={(e) =>
                        setGame(
                          updateCard(game, card.id, {
                            promptAudio: e.target.value === "" ? null : e.target.value,
                          }),
                        )
                      }
                    />
                  </div>
                </div>
                <div>
                  <label className={fieldLabel} htmlFor={`prompt-${card.id}`}>Spoken prompt</label>
                  <textarea
                    id={`prompt-${card.id}`}
                    className={inputClass}
                    rows={2}
                    value={card.spokenPrompt}
                    onChange={(e) =>
                      setGame(updateCard(game, card.id, { spokenPrompt: e.target.value }))
                    }
                  />
                </div>

                {game.scored ? (
                  <>
                    <div>
                      <label className={fieldLabel} htmlFor={`correct-${card.id}`}>
                        Correct answer
                      </label>
                      <input
                        id={`correct-${card.id}`}
                        className={inputClass}
                        value={card.correctChoice ?? ""}
                        placeholder="e.g. Myth"
                        onChange={(e) =>
                          setGame(updateCard(game, card.id, { correctChoice: e.target.value }))
                        }
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className={fieldLabel} htmlFor={`fb-ok-${card.id}`}>
                          Feedback — correct
                        </label>
                        <textarea
                          id={`fb-ok-${card.id}`}
                          className={inputClass}
                          rows={2}
                          value={card.feedbackCorrect ?? ""}
                          onChange={(e) =>
                            setGame(
                              updateCard(game, card.id, { feedbackCorrect: e.target.value }),
                            )
                          }
                        />
                      </div>
                      <div>
                        <label className={fieldLabel} htmlFor={`fb-no-${card.id}`}>
                          Feedback — incorrect
                        </label>
                        <textarea
                          id={`fb-no-${card.id}`}
                          className={inputClass}
                          rows={2}
                          value={card.feedbackIncorrect ?? ""}
                          onChange={(e) =>
                            setGame(
                              updateCard(game, card.id, { feedbackIncorrect: e.target.value }),
                            )
                          }
                        />
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className={fieldLabel} htmlFor={`reveal-${card.id}`}>
                        Reveal content (approved response / explanation)
                      </label>
                      <textarea
                        id={`reveal-${card.id}`}
                        className={inputClass}
                        rows={2}
                        value={card.revealText}
                        onChange={(e) =>
                          setGame(updateCard(game, card.id, { revealText: e.target.value }))
                        }
                      />
                    </div>
                    <div>
                      <label className={fieldLabel} htmlFor={`reveal-audio-${card.id}`}>
                        Reveal audio
                      </label>
                      <input
                        id={`reveal-audio-${card.id}`}
                        className={`${inputClass} font-mono`}
                        value={card.revealAudio ?? ""}
                        placeholder="e.g. support_reveal_saq.mp3"
                        onChange={(e) =>
                          setGame(
                            updateCard(game, card.id, {
                              revealAudio: e.target.value === "" ? null : e.target.value,
                            }),
                          )
                        }
                      />
                    </div>
                  </>
                )}
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-teal-dark">
              <input type="checkbox" checked disabled readOnly />
              Repeat turns allowed — multiple independent turns per card
              <span className="text-xs text-muted">(locked by the group game rule)</span>
            </label>

            {game.variantNote ? (
              <p className="rounded-lg bg-sky-soft px-3 py-2 text-xs text-sky">
                {game.variantNote}
              </p>
            ) : null}

            {saved ? (
              <p className="rounded-lg bg-mint-soft px-3 py-2 text-xs text-teal">
                <CheckIcon className="mr-1 inline h-3.5 w-3.5" />
                {saved}
              </p>
            ) : null}

            <Button
              onClick={() =>
                setSaved(
                  `Activity “${game.name}” saved — ${game.cards.length} cards, ${game.scored ? "scored question" : "unscored reveal"} (demo).`,
                )
              }
            >
              Save activity
            </Button>
          </div>
        </Card>
      </div>

      {/* Tablet preview + notes */}
      <div className="space-y-4 lg:col-span-4">
        <Card className="px-5 py-4">
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
            <CardFlipIcon className="h-4 w-4 text-teal" />
            Tablet preview — two card states
          </p>
          <TabletPreview
            moduleCode={game.moduleId}
            blockLabel={`${GAME_TYPE_LABELS[game.type]} — front`}
            languageLabel="SAQ"
            title={card.spokenPrompt || "Spoken prompt"}
            text={card.frontImage || "Picture card front"}
            mediaHint={card.frontImage || null}
            hint="Tap picture to hear question"
          />
          <div className="mt-5">
            <TabletPreview
              moduleCode={game.moduleId}
              blockLabel={`${GAME_TYPE_LABELS[game.type]} — reveal`}
              languageLabel="SAQ"
              title={game.scored ? card.correctChoice || "Correct answer" : "Reveal"}
              text={card.revealText || card.feedbackCorrect || "Approved response / explanation"}
              mediaHint={card.revealAudio ?? card.promptAudio ?? null}
              hint={
                game.scored
                  ? "Choice feedback plays after the answer"
                  : "Approved response / explanation"
              }
            />
          </div>
        </Card>

        <Card className="px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Repeat
          </p>
          <p className="mt-2 text-xs leading-relaxed text-teal-dark">
            Every reveal/turn is recorded separately, even on the same card.
          </p>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">
            Attribution
          </p>
          <p className="mt-2 text-xs leading-relaxed text-teal-dark">
            Group turn by default; never infer an individual ID.
          </p>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-muted">
            Finish
          </p>
          <p className="mt-2 text-xs leading-relaxed text-teal-dark">
            Only facilitator Participation complete advances to the next stage.
          </p>
        </Card>
      </div>
    </div>
  );
}
