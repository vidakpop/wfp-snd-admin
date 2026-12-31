"use client";

/**
 * Game authoring. LIVE view. The admin-controlled one-to-one link from
 * curriculum modules to the five reusable game templates (G01-G05),
 * with the deck authored here against the tablet contract: spoken
 * instruction, engine mode, classification buckets and cards that
 * reference the module's uploaded media per language.
 *
 * Authoring rules this page enforces in the open:
 *   - Card media is an asset KEY plus per-language uploads right here
 *     (the same pattern as the module workspace): pick an existing key
 *     or upload straight into the key, a row per governed language
 *     (Samburu, Swahili, English) shows Ready or Missing.
 *   - G05 Family Promise locks skip_allowed and aggregate_only on; the
 *     registry refuses anything else, the page never lets the author
 *     build a deck the server will reject.
 *   - A deck with no cards stays out of the published package; the page
 *     says so instead of letting a mapped game look publishable.
 *
 * One module at a time (?module=MIL01 URL-synced); read-only roles see
 * everything but the write surfaces.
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
import { AudioPlayer } from "@/components/content/authoring/SlotCard";
import { GOV_LANGUAGES } from "@/components/content/authoring/coverage";
import { languageLabel } from "@/components/content/module-meta";
import { useCanWrite } from "@/lib/auth/session";
import { useAdminMutation } from "@/components/data/use-admin-mutation";
import {
  GAME_CODES,
  GAME_LABELS,
  addModuleGame,
  deleteModuleGame,
  getModule,
  getModuleGames,
  getModules,
  patchModuleGame,
  uploadAsset,
  type AgeBand,
  type DeckCard,
  type DeckChoice,
  type GameCode,
  type GameDeck,
  type GameMode,
  type ModuleAsset,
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

/** Engine modes each template runs. The list mirrors the tablet
 * contract; a template with one mode still shows it so the author sees
 * what the engine will do. */
const TEMPLATE_MODES: Record<GameCode, { value: GameMode; label: string }[]> = {
  G01: [
    { value: "flip_and_discover", label: "Flip and discover (tap to reveal)" },
    { value: "multiple_valid_no_correct", label: "Several good answers, no single right one" },
  ],
  G02: [{ value: "choose_outcome", label: "Choose what happens next" }],
  G03: [
    { value: "classify_one_by_one", label: "Sort items one by one" },
    { value: "build_plate", label: "Build a healthy plate" },
  ],
  G04: [{ value: "multi_select_helpers", label: "Pick everyone who can help" }],
  G05: [{ value: "promise", label: "Household promise" }],
};

const DEFAULT_MODE: Record<GameCode, GameMode> = {
  G01: "flip_and_discover",
  G02: "choose_outcome",
  G03: "classify_one_by_one",
  G04: "multi_select_helpers",
  G05: "promise",
};

/** Which card fields each template consumes. The editor shows exactly
 * these, so the author never meets a field their game ignores. */
const usesReveal = (code: GameCode) => code === "G01";
const usesChoices = (code: GameCode) => code === "G02" || code === "G04";
const usesClassify = (code: GameCode) => code === "G03";
const usesAction = (code: GameCode) => code === "G05";

/** Plain-language guide per template, shown at the top of its cards. */
const TEMPLATE_GUIDE: Record<GameCode, string> = {
  G01: "Cards show a picture. The tablet asks the question out loud, the group taps to flip and the answers on the back are read out.",
  G02: "Cards tell a story moment. The group picks from the choices what happens next, each choice has its own picture and outcome.",
  G03: "Cards show foods. The group sorts each one into Go, Grow or Glow. A wrong sort opens a warm explanation, never a penalty.",
  G04: "Cards ask who can help. The group picks everyone who can, several picks can be right, the deck marks which.",
  G05: "Cards are household promises. The group picks what they will try, skipping is always allowed and no names are ever recorded.",
};

