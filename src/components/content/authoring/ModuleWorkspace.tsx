"use client";

/**
 * One module, one page: the screens in order, the selected screen as the
 * tablet shows it, and the fields that fill it. Checking and publishing open
 * over the same page, so a gap is always one press from its fix.
 */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, Pencil } from "lucide-react";
import { Badge, Button, ConfirmDialog, EmptyState } from "@/components/ui";
import { LoadErrorBanner } from "@/components/administration/LoadErrorBanner";
import { TableSkeleton } from "@/components/data/skeleton";
import { useLiveResource } from "@/components/data/use-live-resource";
import {
  createModuleScreen,
  deleteAsset,
  getModuleGames,
  getModuleScreens,
  patchModule,
  patchModuleScreen,
  type AssetLanguage,
  type GameDeck,
  type ModuleAsset,
  type ModuleDetail,
  type ModuleGameOut,
  type ModuleScreenBlock,
} from "@/lib/api";
import {
  ModuleStatusBadge,
  audienceLabel,
  languageLabel,
} from "@/components/content/module-meta";
import { notify } from "@/lib/notify";
import { GOV_LANGUAGES, consumedAssetKeys } from "./coverage";
import { AddScreenDialog, RemoveScreenDialog, RenameScreenDialog } from "./FlowComposer";
import { PublishSheet } from "./PublishSheet";
import { ScreenFields } from "./ScreenFields";
import { ScreenRail } from "./ScreenRail";
import { TabletPreview } from "./TabletPreview";
import { inputCls } from "./DeckEditor";
import { releaseFiles } from "./media";
import { useSavedText } from "./TextField";
import {
  indexFiles,
  moduleReadiness,
  screenNames,
  screenPurpose,
  type Issue,
} from "./readiness";

/** The order every later session in the curriculum follows. */
const USUAL_SCREENS = [
  "welcome",
  "house_rules",
  "recap",
  "story",
  "reflect",
  "game",
  "promise_close",
];

const splitLines = (text: string) =>
  text.split("\n").map((l) => l.trim()).filter(Boolean);

/** A deck being edited. Kept after a save until the server's copy arrives,
 * so the page never flashes back to the old cards. */
interface DeckDraft {
  gameId: string;
  deck: GameDeck;
  savedOver: string | null;
}

/** Title and place in the sequence. */
function DetailsDialog({
  module,
  onClose,
  onSaved,
}: {
  module: ModuleDetail;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(module.title);
  const [order, setOrder] = useState(String(module.module_order));
  const [busy, setBusy] = useState(false);
  const place = /^\d+$/.test(order) ? Number(order) : 0;
  const save = async () => {
    setBusy(true);
    try {
      await patchModule(module.module_code, {
        ...(title.trim() !== module.title ? { title: title.trim() } : {}),
        ...(place !== module.module_order ? { module_order: place } : {}),
      });
      notify.success("Module details saved");
      onSaved();
      onClose();
    } catch (cause) {
      notify.error("The module details were not saved", cause);
      setBusy(false);
    }
  };
  const unchanged = title.trim() === module.title && place === module.module_order;
  return (
    <ConfirmDialog
      open
      title="Module details"
      confirmLabel="Save"
      busy={busy}
      confirmDisabled={title.trim() === "" || place < 1 || unchanged}
      onConfirm={() => void save()}
      onCancel={onClose}
    >
      <div className="mt-4 space-y-4">
        <label className="block text-sm font-medium text-foreground">
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} className={`mt-1.5 font-normal ${inputCls}`} />
        </label>
        <label className="block text-sm font-medium text-foreground">
          Place in the {audienceLabel(module.audience_track).toLowerCase()} sequence
          <input
            value={order}
            inputMode="numeric"
            onChange={(e) => setOrder(e.target.value)}
            className={`mt-1.5 max-w-24 font-normal ${inputCls}`}
          />
        </label>
      </div>
    </ConfirmDialog>
  );
}

/** Files nothing in the module uses. Shown only once screens AND games have
 * loaded: a partial answer would offer live media for deletion. */
