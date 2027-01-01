"use client";

/**
 * The module authoring workspace: one guided surface for the whole
 * authoring journey (Coursera's course shell + Open edX's outline).
 *
 *   header    inline-editable title & sequence order, plain status,
 *             honest content-ready meter across every screen
 *   rail      the session flow in delivery order with completeness dots
 *   canvas    the selected screen's panel - uploads happen IN the slot,
 *             never on a separate page
 *
 * On open, the workspace selects the first screen that still needs work,
 * so staff land exactly where the journey continues.
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Badge, ConfirmDialog } from "@/components/ui";
import { LoadErrorBanner } from "@/components/administration/LoadErrorBanner";
import { TableSkeleton } from "@/components/data/skeleton";
import { useLiveResource } from "@/components/data/use-live-resource";
import {
  deleteAsset,
  getModuleScreens,
  patchModule,
  patchModuleScreen,
  type ModuleDetail,
  type ModuleScreenBlock,
} from "@/lib/api";
import {
  ModuleStatusBadge,
  PublishableBadge,
  audienceLabel,
  languageLabel,
} from "@/components/content/module-meta";
import {
  GOV_LANGUAGES,
  consumedAssetKeys,
  moduleCompletion,
  screenCompletion,
} from "./coverage";
import { ScreenPanel } from "./ScreenPanel";
import { ScreenRail } from "./ScreenRail";
import {
  AddScreenDialog,
  RemoveScreenDialog,
  RenameScreenDialog,
} from "./FlowComposer";

/** Click-to-edit text: pencil reveals an input; save PATCHes, cancel
 * keeps the old value. The server's 422s (e.g. sequence clash) surface
 * as toasts, never silent. */