/** Seed state for a fresh deck editor. G05 starts with its invariants
 * on because the registry refuses the deck otherwise. */
const emptyDeck = (code: GameCode): GameDeck => ({
  instruction_audio_asset_key: null,
  mode: DEFAULT_MODE[code],
  child_age_band: null,
  skip_allowed: code === "G05",
  aggregate_only: code === "G05",
  categories: [],
  cards: [],
});

const newCard = (n: number): DeckCard => ({
  key: `card_${String(n).padStart(2, "0")}`,
  label: "",
});

const newChoice = (n: number): DeckChoice => ({
  option_id: `choice_${String(n).padStart(2, "0")}`,
});

/** Trim a deck for submission: nulls for empty optionals, cards without
 * a key are dropped (the server validates key format). */
const cleanDeck = (deck: GameDeck): GameDeck => ({
  instruction_audio_asset_key: deck.instruction_audio_asset_key?.trim() || null,
  mode: deck.mode ?? null,
  child_age_band: deck.child_age_band ?? null,
  skip_allowed: deck.skip_allowed,
  aggregate_only: deck.aggregate_only,
  categories: deck.categories.map((c) => c.trim()).filter(Boolean),
  cards: deck.cards
    .filter((c) => c.key.trim() !== "")
    .map((c, position) => ({
      key: c.key.trim(),
      // The editor's list position is the order: stamped on save so a
      // moved card can never keep a stale explicit order.
      order: position,
      label: c.label?.trim() || null,
      image_asset_key: c.image_asset_key?.trim() || null,
      question_audio_asset_key: c.question_audio_asset_key?.trim() || null,
      prompt_text_en: c.prompt_text_en?.trim() || null,
      answer_items_en: (c.answer_items_en ?? []).map((a) => a.trim()).filter(Boolean),
      classify_target: c.classify_target ?? null,
      explanation_audio_asset_key: c.explanation_audio_asset_key?.trim() || null,
      choices: (c.choices ?? [])
        .filter((ch) => ch.option_id.trim() !== "")
        .map((ch) => ({
          option_id: ch.option_id.trim(),
          image_asset_key: ch.image_asset_key?.trim() || null,
          is_valid: ch.is_valid ?? null,
          outcome_asset_key: ch.outcome_asset_key?.trim() || null,
          outcome_audio_asset_key: ch.outcome_audio_asset_key?.trim() || null,
          note: ch.note?.trim() || null,
        })),
      action_code: c.action_code?.trim() || null,
      age_band: c.age_band ?? null,
      note: c.note?.trim() || null,
    })),
});

/** Does an upload with this key exist for this language? */
const keyCovered = (assets: ModuleAsset[], key: string | null | undefined, lang: string) =>
  (key ?? "").trim() !== "" && assets.some((a) => a.asset_key === key && a.language === lang);

export function GamesLive() {
  const canWrite = useCanWrite();
  const [modules, setModules] = useState<ModuleListItem[] | null>(null);
  const [moduleCode, setModuleCode] = useState<string>("");
  const [games, setGames] = useState<ModuleGameOut[] | null>(null);
  const [assets, setAssets] = useState<ModuleAsset[] | null>(null);

  // Module selection: seeded from the URL (?module=…), mirrored back via
  // replace, a filtered authoring view is a shareable link. The picker
  // lists audiences in the programme's build order (MIL first, the
  // Phase 1A showcase track), not registry order.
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

  /** Media coverage comes from the module's registered assets: one
   * fetch beside the games, reloaded after every inline upload. */
  const loadAssets = useCallback((code: string) => {
    if (code === "") return;
    getModule(code)
      .then((m) => setAssets(m.assets))
      .catch(() => setAssets([]));
  }, []);

  useEffect(() => {
    if (moduleCode !== "") {
      loadGames(moduleCode);
      loadAssets(moduleCode);
    }
  }, [moduleCode, loadGames, loadAssets]);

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
            onAdded={() => {
              void loadGames(moduleCode);
              void loadAssets(moduleCode);
            }}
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
              ? "Map one of the five reusable templates, the deck (spoken instruction, cards, media) is authored next."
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
              assets={assets ?? []}
              onSaved={() => {
                void loadGames(moduleCode);
                void loadAssets(moduleCode);
              }}
              canWrite={canWrite}
            />
          ))}
        </div>
      )}
      <p className="text-xs text-muted">
        Cards reference the module&apos;s uploaded media per language. Screen media
        uploads live in the{" "}
        <Link href={`/content/${moduleCode}`} className="text-teal underline">
          module&apos;s authoring workspace
        </Link>
        ; card media uploads right here on each key. Publishing stays on the module record.
      </p>
    </>
  );
}

