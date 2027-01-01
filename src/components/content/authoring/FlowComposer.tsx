"use client";

/** Adding, renaming and removing screens. Changes reach tablets with the
 * next publish; the published version keeps its own order until then. */
import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/ui";
import {
  createModuleScreen,
  deleteModuleScreen,
  getScreenTemplates,
  patchModuleScreen,
  type ModuleScreenBlock,
  type ScreenTemplate,
} from "@/lib/api";
import { errorText, notify } from "@/lib/notify";
import { inputCls } from "./DeckEditor";
import { screenPurpose } from "./readiness";

export function AddScreenDialog({
  moduleCode,
  position,
  after,
  hasClose,
  onClose,
  onCreated,
}: {
  moduleCode: string;
  /** 1-based place the new screen takes. */
  position: number;
  /** Name of the screen it follows. */
  after: string | null;
  /** A session closes once. */
  hasClose: boolean;
  onClose: () => void;
  onCreated: (block: ModuleScreenBlock) => void;
}) {
  const [templates, setTemplates] = useState<ScreenTemplate[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    getScreenTemplates(moduleCode)
      .then((rows) => alive && setTemplates(rows))
      .catch((cause: unknown) => alive && setFailure(errorText(cause)));
    return () => {
      alive = false;
    };
  }, [moduleCode]);

  const choices = (templates ?? []).filter(
    (t) => t.block_type !== "module_card" && !(hasClose && t.block_type === "promise_close"),
  );

  const add = async () => {
    const template = choices.find((t) => t.block_type === picked);
    if (!template) return;
    setBusy(true);
    try {
      const block = await createModuleScreen(moduleCode, {
        block_type: template.block_type,
        position,
      });
      notify.success(`${template.label_en} added`);
      onCreated(block);
      onClose();
    } catch (cause) {
      notify.error("The screen was not added", cause);
      setBusy(false);
    }
  };

  return (
    <ConfirmDialog
      open
      title="Add a screen"
      description={after ? `It goes after ${after}.` : undefined}
      confirmLabel="Add screen"
      busy={busy}
      confirmDisabled={picked === null}
      onCancel={onClose}
      onConfirm={() => void add()}
    >
      {failure ? (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {failure}
        </p>
      ) : templates === null ? (
        <p className="mt-4 text-sm text-muted-foreground">Loading…</p>
      ) : (
        <fieldset className="mt-4 max-h-80 space-y-1 overflow-y-auto">
          <legend className="sr-only">Kind of screen</legend>
          {choices.map((t) => (
            <label
              key={t.block_type}
              className="flex cursor-pointer items-start gap-3 rounded-lg px-3 py-2 hover:bg-secondary/50 has-checked:bg-secondary"
            >
              <input
                type="radio"
                name="screen-kind"
                checked={picked === t.block_type}
                onChange={() => setPicked(t.block_type)}
                className="mt-1 size-4 accent-teal"
              />
              <span>
                <span className="block text-sm font-medium text-foreground">{t.label_en}</span>
                <span className="block text-sm text-muted-foreground">
                  {screenPurpose({ ...t, block_id: "", block_order: 0 })}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
    </ConfirmDialog>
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
  const next = draft.trim();

  const save = async () => {
    setBusy(true);
    try {
      await patchModuleScreen(moduleCode, target.blockId, { label_en: next });
      notify.success(`Renamed to ${next}`);
      onRenamed();
      onClose();
    } catch (cause) {
      notify.error("The screen was not renamed", cause);
      setBusy(false);
    }
  };

  return (
    <ConfirmDialog
      open
      title="Rename screen"
      description="Facilitators see this name at the top of the tablet."
      confirmLabel="Save name"
      busy={busy}
      confirmDisabled={next === "" || next === target.label}
      onCancel={onClose}
      onConfirm={() => void save()}
    >
      <input
        aria-label="Screen name"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        maxLength={120}
        className={`mt-4 ${inputCls}`}
      />
    </ConfirmDialog>
  );
}

export function RemoveScreenDialog({
  target,
  moduleCode,
  onClose,
  onRemoved,
}: {
  target: { blockId: string; label: string };
  moduleCode: string;
  onClose: () => void;
  onRemoved: () => void;
}) {
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try {
      const result = await deleteModuleScreen(moduleCode, target.blockId);
      const kept = result.orphaned_asset_keys.length;
      notify.success(`${target.label} removed`, {
        description:
          kept > 0
            ? `Its ${kept} file${kept === 1 ? " is" : "s are"} listed at the bottom of this page.`
            : undefined,
      });
      onRemoved();
      onClose();
    } catch (cause) {
      notify.error("The screen was not removed", cause);
      setBusy(false);
    }
  };

  return (
    <ConfirmDialog
      open
      title={`Remove ${target.label}?`}
      description="The session will skip this screen from the next publish. Its uploaded files are kept."
      confirmLabel="Remove screen"
      tone="danger"
      focusCancel
      busy={busy}
      onCancel={onClose}
      onConfirm={() => void remove()}
    />
  );
}