function UnusedFiles({
  moduleCode,
  unused,
  canWrite,
  onChanged,
}: {
  moduleCode: string;
  unused: ModuleAsset[];
  canWrite: boolean;
  onChanged: () => void;
}) {
  const [pending, setPending] = useState<ModuleAsset | null>(null);
  const [busy, setBusy] = useState(false);
  if (unused.length === 0) return null;

  const remove = async () => {
    if (pending === null) return;
    setBusy(true);
    try {
      const result = await deleteAsset(moduleCode, pending.id);
      if (result.stale_published_package) {
        notify.warning("File deleted. Publish this module again.", {
          description:
            "Tablets that have not finished downloading the published version cannot sync until you do.",
        });
      } else {
        notify.success("File deleted");
      }
      setPending(null);
      onChanged();
    } catch (cause) {
      notify.error("The file was not deleted", cause);
    } finally {
      setBusy(false);
    }
  };

  return (
    <details className="mt-8 border-t border-border pt-4">
      <summary className="cursor-pointer text-sm font-medium text-foreground">
        {unused.length} file{unused.length === 1 ? "" : "s"} not used by any screen or game
      </summary>
      <ul className="mt-2 max-w-2xl divide-y divide-border">
        {unused.map((asset) => (
          <li key={asset.id} className="flex items-center gap-3 py-2">
            <span className="min-w-0 flex-1 truncate text-sm text-foreground">{asset.asset_key}</span>
            <span className="text-sm text-muted-foreground">{languageLabel(asset.language)}</span>
            {canWrite ? (
              <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setPending(asset)}>
                Delete
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={pending !== null}
        title={pending ? `Delete ${pending.asset_key} (${languageLabel(pending.language)})?` : ""}
        description="This cannot be undone. If the published version includes it, you will need to publish the module again."
        confirmLabel="Delete file"
        tone="danger"
        focusCancel
        busy={busy}
        onConfirm={() => void remove()}
        onCancel={() => setPending(null)}
      />
    </details>
  );
}

export function ModuleWorkspace({
  module,
  canWrite,
  initialScreen,
  initialCheck,
  onRefresh,
}: {
  module: ModuleDetail;
  canWrite: boolean;
  initialScreen: string | null;
  /** Arrive with "Check and publish" open. */
  initialCheck: boolean;
  onRefresh: () => void;
}) {
  const code = module.module_code;
  const screens = useLiveResource(() => getModuleScreens(code));
  const games = useLiveResource(() => getModuleGames(code));

  const [pickedId, setPickedId] = useState<string | null>(initialScreen);
  const [language, setLanguage] = useState<AssetLanguage>("samburu");
  const [cardIndex, setCardIndex] = useState<number | null>(null);
  const [deckDraft, setDeckDraft] = useState<DeckDraft | null>(null);
  const [promptDraft, setPromptDraft] = useState<string | null>(null);
  const [dirtyFields, setDirtyFields] = useState<ReadonlySet<string>>(new Set());
  const [checking, setChecking] = useState(initialCheck);
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState<ModuleScreenBlock | null>(null);
  const [removing, setRemoving] = useState<ModuleScreenBlock | null>(null);
  const [busy, setBusy] = useState(false);
  /** What to do once unsaved changes may go. */
  const [leaving, setLeaving] = useState<{ run: () => void } | null>(null);

  useEffect(() => releaseFiles, []);

  const blocks = useMemo(() => screens.data ?? [], [screens.data]);
  const allGames = useMemo(() => games.data ?? [], [games.data]);
  const files = useMemo(() => indexFiles(module.assets), [module.assets]);
  const names = useMemo(() => screenNames(blocks), [blocks]);
  const readiness = useMemo(
    () => moduleReadiness(blocks, allGames, files),
    [blocks, allGames, files],
  );
  const loaded = screens.data !== null && games.data !== null;

  // Until someone picks a screen, open the first one the tablet cannot show.
  const firstGap = readiness.issues.find((i) => i.level === "tablet")?.blockId;
  const [landedId, setLandedId] = useState<string | null>(null);
  if (loaded && landedId === null && blocks.length > 0) {
    setLandedId(firstGap ?? blocks[0]!.block_id);
  }
  const block =
    blocks.find((b) => b.block_id === pickedId) ??
    blocks.find((b) => b.block_id === landedId) ??
    blocks[0] ??
    null;

  /* ---- the game on this screen ---- */
  const gameCodeOf = (b: ModuleScreenBlock) =>
    b.slots.find((s) => s.type === "game_ref")?.game_code ?? null;
  const gameCode = block ? gameCodeOf(block) : null;
  const game: ModuleGameOut | null =
    gameCode === null ? null : allGames.find((g) => g.game_code === gameCode) ?? null;
  const draft =
    deckDraft !== null &&
    game !== null &&
    deckDraft.gameId === game.id &&
    (deckDraft.savedOver === null || deckDraft.savedOver === game.updated_at_utc)
      ? deckDraft
      : null;
  const deck = draft?.deck ?? game?.deck ?? null;
  const deckDirty = draft !== null && draft.savedOver === null;
  const boundTo = gameCode === null ? [] : blocks.filter((b) => gameCodeOf(b) === gameCode);

  /* ---- the questions on this screen ---- */
  const promptKey = block?.slots.find((s) => s.field === "prompts")?.expected_key ?? null;
  const promptFile = promptKey ? files.get(promptKey)?.get(language) : undefined;
  const savedPrompts = useSavedText(
    code,
    promptKey,
    language,
    promptFile !== undefined,
    promptFile?.sha256 ?? "",
  );

  /* ---- unsaved changes ---- */
  const unsaved = deckDirty || dirtyFields.size > 0;
  const markDirty = useCallback((id: string, dirty: boolean) => {
    setDirtyFields((prev) => {
      if (prev.has(id) === dirty) return prev;
      const next = new Set(prev);
      if (dirty) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);
  const dropChanges = () => {
    setDeckDraft(null);
    setPromptDraft(null);
    setDirtyFields(new Set());
  };
  const guard = (run: () => void) => {
    if (unsaved) setLeaving({ run });
    else run();
  };
  const passing = useRef(false);
  useEffect(() => {
    if (!unsaved) return;
    const onUnload = (e: BeforeUnloadEvent) => {
      if (!passing.current) e.preventDefault();
    };
    // Links out of the page ask first, like the screen list does.
    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement).closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement) || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (passing.current || link.target === "_blank" || link.origin !== window.location.origin) return;
      e.preventDefault();
      e.stopPropagation();
      setLeaving({
        run: () => {
          passing.current = true;
          link.click();
          passing.current = false;
        },
      });
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [unsaved]);

  /* ---- moving around ---- */
  const open = (blockId: string, card: number | null = null) => {
    setPickedId(blockId);
    setCardIndex(card);
    setPromptDraft(null);
    const url = new URL(window.location.href);
    url.searchParams.set("screen", blockId);
    url.searchParams.delete("check");
    window.history.replaceState(null, "", url);
  };
  const focusField = (fieldId: string) => {
    // The card's fields may only exist after this render.
    window.setTimeout(() => {
      const field = document.getElementById(fieldId);
      if (!field) return;
      field.scrollIntoView({ block: "center", behavior: "smooth" });
      const control = field.querySelector<HTMLElement>("textarea, select, button");
      (control ?? field).focus({ preventScroll: true });
    }, 60);
  };
  const openIssue = (issue: Issue) => {
    setChecking(false);
    const go = () => {
      open(issue.blockId, issue.cardIndex ?? null);
      focusField(issue.fieldId);
    };
    // Same deck, other card: nothing would be lost.
    if (issue.blockId === block?.block_id) go();
    else guard(go);
  };

  const changed = () => {
    screens.reload();
    games.reload();
    onRefresh();
  };

  /* ---- the order of screens ---- */
  const move = async (target: ModuleScreenBlock, toIndex: number, undoTo?: number) => {
    const from = blocks.findIndex((b) => b.block_id === target.block_id);
    setBusy(true);
    try {
      await patchModuleScreen(code, target.block_id, { position: toIndex + 1 });
      notify.clear("The screen was not moved");
      const name = names.get(target.block_id) ?? target.label_en;
      if (undoTo === undefined) {
        notify.success(`${name} moved`, {
          action: { label: "Undo", onClick: () => void move(target, from, toIndex) },
        });
      } else {
        notify.success(`${name} moved back`);
      }
      changed();
    } catch (cause) {
      notify.error("The screen was not moved", cause);
    } finally {
      setBusy(false);
    }
  };
  const addUsual = async () => {
    setBusy(true);
    await notify.run(
      {
        loading: "Adding the screens…",
        success: "Screens added. Fill them in from the top.",
        error: "Not every screen was added",
      },
      async () => {
        for (const block_type of USUAL_SCREENS) await createModuleScreen(code, { block_type });
      },
    );
    setBusy(false);
    changed();
  };

  /** New screens go after the one in view, and never after the close. */
  const addPosition = (() => {
    const close = blocks.findIndex((b) => b.block_type === "promise_close");
    const after = (block ? blocks.indexOf(block) : blocks.length - 1) + 1;
    return (close === -1 ? after : Math.min(after, close)) + 1;
  })();

  const unused = useMemo(() => {
    if (screens.data === null || games.data === null) return [];
    const used = consumedAssetKeys(screens.data, games.data.map((g) => g.deck));
    return module.assets.filter((a) => !used.has(a.asset_key));
  }, [screens.data, games.data, module.assets]);

  const edited =
    module.status === "published" &&
    [...module.assets, ...allGames].some((x) => x.updated_at_utc > module.updated_at_utc);
  const needsLanguage = block?.slots.some((s) => s.type !== "image") ?? false;
  const loadError = screens.error ?? games.error;

  return (
    <>
      <Link
        href="/content"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Course library
      </Link>

      <header className="mb-5 mt-1 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h1 className="text-pretty text-2xl font-semibold tracking-tight text-foreground">
              {module.title}
            </h1>
            {canWrite ? (
              <button
                type="button"
                onClick={() => setEditing(true)}
                aria-label="Edit module details"
                title="Edit module details"
                className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <Pencil className="size-4" aria-hidden />
              </button>
            ) : null}
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {code} · {audienceLabel(module.audience_track)}, module {module.module_order}
            <ModuleStatusBadge status={module.status} />
            {edited ? <Badge tone="amber">Changed since publishing</Badge> : null}
          </p>
        </div>
        <div className="flex items-center gap-4">
          {loaded && readiness.total > 0 ? (
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold tabular-nums text-foreground">
                {readiness.ready} of {readiness.total}
              </span>{" "}
              items ready
            </p>
          ) : null}
          <Button disabled={!loaded} onClick={() => setChecking(true)}>
            Check and publish
          </Button>
        </div>
      </header>

      {loadError !== null && !loaded ? (
        <LoadErrorBanner
          label="This module's screens"
          error={loadError}
          onRetry={() => {
            screens.retry();
            games.retry();
          }}
        />
      ) : !loaded ? (
        <TableSkeleton rows={6} cols={3} filterBar={false} />
      ) : block === null ? (
        <div className="rounded-xl border border-border bg-card">
          <EmptyState
            title="No screens yet"
            description="Start with the seven screens most sessions use, then add, move or remove any of them."
            action={
              canWrite ? (
                <div className="flex gap-2">
                  <Button disabled={busy} onClick={() => void addUsual()}>
                    Add the usual screens
                  </Button>
                  <Button variant="secondary" disabled={busy} onClick={() => setAdding(true)}>
                    Add one screen
                  </Button>
                </div>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)_22.5rem]">
          <div className="lg:sticky lg:top-4 lg:row-span-2 lg:max-h-[calc(100dvh-2rem)] lg:self-start lg:overflow-y-auto">
            <ScreenRail
              blocks={blocks}
              names={names}
              readiness={readiness.byScreen}
              selectedId={block.block_id}
              canWrite={canWrite}
              busy={busy}
              onSelect={(id) => {
                if (id !== block.block_id) guard(() => open(id));
              }}
              onAdd={() => guard(() => setAdding(true))}
              onMove={(b, to) => void move(b, to)}
              onRename={setRenaming}
              onRemove={setRemoving}
            />
          </div>

          <section aria-label="Tablet preview" className="min-w-0 xl:sticky xl:top-4 xl:self-start">
            <div className="mb-3">
              <h2 className="text-base font-semibold text-foreground">{names.get(block.block_id)}</h2>
              <p className="text-sm text-muted-foreground">{screenPurpose(block)}</p>
            </div>
            <TabletPreview
              module={module}
              block={block}
              name={names.get(block.block_id) ?? block.label_en}
              position={blocks.filter((b) => b.block_type !== "module_card").indexOf(block)}
              count={blocks.filter((b) => b.block_type !== "module_card").length}
              files={files}
              language={language}
              prompts={splitLines(promptDraft ?? savedPrompts.text ?? "")}
              deck={deck}
              gameCode={gameCode}
              cardIndex={cardIndex}
              onPickCard={(i) => {
                setCardIndex(i);
                if (i !== null) focusField(`card-${i}-image`);
              }}
              onPickField={(fieldId) => {
                // The one-by-one games show a card before any is picked.
                const shown = /^card-(\d+)-/.exec(fieldId);
                if (shown) setCardIndex(Number(shown[1]));
                focusField(fieldId);
              }}
            />
          </section>

          <section aria-label="This screen" className="min-w-0 lg:col-start-2 xl:col-start-3">
            {needsLanguage ? (
              <div role="group" aria-label="Language" className="mb-5 flex rounded-lg bg-secondary p-1">
                {GOV_LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    aria-pressed={language === l.code}
                    onClick={() => {
                      if (language === l.code) return;
                      const go = () => {
                        setPromptDraft(null);
                        setLanguage(l.code);
                      };
                      // Cards hold every language; only typed text is at stake.
                      if (dirtyFields.size > 0) guard(go);
                      else go();
                    }}
                    className={`h-8 flex-1 rounded-md text-sm font-medium ${
                      language === l.code
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            ) : null}
            <ScreenFields
              key={block.block_id}
              moduleCode={code}
              block={block}
              language={language}
              files={files}
              canWrite={canWrite}
              onPromptDraft={setPromptDraft}
              onDirty={markDirty}
              onChanged={changed}
              game={{
                current: game,
                all: allGames,
                sharedWith: boundTo
                  .filter((b) => b.block_id !== block.block_id)
                  .map((b) => names.get(b.block_id) ?? b.label_en),
                boundTo: boundTo.map((b) => b.block_id),
                deck,
                dirty: deckDirty,
                cardIndex,
                onDeck: (next) =>
                  setDeckDraft(
                    next === null || game === null
                      ? null
                      : { gameId: game.id, deck: next, savedOver: null },
                  ),
                onDeckSaved: () =>
                  setDeckDraft((d) =>
                    d === null || game === null ? null : { ...d, savedOver: game.updated_at_utc },
                  ),
                onPickCard: setCardIndex,
              }}
            />
          </section>
        </div>
      )}

      {loaded ? (
        <UnusedFiles moduleCode={code} unused={unused} canWrite={canWrite} onChanged={changed} />
      ) : null}

      {loaded ? (
        <PublishSheet
          open={checking}
          onOpenChange={setChecking}
          module={module}
          issues={readiness.issues}
          names={names}
          unsaved={unsaved}
          canWrite={canWrite}
          onOpenIssue={openIssue}
          onChanged={changed}
        />
      ) : null}

      <ConfirmDialog
        open={leaving !== null}
        title="Leave without saving?"
        description="Your changes on this screen have not been saved."
        confirmLabel="Leave without saving"
        tone="danger"
        focusCancel
        onCancel={() => setLeaving(null)}
        onConfirm={() => {
          const next = leaving;
          setLeaving(null);
          dropChanges();
          next?.run();
        }}
      />
      {editing ? (
        <DetailsDialog module={module} onClose={() => setEditing(false)} onSaved={onRefresh} />
      ) : null}
      {adding ? (
        <AddScreenDialog
          moduleCode={code}
          position={addPosition}
          after={
            addPosition >= 2 && blocks[addPosition - 2]
              ? names.get(blocks[addPosition - 2]!.block_id) ?? null
              : null
          }
          hasClose={blocks.some((b) => b.block_type === "promise_close")}
          onClose={() => setAdding(false)}
          onCreated={(created) => {
            changed();
            open(created.block_id);
          }}
        />
      ) : null}
      {renaming ? (
        <RenameScreenDialog
          target={{ blockId: renaming.block_id, label: names.get(renaming.block_id) ?? renaming.label_en }}
          moduleCode={code}
          onClose={() => setRenaming(null)}
          onRenamed={changed}
        />
      ) : null}
      {removing ? (
        <RemoveScreenDialog
          target={{ blockId: removing.block_id, label: names.get(removing.block_id) ?? removing.label_en }}
          moduleCode={code}
          onClose={() => setRemoving(null)}
          onRemoved={() => {
            if (removing.block_id === block?.block_id) {
              dropChanges();
              setPickedId(null);
              setLandedId(null);
              setCardIndex(null);
            }
            changed();
          }}
        />
      ) : null}
    </>
  );
}
