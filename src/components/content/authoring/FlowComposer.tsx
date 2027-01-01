"use client";

/**
 * The flow composer: the dialogs behind "compose the session flow"
 * (add from template, rename, remove with orphan report). The rail
 * owns the buttons; this owns the guided journeys:
 *
 *   add      the template picker lists each screen KIND with its slot
 *            summary (what the screen needs) so staff choose with
 *            their eyes open, Coursera's "add section" pattern
 *   rename   one field, saved on confirm
 *   remove   destructive confirm; the response's orphaned keys are
 *            surfaced in the toast because assets are never silently
 *            cascade-deleted
 *
 * Every mutation lands on the ADMIN-only screens endpoints and the
 * caller reloads the rail; a published package keeps its frozen flow,
 * edits ship with the NEXT publish (the dialog says so).
 */
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/ui";
import {
  createModuleScreen,
  deleteModuleScreen,
  getScreenTemplates,
  patchModuleScreen,
  type ModuleScreenBlock,
  type ScreenTemplate,
} from "@/lib/api";

export function AddScreenDialog({
  moduleCode,
  position,
  onClose,
  onCreated,
}: {
  moduleCode: string;
  /** 1-based delivery slot the new screen occupies. */
  position: number;
  onClose: () => void;
  onCreated: (block: ModuleScreenBlock) => void;
}) {
  const [templates, setTemplates] = useState<ScreenTemplate[] | null>(null);
  const [busyType, setBusyType] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    getScreenTemplates(moduleCode)
      .then((rows) => {
        if (alive) setTemplates(rows);
      })
      .catch(() => {
        if (alive) setTemplates([]);
      });
    return () => {
      alive = false;
    };
  }, [moduleCode]);

  const add = async (template: ScreenTemplate) => {
    setBusyType(template.block_type);
    try {
      const block = await createModuleScreen(moduleCode, {
        block_type: template.block_type,
        position,
      });
      toast.success(`${template.label_en} added as ${block.block_id}`);
      onCreated(block);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add the screen");
    } finally {
      setBusyType(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add a screen"
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-4"
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-lg">
        <h2 className="text-base font-semibold text-foreground">Add a screen</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Pick the kind of screen to insert at position {position}. Every screen
          carries its own upload slots; a published package keeps its frozen
          flow, so this ships with the next publish.
        </p>
        {templates === null ? (
          <p className="mt-4 text-sm text-muted-foreground">Loading screen kinds…</p>
        ) : (
          <ul className="mt-4 max-h-80 space-y-2 overflow-y-auto">
            {templates.map((t) => (
              <li key={t.block_type}>
                <button
                  type="button"
                  disabled={busyType !== null}
                  onClick={() => void add(t)}
                  className="w-full rounded-lg border border-border bg-white px-4 py-3 text-left transition-colors hover:border-teal/50 hover:bg-mint-soft disabled:opacity-60"
                >
                  <span className="block text-sm font-semibold text-teal-dark">
                    {t.label_en}
                    {busyType === t.block_type ? " · adding…" : ""}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {t.slots.length === 0
                      ? "Facilitation only, runs from the session script"
                      : t.slots
                          .map((s) => s.label)
                          .join(" · ")}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary/60"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function RenameScreenDialog({
  target,
  moduleCode,
  onClose,
  onRenamed,
}: {
  target: { blockId: string; label: string };
  moduleCode: string;
  onClose: () => void;
  onRenamed: () => void;
}) {
  const [draft, setDraft] = useState(target.label);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const next = draft.trim();
    if (next.length === 0 || next === target.label) {
      onClose();
      return;
    }
    setBusy(true);
    try {
      await patchModuleScreen(moduleCode, target.blockId, { label_en: next });
      toast.success("Screen renamed");
      onRenamed();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not rename the screen");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ConfirmDialog
      open
      title="Rename this screen"
      description="The label staff see on the flow rail. The screen kind and its slots do not change."
      confirmLabel="Save"
      busy={busy}
      confirmDisabled={draft.trim().length === 0}
      onCancel={onClose}
      onConfirm={() => void save()}
    >
      <label className="mt-3 block">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">
          Label
        </span>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={120}
          className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm"
        />
      </label>
    </ConfirmDialog>
  );
}

export function RemoveScreenDialog({
  target,
  moduleCode,
  onClose,
  onRemoved,
}: {
  target: { blockId: string; label: string } | null;
  moduleCode: string;
  onClose: () => void;
  onRemoved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  if (!target) return null;

  const remove = async () => {
    setBusy(true);
    try {
      const result = await deleteModuleScreen(moduleCode, target.blockId);
      toast.success(
        result.orphaned_asset_keys.length > 0
          ? `Removed ${result.block_id}. ${result.orphaned_asset_keys.length} upload(s) it used are kept in the asset library.`
          : `Removed ${result.block_id}`,
      );
      onRemoved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove the screen");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ConfirmDialog
      open
      title={`Remove "${target.label}"?`}
      description="The screen leaves the NEXT publish; already-published packages keep their frozen flow. Uploads made against this screen stay in the asset library."
      confirmLabel="Remove screen"
      tone="danger"
      busy={busy}
      focusCancel
      onCancel={onClose}
      onConfirm={() => void remove()}
    />
  );
}
