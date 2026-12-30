"use client";

/**
 * Game authoring — LIVE view. The admin-controlled one-to-one link from
 * curriculum modules to the five reusable game templates (G01–G05),
 * with the deck authored here: spoken instruction, classification
 * buckets and cards that reference the module's uploaded assets per
 * language. One module at a time (?module=MIL01 URL-synced); read-only
 * roles see everything but the write surfaces.
 */
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  FilterBar,
} from "@/components/ui";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useCanWrite } from "@/lib/auth/session";
import { useAdminMutation } from "@/components/data/use-admin-mutation";
import {
  GAME_CODES,
  GAME_LABELS,
  addModuleGame,
  deleteModuleGame,
  getModuleGames,
  getModules,
  patchModuleGame,
  type DeckCard,
  type GameCode,
  type GameDeck,
  type ModuleGameOut,
  type ModuleListItem,
} from "@/lib/api";

const inputCls =
  "w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary";

const AUDIENCE_LABEL: Record<string, string> = {
  MIL: "Mothers-in-Law",
  HUSBAND: "Husbands",
  PBW: "Pregnant & breastfeeding women",
};

/** Programme build order for the module picker (MIL is the Phase 1A
 * showcase track, so MIL01 is the sensible default module). */
const AUDIENCE_ORDER: Record<string, number> = { MIL: 0, HUSBAND: 1, PBW: 2 };

/** Seed state for a fresh deck editor. */
const emptyDeck = (): GameDeck => ({
  instruction_audio_asset_key: null,
  categories: [],
  cards: [],
});

const newCard = (n: number): DeckCard => ({
  key: `card_${String(n).padStart(2, "0")}`,
  label: "",
  image_asset_key: "",
  audio_asset_key: "",
  category: "",
  note: "",
});

/** Trim a deck for submission: nulls for empty optionals, cards without
 * a key are dropped (the server validates key format). */
const cleanDeck = (deck: GameDeck): GameDeck => ({
  instruction_audio_asset_key: deck.instruction_audio_asset_key?.trim() || null,
  categories: deck.categories.map((c) => c.trim()).filter(Boolean),
  cards: deck.cards
    .filter((c) => c.key.trim() !== "")
    .map((c) => ({
      key: c.key.trim(),
      label: c.label?.trim() || null,
      image_asset_key: c.image_asset_key?.trim() || null,
      audio_asset_key: c.audio_asset_key?.trim() || null,
      category: c.category?.trim() || null,
      note: c.note?.trim() || null,
    })),
});

export function GamesLive() {
  const canWrite = useCanWrite();
  const [modules, setModules] = useState<ModuleListItem[] | null>(null);
  const [moduleCode, setModuleCode] = useState<string>("");
  const [games, setGames] = useState<ModuleGameOut[] | null>(null);

  // Module selection: seeded from the URL (?module=…), mirrored back via
  // replace — a filtered authoring view is a shareable link. The picker
  // lists audiences in the programme's build order (MIL → HUSBAND → PBW),
  // so the default module is MIL01, the Phase 1A showcase track — not
  // whatever alphabetical order the registry happens to return.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("module");
    getModules()
      .then((rows) => {
        const ordered = [...rows].sort(
          (a, b) =>
            (AUDIENCE_ORDER[a.audience_track] ?? 9) - (AUDIENCE_ORDER[b.audience_track] ?? 9)
            || a.module_order - b.module_order,
        );
        setModules(ordered);
        const pick =
          fromUrl !== null && ordered.some((m) => m.module_code === fromUrl)
            ? fromUrl
            : (ordered[0]?.module_code ?? "");
        setModuleCode(pick);
      })
      .catch(() => setModules([]));
  }, []);