/** The "map a template" action, only templates not already mapped. */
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
        deck: emptyDeck(gameCode),
        order_in_module: taken.size + 1,
        active: true,
      });
      toast.success(`${gameCode} (${GAME_LABELS[gameCode]}) mapped to ${moduleCode}.`, {
        description: "Author the deck now: instruction, cards, and the media each card shows.",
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
        description={`${GAME_LABELS[gameCode]} joins this module's session flow. The deck starts empty, nothing reaches tablets until it has cards and the module is published.`}
        confirmLabel="Map game"
        busy={busy}
        onConfirm={() => void submit()}
        onCancel={() => setOpen(false)}
      />
    </span>
  );
}

/** One media key with per-language coverage and inline upload: the
 * module workspace's slot pattern, used for card images, card audio,
 * spoken instructions and choice media. */
function AssetKeyField({
  moduleCode,
  value,
  onChange,
  label,
  kind,
  assets,
  datalistId,
  onUploaded,
  disabled,
  hint,
}: {
  moduleCode: string;
  value: string | null | undefined;
  onChange: (next: string) => void;
  label: string;
  kind: "image" | "audio";
  assets: ModuleAsset[];
  datalistId: string;
  onUploaded: () => void;
  disabled: boolean;
  hint?: string;
}) {
  const key = (value ?? "").trim();
  const [busyLang, setBusyLang] = useState<string | null>(null);

  const upload = async (lang: (typeof GOV_LANGUAGES)[number]["code"], file: File) => {
    if (key === "") return;
    setBusyLang(lang);
    try {
      await uploadAsset({
        moduleCode,
        assetKey: key,
        language: lang,
        file,
      });
      toast.success(`${label} uploaded (${languageLabel(lang)})`, {
        description: "It plays on this card on the tablet.",
      });
      onUploaded();
    } catch (cause) {
      const message =
        cause instanceof Error
          ? (cause as { detail?: string | null }).detail ?? cause.message
          : "The upload failed.";
      toast.error("The file was not uploaded", { description: message, duration: 8000 });
    } finally {
      setBusyLang(null);
    }
  };

  return (
    <div>
      <label className="block text-xs font-medium text-muted-foreground">
        {label}
        <span className="mt-1 flex gap-1.5">
          <input
            value={key}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            spellCheck={false}
            list={datalistId}
            placeholder={kind === "image" ? "img_card_01" : "audio_card_01"}
            aria-label={`${label} asset key`}
            className={`${inputCls} font-mono text-xs`}
          />
        </span>
      </label>
      {hint ? <p className="mt-1 text-[11px] text-muted">{hint}</p> : null}
      <div className="mt-1.5 space-y-1">
        {GOV_LANGUAGES.map((lang) => {
          const covered = keyCovered(assets, key, lang.code);
          const asset = key === "" ? undefined : assets.find(
            (a) => a.asset_key === key && a.language === lang.code,
          );
          return (
            <div key={lang.code} className="flex flex-wrap items-center gap-2">
              <span className="w-16 shrink-0 text-[11px] font-medium text-teal-dark">
                {lang.label}
              </span>
              {covered ? (
                <span className="rounded-full bg-mint px-2 py-0.5 text-[11px] font-medium text-teal">
                  ✓ Ready
                </span>
              ) : (
                <span className="rounded-full bg-amber-soft px-2 py-0.5 text-[11px] font-medium text-amber-dark">
                  Missing
                </span>
              )}
              {covered && asset && kind === "audio" ? (
                <AudioPlayer assetId={asset.id} language={lang.label} />
              ) : null}
              {covered && asset && kind === "image" ? (
                <span className="text-[11px] text-muted">{asset.file_uri.split("/").pop()}</span>
              ) : null}
              {!disabled ? (
                <label
                  className={`ml-auto cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    key === ""
                      ? "pointer-events-none border-border bg-white text-muted/50"
                      : covered
                        ? "border-teal bg-white text-teal hover:bg-mint-soft"
                        : "border-teal bg-white text-teal hover:bg-mint-soft"
                  }`}
                  title={key === "" ? "Set the key first" : covered ? "Replace the file" : "Upload a file"}
                >
                  {busyLang === lang.code ? "Uploading…" : covered ? "Replace" : "Upload"}
                  <input
                    type="file"
                    className="hidden"
                    accept={kind === "image" ? "image/*" : "audio/*"}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) void upload(lang.code, file);
                    }}
                  />
                </label>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Small labeled text/number/select input used across the editor. */
function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label className="block text-xs font-medium text-muted-foreground">
      {label}
      <span className="mt-1 block">{children}</span>
      {hint ? <span className="mt-1 block text-[11px] text-muted">{hint}</span> : null}
    </label>
  );
}

/** One mapped game: deck editor (settings, instruction, cards). */
function GameDeckCard({
  moduleCode,
  game,
  assets,
  onSaved,
  canWrite,
}: {
  moduleCode: string;
  game: ModuleGameOut;
  assets: ModuleAsset[];
  onSaved: () => void;
  canWrite: boolean;
}) {
  const [deck, setDeck] = useState<GameDeck>(game.deck);
  const [order, setOrder] = useState<number>(game.order_in_module);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const isG05 = game.game_code === "G05";
  const removal = useAdminMutation(() => deleteModuleGame(moduleCode, game.id), {
    successMessage: `${game.game_code} unmapped from ${moduleCode}.`,
    onDone: () => {
      setRemoveOpen(false);
      onSaved();
    },
  });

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
      const saved = await patchModuleGame(moduleCode, game.id, {
        deck: cleanDeck(deck),
        order_in_module: order,
      });
      // Reseed from the server's answer so the editor shows exactly
      // what the registry now holds (cards without keys are dropped
      // server-side, the editor must not keep showing them).
      setDeck(saved.deck);
      setOrder(saved.order_in_module);
      setDirty(false);
      toast.success(`${game.game_code} deck saved on ${moduleCode}.`, {
        description: `${saved.deck.cards.length} card${saved.deck.cards.length === 1 ? "" : "s"}${
          saved.deck.categories.length > 0 ? ` · buckets: ${saved.deck.categories.join(", ")}` : ""
        }.`,
      });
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

  const datalistId = `asset-keys-${game.id}`;
  const hasCards = deck.cards.length > 0;
  // Save is honest about what it can send: cards without keys and
  // choices without ids are dropped by cleanDeck, so the button refuses
  // until the author names them instead of silently losing the row.
  const keyless = canWrite
    ? deck.cards.filter((c) => c.key.trim() === "").length
    : 0;
  const idlessChoices = canWrite
    ? deck.cards.reduce(
        (n, c) =>
          n + (c.choices ?? []).filter((ch) => ch.option_id.trim() === "").length,
        0,
      )
    : 0;

  const editCard = (index: number, fn: (card: DeckCard) => void) => {
    edit((d) => {
      const card = d.cards[index];
      if (card) fn(card);
    });
  };

  return (
    <Card>
      <CardHeader
        title={`${game.game_code} · ${game.game_label}`}
        description={`${TEMPLATE_GUIDE[game.game_code]}${hasCards ? "" : " This deck has no cards yet: it stays out of the published package until it has at least one."}`}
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
                {keyless + idlessChoices > 0 ? (
                  <span className="text-[11px] font-medium text-amber-dark">
                    {keyless > 0
                      ? `${keyless} card${keyless === 1 ? "" : "s"} still need${keyless === 1 ? "s" : ""} a key`
                      : ""}
                    {keyless > 0 && idlessChoices > 0 ? " · " : ""}
                    {idlessChoices > 0
                      ? `${idlessChoices} choice${idlessChoices === 1 ? "" : "s"} still need${idlessChoices === 1 ? "s" : ""} an id`
                      : ""}
                  </span>
                ) : null}
                <Button
                  disabled={!dirty || busy || keyless + idlessChoices > 0}
                  onClick={() => void save()}
                >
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
      <datalist id={datalistId}>
        {assets.map((a) => (
          <option key={a.id} value={a.asset_key}>
            {languageLabel(a.language)} · {a.file_uri.split("/").pop()}
          </option>
        ))}
      </datalist>
      <div className="space-y-5 px-5 py-5">
        {/* Deck settings */}
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="How the engine runs this game">
            <select
              value={deck.mode ?? ""}
              onChange={(e) => edit((d) => (d.mode = e.target.value as GameMode))}
              disabled={!canWrite}
              className={inputCls}
            >
              {(TEMPLATE_MODES[game.game_code] ?? []).map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Order in the session flow">
            <input
              value={order}
              onChange={(e) => {
                const n = Number.parseInt(e.target.value, 10);
                setOrder(Number.isNaN(n) ? 1 : Math.max(1, n));
                setDirty(true);
              }}
              inputMode="numeric"
              disabled={!canWrite}
              className={inputCls}
            />
          </Field>
          <div className="rounded-lg border border-border bg-offwhite/60 px-3 py-2">
            {isG05 ? (
              <>
                <p className="text-xs font-semibold text-teal-dark">
                  Skipping allowed and aggregate-only logging
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted">
                  Both are locked on for Family Promise: the household can skip, and
                  only counts are recorded, never names. The registry refuses a
                  Family Promise deck without them.
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold text-teal-dark">Skip allowed</p>
                <label className="mt-1 flex items-center gap-2 text-xs text-muted">
                  <input
                    type="checkbox"
                    checked={deck.skip_allowed}
                    disabled={!canWrite}
                    onChange={(e) => edit((d) => (d.skip_allowed = e.target.checked))}
                    className="h-4 w-4 accent-teal"
                  />
                  The group can skip this game
                </label>
              </>
            )}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <AssetKeyField
            moduleCode={moduleCode}
            value={deck.instruction_audio_asset_key}
            onChange={(next) => edit((d) => (d.instruction_audio_asset_key = next))}
            label="Spoken instruction (plays before the first card)"
            kind="audio"
            assets={assets}
            datalistId={datalistId}
            onUploaded={onSaved}
            disabled={!canWrite}
          />
          {usesClassify(game.game_code) ? (
            <div>
              <Field label="Buckets the group sorts into">
                <input
                  value={deck.categories.join(", ")}
                  onChange={(e) => edit((d) => (d.categories = e.target.value.split(",")))}
                  disabled={!canWrite}
                  className={inputCls}
                />
              </Field>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {["GO", "GROW", "GLOW"].map((bucket) => (
                  <button
                    key={bucket}
                    type="button"
                    disabled={!canWrite || deck.categories.includes(bucket)}
                    onClick={() => edit((d) => d.categories.push(bucket))}
                    className="rounded-full border border-teal bg-white px-2.5 py-1 text-[11px] font-medium text-teal transition-colors hover:bg-mint-soft disabled:opacity-40"
                  >
                    + {bucket}
                  </button>
                ))}
                <span className="self-center text-[11px] text-muted">
                  Buckets appear on each card&apos;s sort target.
                </span>
              </div>
            </div>
          ) : null}
        </div>

        {/* Cards */}
        {deck.cards.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-offwhite px-4 py-5 text-center">
            <p className="text-sm font-medium text-teal-dark">No cards yet</p>
            <p className="mt-1 text-xs text-muted">
              {canWrite
                ? "Add the first card: give it a key, the picture it shows, and the words or recording that go with it."
                : "An admin authors the cards: the picture each shows and the words or recording that go with it."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {deck.cards.map((card, i) => (
              <div key={`${card.key}-${i}`} className="rounded-xl border border-border bg-white px-4 py-4">
                <div className="flex flex-wrap items-center gap-3 border-b border-border pb-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-mint text-xs font-bold text-teal">
                    {i + 1}
                  </span>
                  <input
                    value={card.key}
                    onChange={(e) => editCard(i, (c) => (c.key = e.target.value))}
                    disabled={!canWrite}
                    spellCheck={false}
                    aria-label={`Card ${i + 1} key`}
                    aria-required="true"
                    placeholder="card_01"
                    className={`${inputCls} max-w-52 font-mono text-xs ${
                      canWrite && card.key.trim() === "" ? "border-amber" : ""
                    }`}
                  />
                  <input
                    value={card.label ?? ""}
                    onChange={(e) => editCard(i, (c) => (c.label = e.target.value))}
                    disabled={!canWrite}
                    placeholder="Authoring label (not shown on the tablet)"
                    aria-label={`Card ${i + 1} label`}
                    className={`${inputCls} max-w-72`}
                  />
                  {usesClassify(game.game_code) ? (
                    <span className="flex items-center gap-1">
                      {(["GO", "GROW", "GLOW"] as const).map((bucket) => (
                        <button
                          key={bucket}
                          type="button"
                          disabled={!canWrite}
                          onClick={() => editCard(i, (c) => (c.classify_target = bucket))}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            card.classify_target === bucket
                              ? "bg-teal text-white"
                              : "border border-border bg-white text-muted hover:bg-mint-soft"
                          }`}
                        >
                          {bucket}
                        </button>
                      ))}
                    </span>
                  ) : null}
                  {usesAction(game.game_code) ? (
                    <input
                      value={card.action_code ?? ""}
                      onChange={(e) =>
                        editCard(i, (c) => (c.action_code = e.target.value.toUpperCase()))
                      }
                      disabled={!canWrite}
                      spellCheck={false}
                      placeholder="ACT_WATER"
                      aria-label={`Card ${i + 1} action code`}
                      className={`${inputCls} max-w-40 font-mono text-xs`}
                    />
                  ) : null}
                  {canWrite ? (
                    <span className="ml-auto flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            edit((d) => {
                              if (i > 0) {
                                const [moved] = d.cards.splice(i, 1);
                                d.cards.splice(i - 1, 0, moved!);
                              }
                            })
                          }
                          disabled={i === 0}
                          aria-label={`Move card ${card.key} up`}
                          title="Move earlier in the deck"
                          className="rounded-lg border border-border bg-white px-2 py-1 text-xs text-teal-dark transition-colors hover:bg-mint-soft disabled:opacity-40"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            edit((d) => {
                              if (i < d.cards.length - 1) {
                                const [moved] = d.cards.splice(i, 1);
                                d.cards.splice(i + 1, 0, moved!);
                              }
                            })
                          }
                          disabled={i === deck.cards.length - 1}
                          aria-label={`Move card ${card.key} down`}
                          title="Move later in the deck"
                          className="rounded-lg border border-border bg-white px-2 py-1 text-xs text-teal-dark transition-colors hover:bg-mint-soft disabled:opacity-40"
                        >
                          ↓
                        </button>
                      </span>
                      <button
                        type="button"
                        onClick={() => edit((d) => d.cards.splice(i, 1))}
                        aria-label={`Remove card ${card.key}`}
                        className="text-xs font-medium text-rose hover:underline"
                      >
                        Remove card
                      </button>
                    </span>
                  ) : null}
                </div>

                <div className="mt-3 grid gap-4 md:grid-cols-2">
                  <AssetKeyField
                    moduleCode={moduleCode}
                    value={card.image_asset_key}
                    onChange={(next) => editCard(i, (c) => (c.image_asset_key = next))}
                    label="Picture this card shows"
                    kind="image"
                    assets={assets}
                    datalistId={datalistId}
                    onUploaded={onSaved}
                    disabled={!canWrite}
                  />
                  <AssetKeyField
                    moduleCode={moduleCode}
                    value={card.question_audio_asset_key}
                    onChange={(next) => editCard(i, (c) => (c.question_audio_asset_key = next))}
                    label={usesAction(game.game_code) ? "Spoken prompt for this card" : "Question played on this card"}
                    kind="audio"
                    assets={assets}
                    datalistId={datalistId}
                    onUploaded={onSaved}
                    disabled={!canWrite}
                  />
                  {usesClassify(game.game_code) ? (
                    <AssetKeyField
                      moduleCode={moduleCode}
                      value={card.explanation_audio_asset_key}
                      onChange={(next) => editCard(i, (c) => (c.explanation_audio_asset_key = next))}
                      label="Warm explanation on a wrong sort"
                      kind="audio"
                      assets={assets}
                      datalistId={datalistId}
                      onUploaded={onSaved}
                      disabled={!canWrite}
                      hint="Plays whether the sort was right or wrong. Never a penalty."
                    />
                  ) : null}
                  {usesReveal(game.game_code) || usesChoices(game.game_code) ? (
                    <Field label="English master prompt (facilitator guide only)">
                      <input
                        value={card.prompt_text_en ?? ""}
                        onChange={(e) => editCard(i, (c) => (c.prompt_text_en = e.target.value))}
                        disabled={!canWrite}
                        className={inputCls}
                      />
                    </Field>
                  ) : null}
                  {usesReveal(game.game_code) ? (
                    <Field
                      label="Answers read out on the back"
                      hint="One per line. Approved programme copy only."
                    >
                      <textarea
                        value={(card.answer_items_en ?? []).join("\n")}
                        onChange={(e) =>
                          editCard(i, (c) => (c.answer_items_en = e.target.value.split("\n")))
                        }
                        disabled={!canWrite}
                        rows={3}
                        className={inputCls}
                      />
                    </Field>
                  ) : null}
                  {usesAction(game.game_code) ? (
                    <Field label="Age band (care-plan cards only)" hint="Leave empty unless this deck filters by age.">
                      <select
                        value={card.age_band ?? ""}
                        onChange={(e) =>
                          editCard(i, (c) => (c.age_band = (e.target.value || null) as AgeBand | null))
                        }
                        disabled={!canWrite}
                        className={inputCls}
                      >
                        <option value="">All ages</option>
                        <option value="under_6m">Under 6 months</option>
                        <option value="6_to_23m">6 to 23 months</option>
                        <option value="24m_plus">24 months and older</option>
                      </select>
                    </Field>
                  ) : null}
                </div>

                {usesChoices(game.game_code) ? (
                  <div className="mt-4 rounded-lg bg-offwhite/70 px-3 py-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-teal-dark">
                        {game.game_code === "G02"
                          ? "What happens next: the choices on this card"
                          : "Who can help: the picks on this card"}
                      </p>
                      {canWrite ? (
                        <button
                          type="button"
                          onClick={() =>
                            editCard(i, (c) => {
                              c.choices = c.choices ?? [];
                              c.choices.push(newChoice((c.choices?.length ?? 0) + 1));
                            })
                          }
                          className="text-xs font-medium text-teal hover:underline"
                        >
                          + Add choice
                        </button>
                      ) : null}
                    </div>
                    {(card.choices ?? []).length === 0 ? (
                      <p className="mt-1 text-[11px] text-muted">
                        No choices yet. A card needs at least one for the group to pick from.
                      </p>
                    ) : (
                      <div className="mt-2 space-y-3">
                        {(card.choices ?? []).map((choice, ci) => (
                          <div key={`${choice.option_id}-${ci}`} className="rounded-lg border border-border bg-white px-3 py-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                value={choice.option_id}
                                onChange={(e) =>
                                  editCard(i, (c) => {
                                    const ch = c.choices?.[ci];
                                    if (ch) ch.option_id = e.target.value;
                                  })
                                }
                                disabled={!canWrite}
                                spellCheck={false}
                                aria-label={`Choice ${ci + 1} id`}
                                aria-required="true"
                                className={`${inputCls} max-w-44 font-mono text-xs ${
                                  canWrite && choice.option_id.trim() === ""
                                    ? "border-amber"
                                    : ""
                                }`}
                              />
                              {game.game_code === "G04" ? (
                                <label className="flex items-center gap-1.5 text-[11px] text-muted">
                                  <input
                                    type="checkbox"
                                    checked={choice.is_valid === true}
                                    disabled={!canWrite}
                                    onChange={(e) =>
                                      editCard(i, (c) => {
                                        const ch = c.choices?.[ci];
                                        if (ch) ch.is_valid = e.target.checked;
                                      })
                                    }
                                    className="h-4 w-4 accent-teal"
                                  />
                                  This helper can be a right answer
                                </label>
                              ) : null}
                              {canWrite ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    editCard(i, (c) => {
                                      c.choices?.splice(ci, 1);
                                    })
                                  }
                                  className="ml-auto text-xs font-medium text-rose hover:underline"
                                >
                                  Remove
                                </button>
                              ) : null}
                            </div>
                            <div className="mt-2 grid gap-3 md:grid-cols-2">
                              <AssetKeyField
                                moduleCode={moduleCode}
                                value={choice.image_asset_key}
                                onChange={(next) =>
                                  editCard(i, (c) => {
                                    const ch = c.choices?.[ci];
                                    if (ch) ch.image_asset_key = next;
                                  })
                                }
                                label="Choice picture"
                                kind="image"
                                assets={assets}
                                datalistId={datalistId}
                                onUploaded={onSaved}
                                disabled={!canWrite}
                              />
                              {game.game_code === "G02" ? (
                                <>
                                  <AssetKeyField
                                    moduleCode={moduleCode}
                                    value={choice.outcome_asset_key}
                                    onChange={(next) =>
                                      editCard(i, (c) => {
                                        const ch = c.choices?.[ci];
                                        if (ch) ch.outcome_asset_key = next;
                                      })
                                    }
                                    label="Outcome picture after this choice"
                                    kind="image"
                                    assets={assets}
                                    datalistId={datalistId}
                                    onUploaded={onSaved}
                                    disabled={!canWrite}
                                  />
                                  <AssetKeyField
                                    moduleCode={moduleCode}
                                    value={choice.outcome_audio_asset_key}
                                    onChange={(next) =>
                                      editCard(i, (c) => {
                                        const ch = c.choices?.[ci];
                                        if (ch) ch.outcome_audio_asset_key = next;
                                      })
                                    }
                                    label="Encouraging outcome recording"
                                    kind="audio"
                                    assets={assets}
                                    datalistId={datalistId}
                                    onUploaded={onSaved}
                                    disabled={!canWrite}
                                  />
                                </>
                              ) : null}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
        {canWrite ? (
          <Button
            variant="secondary"
            onClick={() => edit((d) => d.cards.push(newCard(d.cards.length + 1)))}
          >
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