function EditableField({
  value,
  label,
  onSave,
  editable,
  wide,
}: {
  value: string;
  label: string;
  onSave: (next: string) => Promise<void>;
  editable: boolean;
  wide?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [busy, setBusy] = useState(false);

  if (!editable || !editing) {
    return (
      <span className="inline-flex items-center gap-2">
        <span>{value}</span>
        {editable ? (
          <button
            type="button"
            aria-label={`Edit ${label}`}
            onClick={() => {
              setDraft(value);
              setEditing(true);
            }}
            className="rounded-md p-1 text-xs text-muted transition-colors hover:bg-mint-soft hover:text-teal"
          >
            ✎
          </button>
        ) : null}
      </span>
    );
  }

  const save = async () => {
    const next = draft.trim();
    setBusy(true);
    try {
      await onSave(next);
      setEditing(false);
    } catch (cause) {
      toast.error(`${label} was not saved`, {
        description: cause instanceof Error ? cause.message : "The change was refused.",
        duration: 8000,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex items-center gap-2">
      <input
        autoFocus
        value={draft}
        disabled={busy}
        aria-label={label}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") void save();
          if (e.key === "Escape") {
            setDraft(value);
            setEditing(false);
          }
        }}
        className={`rounded-lg border border-teal/50 bg-white px-2 py-1 text-sm text-teal-dark ${wide ? "w-72" : "w-20"}`}
      />
      <button
        type="button"
        onClick={() => void save()}
        disabled={busy}
        className="rounded-lg bg-teal px-2.5 py-1 text-xs font-medium text-white disabled:opacity-50"
      >
        {busy ? "Saving…" : "Save"}
      </button>
      <button
        type="button"
        onClick={() => {
          setDraft(value);
          setEditing(false);
        }}
        className="text-xs text-muted hover:underline"
      >
        Cancel
      </button>
    </span>
  );
}

/** Uploads whose key matches no screen slot. They used to be invisible
 * in a slot-driven workspace (the library still counts them), so they
 * are surfaced here in plain words with an admin-only removal. */
function UnmatchedUploads({
  moduleCode,
  blocks,
  assets,
  isAdmin,
  onChanged,
}: {
  moduleCode: string;
  blocks: ModuleScreenBlock[];
  assets: ModuleDetail["assets"];
  isAdmin: boolean;
  onChanged: () => void;
}) {
  const keys = useMemo(() => consumedAssetKeys(blocks), [blocks]);
  const unmatched = useMemo(
    () => assets.filter((a) => !keys.has(a.asset_key)),
    [assets, keys],
  );
  const [pending, setPending] = useState<ModuleDetail["assets"][number] | null>(null);
  const [busy, setBusy] = useState(false);

  if (unmatched.length === 0) return null;

  const remove = async () => {
    if (pending === null) return;
    setBusy(true);
    try {
      await deleteAsset(moduleCode, pending.id);
      toast.success("Upload removed", {
        description: "It no longer counts towards this module's assets.",
      });
      setPending(null);
      onChanged();
    } catch (cause) {
      toast.error("The upload was not removed", {
        description: cause instanceof Error ? cause.message : "The registry refused.",
        duration: 8000,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-label="Uploads not shown on any screen"
      className="mb-4 rounded-xl border border-warning/40 bg-warning-soft px-5 py-4"
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-warning">
        {unmatched.length} upload{unmatched.length === 1 ? "" : "s"} not shown on any screen
      </p>
      <p className="mt-1 text-xs leading-relaxed text-teal-dark">
        These uploads are registered against this module but their key matches no screen
        slot, so the tablet will never show them. Uploads made in place on a screen always
        match. Admins can remove stray uploads here.
      </p>
      <ul className="mt-3 space-y-2">
        {unmatched.map((asset) => (
          <li
            key={asset.id}
            className="flex flex-wrap items-center gap-3 rounded-lg bg-white px-3 py-2"
          >
            <span className="font-mono text-xs text-teal-dark">{asset.asset_key}</span>
            <Badge tone="gray">{languageLabel(asset.language)}</Badge>
            <span className="text-xs text-muted">{asset.file_uri.split("/").pop()}</span>
            {isAdmin ? (
              <button
                type="button"
                onClick={() => setPending(asset)}
                className="ml-auto rounded-lg border border-warning bg-white px-3 py-1.5 text-xs font-medium text-warning transition-colors hover:bg-warning-soft"
              >
                Remove
              </button>
            ) : null}
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={pending !== null}
        title={pending === null ? "" : `Remove ${pending.asset_key}?`}
        description="This deletes the upload from the registry. The deletion is audited. Screens are never affected: this upload matches no screen."
        confirmLabel="Remove upload"
        tone="danger"
        busy={busy}
        onConfirm={() => void remove()}
        onCancel={() => setPending(null)}
      />
    </section>
  );
}

function ContentReadyMeter({ blocks }: { blocks: ModuleScreenBlock[] }) {
  const meter = moduleCompletion(blocks, GOV_LANGUAGES);
  const pct = meter.total === 0 ? 100 : Math.round((meter.filled / meter.total) * 100);
  return (
    <div className="min-w-56 flex-1 rounded-xl border border-border bg-white px-4 py-3">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">
          Content ready
        </p>
        <p className="text-sm font-semibold text-teal-dark">
          {meter.filled} of {meter.total} required uploads
        </p>
      </div>
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-2 h-2 w-full overflow-hidden rounded-full bg-offwhite"
      >
        <div
          className={`h-full rounded-full ${pct === 100 ? "bg-teal" : "bg-amber"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-1.5 text-xs text-muted">
        {meter.total === 0
          ? "This module runs from facilitation scripts, nothing to upload."
          : pct === 100
            ? "Every screen has its required media in every language."
            : `${meter.missingScreens} of ${meter.uploadScreens} upload screens still need files.`}
      </p>
    </div>
  );
}

export function ModuleAuthoring({
  module,
  isAdmin,
  onRefresh,
}: {
  module: ModuleDetail;
  isAdmin: boolean;
  /** Reloads the module (getModule) after header edits. */
  onRefresh: () => void;
}) {
  const screens = useLiveResource(() => getModuleScreens(module.module_code));
  const [clickedId, setClickedId] = useState<string | null>(null);
  /** Flow composition state: the dialogs live at this level because the
   *  rail only reports intents; mutations reload the rail + module. */
  const [addPosition, setAddPosition] = useState<number | null>(null);
  const [renameTarget, setRenameTarget] = useState<{
    blockId: string;
    label: string;
  } | null>(null);
  const [removeTarget, setRemoveTarget] = useState<{
    blockId: string;
    label: string;
  } | null>(null);
  const [composing, setComposing] = useState(false);

  const blocks = useMemo(() => screens.data ?? [], [screens.data]);

  // Land the author where work is still needed: until they pick a screen,
  // the workspace shows the first one with outstanding required uploads,
  // otherwise the course-map card. Derived, never an effect.
  const defaultId = useMemo(() => {
    if (blocks.length === 0) return null;
    const target =
      blocks.find((b) => {
        const c = screenCompletion(b, GOV_LANGUAGES);
        return c.total > 0 && !c.complete;
      }) ?? blocks[0];
    return target.block_id;
  }, [blocks]);

  const selectedId = clickedId ?? defaultId;
  const selected = blocks.find((b) => b.block_id === selectedId) ?? null;
  const selectedIndex = selected ? blocks.findIndex((b) => b.block_id === selected.block_id) : -1;

  const changed = () => {
    screens.reload();
    onRefresh();
  };

  const moveScreen = async (blockId: string, position: number) => {
    setComposing(true);
    try {
      await patchModuleScreen(module.module_code, blockId, { position });
      toast.success("Session flow reordered");
      setClickedId(blockId);
      changed();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not reorder the flow");
    } finally {
      setComposing(false);
    }
  };

  return (
    <>
      <nav
        className="mb-2 flex flex-wrap items-center gap-1.5 text-xs text-muted"
        aria-label="Breadcrumb"
      >
        <Link href="/content" className="hover:text-teal">
          Course library
        </Link>
        <span aria-hidden>/</span>
        <span>{audienceLabel(module.audience_track)}</span>
        <span aria-hidden>/</span>
        <span aria-current="page">{module.module_code}</span>
      </nav>

      <header className="mb-4 flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold text-teal-dark">
            <EditableField
              value={module.title}
              label="Module title"
              editable={isAdmin}
              wide
              onSave={async (next) => {
                await patchModule(module.module_code, { title: next });
                toast.success("Title saved");
                onRefresh();
              }}
            />
          </h1>
          <p className="mt-1 text-sm text-muted">
            {module.module_code} · {audienceLabel(module.audience_track)} · module{" "}
            <EditableField
              value={String(module.module_order)}
              label="Sequence order"
              editable={isAdmin}
              onSave={async (next) => {
                const order = Number.parseInt(next, 10);
                if (Number.isNaN(order) || order < 1) {
                  throw new Error("Order must be a whole number of 1 or more.");
                }
                await patchModule(module.module_code, { module_order: order });
                toast.success("Sequence saved");
                onRefresh();
              }}
            />{" "}
            in the sequence
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <ModuleStatusBadge status={module.status} />
            <PublishableBadge publishable={module.publishable} />
            <Badge tone="gray">{audienceLabel(module.audience_track)}</Badge>
            <Link href={`/content/publish?module=${module.module_code}`} className="text-xs font-medium text-teal hover:underline">
              Review &amp; publish →
            </Link>
          </div>
        </div>
        <ContentReadyMeter blocks={blocks} />
      </header>

      <UnmatchedUploads
        moduleCode={module.module_code}
        blocks={blocks}
        assets={module.assets}
        isAdmin={isAdmin}
        onChanged={changed}
      />

      <div className="flex flex-col gap-4 lg:flex-row">
        <ScreenRail
          moduleCode={module.module_code}
          blocks={blocks}
          languages={GOV_LANGUAGES}
          selectedId={selectedId}
          onSelect={setClickedId}
          status={module.status}
          isAdmin={isAdmin}
          onAdd={(position) => setAddPosition(position)}
          onMove={(blockId, position) => void moveScreen(blockId, position)}
          onRename={(block) =>
            setRenameTarget({ blockId: block.block_id, label: block.label_en })
          }
          onRemove={(block) =>
            setRemoveTarget({ blockId: block.block_id, label: block.label_en })
          }
        />

        <main className="min-w-0 flex-1">
          {screens.phase === "loading" ? (
            <TableSkeleton rows={6} cols={3} filterBar={false} />
          ) : screens.phase === "error" && screens.error !== null ? (
            <LoadErrorBanner
              label="The session screens"
              error={screens.error}
              onRetry={screens.retry}
            />
          ) : blocks.length === 0 ? (
            <div className="rounded-xl border border-border bg-white px-6 py-10 text-center">
              <p className="text-sm font-semibold text-teal-dark">
                No screens registered for this module yet
              </p>
              <p className="mt-1 text-sm text-muted">
                The session flow is seeded from the approved curriculum manifest. New modules receive their screens when the curriculum registry is extended.
              </p>
            </div>
          ) : selected ? (
            <ScreenPanel
              moduleCode={module.module_code}
              block={selected}
              screenIndex={selectedIndex}
              screenCount={blocks.length}
              languages={GOV_LANGUAGES}
              assets={module.assets}
              isAdmin={isAdmin}
              onChanged={changed}
            />
          ) : null}
        </main>
      </div>

      {addPosition !== null ? (
        <AddScreenDialog
          moduleCode={module.module_code}
          position={addPosition}
          onClose={() => setAddPosition(null)}
          onCreated={(block) => {
            setClickedId(block.block_id);
            changed();
          }}
        />
      ) : null}
      {renameTarget ? (
        <RenameScreenDialog
          target={renameTarget}
          moduleCode={module.module_code}
          onClose={() => setRenameTarget(null)}
          onRenamed={changed}
        />
      ) : null}
      {removeTarget ? (
        <RemoveScreenDialog
          target={removeTarget}
          moduleCode={module.module_code}
          onClose={() => setRemoveTarget(null)}
          onRemoved={() => {
            setClickedId(null);
            changed();
          }}
        />
      ) : null}
      <span aria-live="polite" className="sr-only">
        {composing ? "Updating the session flow" : ""}
      </span>
    </>
  );
}