/** Fetch the module's games; setState only resolves asynchronously.
 * Also mirrors the selection into the URL so a module view is shareable. */
  const loadGames = useCallback((code: string) => {
    if (code === "") return;
    const url = new URLSearchParams(window.location.search);
    if (url.get("module") !== code) {
      url.set("module", code);
      window.history.replaceState(null, "", `?${url.toString()}`);
    }
    getModuleGames(code)
      .then((rows) => setGames(rows))
      .catch(() => setGames([]));
  }, []);

  useEffect(() => {
    if (moduleCode !== "") loadGames(moduleCode);
  }, [moduleCode, loadGames]);

  const selected = modules?.find((m) => m.module_code === moduleCode);

  return (
    <>
      <FilterBar>
        <label className="flex items-center gap-2 text-xs font-medium text-muted">
          Module
          <select
            value={moduleCode}
            onChange={(e) => setModuleCode(e.target.value)}
            disabled={modules === null}
            aria-label="Pick the module to author games for"
            className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm text-teal-dark"
          >
            {(modules ?? []).map((m) => (
              <option key={m.module_code} value={m.module_code}>
                {m.module_code} · {m.title}
              </option>
            ))}
          </select>
        </label>
        {selected ? (
          <Badge tone="mint">
            {AUDIENCE_LABEL[selected.audience_track] ?? selected.audience_track} ·{" "}
            module {selected.module_order}
          </Badge>
        ) : null}
        {canWrite && moduleCode !== "" && games !== null ? (
          <AddGameMenu
            moduleCode={moduleCode}
            taken={new Set(games.map((g) => g.game_code))}
            onAdded={() => void loadGames(moduleCode)}
          />
        ) : null}
      </FilterBar>

      {moduleCode === "" || games === null ? (
        <Card className="px-5 py-10">
          <p className="text-center text-sm text-muted">
            {modules === null ? "Loading the module registry…" : "No modules registered."}
          </p>
        </Card>
      ) : games.length === 0 ? (
        <EmptyState
          title="No games mapped to this module"
          description={
            canWrite
              ? "Map one of the five reusable templates — the deck (spoken instruction, categories, cards) is authored next."
              : "An admin maps the reusable game templates and authors their decks."
          }
        />
      ) : (
        <div className="space-y-4">
          {games.map((game) => (
            <GameDeckCard
              key={game.id}
              moduleCode={moduleCode}
              game={game}
              onSaved={() => void loadGames(moduleCode)}
              canWrite={canWrite}
            />
          ))}
        </div>
      )}
      <p className="text-xs text-muted">
        Cards reference the module&apos;s uploaded assets per language — upload media on
        the{" "}
        <Link href={`/content/${moduleCode}`} className="text-teal underline">
          module&apos;s asset page
        </Link>
        . Module publishing stays on the module record.
      </p>
    </>
  );
}

/** The "map a template" action — only templates not already mapped. */
function AddGameMenu({
  moduleCode,
  taken,
  onAdded,
}: {
  moduleCode: string;
  taken: Set<GameCode>;
  onAdded: () => void;
}) {
  const available = GAME_CODES.filter((g) => !taken.has(g));
  const [picked, setPicked] = useState<GameCode | "">("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  /** Derived: the pick stays valid, otherwise fall to the first free slot. */
  const gameCode: GameCode =
    picked !== "" && available.includes(picked) ? picked : available[0];

  const submit = async () => {
    setBusy(true);
    try {
      await addModuleGame(moduleCode, {
        game_code: gameCode,
        deck: emptyDeck(),
        order_in_module: taken.size + 1,
        active: true,
      });
      toast.success(`${gameCode} (${GAME_LABELS[gameCode]}) mapped to ${moduleCode}.`, {
        description: "Author the deck now — add cards that reference uploaded assets.",
      });
      setOpen(false);
      onAdded();
    } catch (cause) {
      const detail =
        (cause as { detail?: string | null }).detail
        ?? (cause instanceof Error ? cause.message : "The request failed.");
      toast.error("The game was not mapped", { description: detail, duration: 8000 });
    } finally {
      setBusy(false);
    }
  };

  if (available.length === 0) {
    return (
      <span className="ml-auto text-xs text-muted">
        All five templates are mapped
      </span>
    );
  }

  return (
    <span className="ml-auto flex items-center gap-2">
      <select
        value={gameCode}
        onChange={(e) => setPicked(e.target.value as GameCode)}
        aria-label="Game template to map"
        className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm text-teal-dark"
      >
        {available.map((g) => (
          <option key={g} value={g}>
            {g} · {GAME_LABELS[g]}
          </option>
        ))}
      </select>
      <Button onClick={() => setOpen(true)}>Map game</Button>
      <ConfirmDialog
        open={open}
        title={`Map ${gameCode} to ${moduleCode}?`}
        description={`${GAME_LABELS[gameCode]} joins this module's session flow. The deck starts empty — cards and spoken prompts are authored next, so nothing reaches tablets until you publish the module.`}
        confirmLabel="Map game"
        busy={busy}
        onConfirm={() => void submit()}
        onCancel={() => setOpen(false)}
      />
    </span>
  );
}

/** One mapped game: deck editor (instruction, categories, cards table). */
function GameDeckCard({
  moduleCode,
  game,
  onSaved,
  canWrite,
}: {
  moduleCode: string;
  game: ModuleGameOut;
  onSaved: () => void;
  canWrite: boolean;
}) {
  const [deck, setDeck] = useState<GameDeck>(game.deck);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const removal = useAdminMutation(() => deleteModuleGame(moduleCode, game.id), {
    successMessage: `${game.game_code} unmapped from ${moduleCode}.`,
    onDone: () => {
      setRemoveOpen(false);
      onSaved();
    },
  });

  // The parent remounts this card (key includes updated_at_utc) after a
  // save, so local state re-seeds from the fresh game without an effect.

  const edit = (fn: (draft: GameDeck) => void) => {
    setDeck((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
    setDirty(true);
  };

  const save = async () => {
    setBusy(true);
    try {
      await patchModuleGame(moduleCode, game.id, { deck: cleanDeck(deck) });
      toast.success(`${game.game_code} deck saved on ${moduleCode}.`, {
        description: `${cleanDeck(deck).cards.length} cards · ${cleanDeck(deck).categories.length} categories.`,
      });
      setDirty(false);
      onSaved();
    } catch (cause) {
      const detail =
        (cause as { detail?: string | null }).detail
        ?? (cause instanceof Error ? cause.message : "The request failed.");
      toast.error("The deck was not saved", { description: detail, duration: 8000 });
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async () => {
    setBusy(true);
    try {
      await patchModuleGame(moduleCode, game.id, { active: !game.active });
      toast.success(
        `${game.game_code} ${game.active ? "paused" : "activated"} on ${moduleCode}.`,
      );
      onSaved();
    } catch (cause) {
      const detail =
        (cause as { detail?: string | null }).detail
        ?? (cause instanceof Error ? cause.message : "The request failed.");
      toast.error("The game was not updated", { description: detail, duration: 8000 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader
        title={`${game.game_code} · ${game.game_label}`}
        description={`Order ${game.order_in_module} in the session flow · ${game.deck.cards.length} card${game.deck.cards.length === 1 ? "" : "s"}${game.deck.categories.length > 0 ? ` · buckets: ${game.deck.categories.join(", ")}` : ""}`}
        actions={
          <span className="flex items-center gap-2">
            <Badge tone={game.active ? "mint" : "gray"}>
              {game.active ? "Active" : "Paused"}
            </Badge>
            {canWrite ? (
              <>
                <Button variant="secondary" disabled={busy} onClick={() => void toggleActive()}>
                  {game.active ? "Pause" : "Activate"}
                </Button>
                <Button disabled={!dirty || busy} onClick={() => void save()}>
                  {busy ? "Saving…" : dirty ? "Save deck" : "Saved"}
                </Button>
                <Button variant="ghost" onClick={() => setRemoveOpen(true)}>
                  Unmap
                </Button>
              </>
            ) : null}
          </span>
        }
      />
      <div className="space-y-4 px-5 py-5">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block text-xs font-medium text-muted-foreground">
            Spoken instruction asset key
            <input
              value={deck.instruction_audio_asset_key ?? ""}
              onChange={(e) => edit((d) => (d.instruction_audio_asset_key = e.target.value))}
              placeholder="g03_prompt_samburu"
              disabled={!canWrite}
              spellCheck={false}
              className={inputCls}
            />
          </label>
          <label className="block text-xs font-medium text-muted-foreground">
            Categories / buckets (comma separated)
            <input
              value={deck.categories.join(", ")}
              onChange={(e) =>
                edit((d) => (d.categories = e.target.value.split(",").map((c) => c)))
              }
              placeholder="go, grow, glow"
              disabled={!canWrite}
              className={inputCls}
            />
          </label>
        </div>

        {deck.cards.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-offwhite px-4 py-5 text-center">
            <p className="text-sm font-medium text-teal-dark">No cards yet</p>
            <p className="mt-1 text-xs text-muted">
              {canWrite
                ? "Add the first card — key, label and the assets it shows and speaks."
                : "An admin authors the cards — key, label and the assets each shows and speaks."}
            </p>
          </div>
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left">
            <caption className="sr-only">
              {game.game_code} cards for {moduleCode}
            </caption>
            <thead className="table-head">
              <tr>
                <th className="px-3 py-2 text-xs font-semibold uppercase tracking-wide">Card key</th>
                <th className="px-3 py-2 text-xs font-semibold uppercase tracking-wide">Label</th>
                <th className="px-3 py-2 text-xs font-semibold uppercase tracking-wide">Image asset</th>
                <th className="px-3 py-2 text-xs font-semibold uppercase tracking-wide">Audio asset</th>
                <th className="px-3 py-2 text-xs font-semibold uppercase tracking-wide">Bucket</th>
                <th className="px-3 py-2 text-xs font-semibold uppercase tracking-wide">Note</th>
                {canWrite ? <th className="px-3 py-2" aria-label="Remove" /> : null}
              </tr>
            </thead>
            <tbody>
              {deck.cards.map((card, i) => (
                <tr key={`${card.key}-${i}`} className="table-row">
                  <td className="px-3 py-1.5">
                    <input
                      value={card.key}
                      onChange={(e) => edit((d) => (d.cards[i]!.key = e.target.value))}
                      disabled={!canWrite}
                      spellCheck={false}
                      aria-label={`Card ${i + 1} key`}
                      className={`${inputCls} font-mono text-xs`}
                    />
                  </td>
                  <td className="px-3 py-1.5">
                    <input
                      value={card.label ?? ""}
                      onChange={(e) => edit((d) => (d.cards[i]!.label = e.target.value))}
                      disabled={!canWrite}
                      aria-label={`Card ${i + 1} label`}
                      className={inputCls}
                    />
                  </td>
                  <td className="px-3 py-1.5">
                    <input
                      value={card.image_asset_key ?? ""}
                      onChange={(e) => edit((d) => (d.cards[i]!.image_asset_key = e.target.value))}
                      disabled={!canWrite}
                      spellCheck={false}
                      aria-label={`Card ${i + 1} image asset key`}
                      className={`${inputCls} font-mono text-xs`}
                    />
                  </td>
                  <td className="px-3 py-1.5">
                    <input
                      value={card.audio_asset_key ?? ""}
                      onChange={(e) => edit((d) => (d.cards[i]!.audio_asset_key = e.target.value))}
                      disabled={!canWrite}
                      spellCheck={false}
                      aria-label={`Card ${i + 1} audio asset key`}
                      className={`${inputCls} font-mono text-xs`}
                    />
                  </td>
                  <td className="px-3 py-1.5">
                    <input
                      value={card.category ?? ""}
                      onChange={(e) => edit((d) => (d.cards[i]!.category = e.target.value))}
                      disabled={!canWrite}
                      aria-label={`Card ${i + 1} bucket`}
                      className={inputCls}
                    />
                  </td>
                  <td className="px-3 py-1.5">
                    <input
                      value={card.note ?? ""}
                      onChange={(e) => edit((d) => (d.cards[i]!.note = e.target.value))}
                      disabled={!canWrite}
                      aria-label={`Card ${i + 1} note`}
                      className={inputCls}
                    />
                  </td>
                  {canWrite ? (
                    <td className="px-3 py-1.5 text-right">
                      <button
                        type="button"
                        onClick={() => edit((d) => d.cards.splice(i, 1))}
                        aria-label={`Remove card ${card.key}`}
                        className="text-sm font-medium text-rose hover:underline"
                      >
                        Remove
                      </button>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        )}
        {canWrite ? (
          <Button variant="secondary" onClick={() => edit((d) => d.cards.push(newCard(d.cards.length + 1)))}>
            {deck.cards.length === 0 ? "Add the first card" : "Add card"}
          </Button>
        ) : null}
      </div>

      <ConfirmDialog
        open={removeOpen}
        title={`Unmap ${game.game_code} from ${moduleCode}?`}
        description="The mapping and deck leave the session flow; uploaded assets stay in the registry. Re-mapping starts a fresh empty deck."
        confirmLabel="Unmap game"
        focusCancel
        tone="danger"
        busy={removal.busy}
        onConfirm={() => void removal.run()}
        onCancel={() => {
          removal.clear();
          setRemoveOpen(false);
        }}
      />
    </Card>
  );
}
