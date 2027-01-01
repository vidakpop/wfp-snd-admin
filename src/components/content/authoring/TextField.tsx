"use client";

/**
 * Text a screen shows, in one language. The tablet reads the saved file, so
 * nothing changes there until Save and then a publish.
 */
import { useEffect, useState } from "react";
import {
  ApiError,
  getTextAsset,
  saveTextAsset,
  type AssetLanguage,
  type ScreenSlot,
} from "@/lib/api";
import { Button } from "@/components/ui";
import { languageLabel } from "@/components/content/module-meta";
import { notify, errorText } from "@/lib/notify";

export const textareaCls =
  "w-full rounded-lg border border-input bg-card px-3 py-2 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/80 focus-visible:border-primary disabled:bg-secondary/40";

interface SavedText {
  /** Null while it loads, or when it could not be read. */
  text: string | null;
  failure: string | null;
  /** There is saved text we could not read: saving would overwrite it unseen. */
  blocked: boolean;
}

/** Saved text for a key and language. */
export function useSavedText(
  moduleCode: string,
  key: string | null,
  language: string,
  exists: boolean,
  /** Changes whenever the stored file does. */
  version: string,
): SavedText {
  const wanted = exists && key !== null ? `${key}|${language}|${version}` : null;
  const [loaded, setLoaded] = useState<(SavedText & { id: string }) | null>(null);
  useEffect(() => {
    if (wanted === null || key === null) return;
    let alive = true;
    getTextAsset(moduleCode, key, language)
      .then((r) => alive && setLoaded({ id: wanted, text: r.content, failure: null, blocked: false }))
      .catch((cause: unknown) => {
        if (!alive) return;
        // An uploaded PDF or Word file has no text to edit here.
        const notText = cause instanceof ApiError && [404, 415, 422].includes(cause.status);
        setLoaded({
          id: wanted,
          text: null,
          failure: notText
            ? "This was uploaded as a file that cannot be edited here. Typing and saving replaces it."
            : `The saved text could not be read. ${errorText(cause)} Reload the page to edit it.`,
          blocked: !notText,
        });
      });
    return () => {
      alive = false;
    };
  }, [moduleCode, key, language, wanted]);
  if (wanted === null) return { text: "", failure: null, blocked: false };
  return loaded !== null && loaded.id === wanted
    ? loaded
    : { text: null, failure: null, blocked: false };
}

export function TextField({
  id,
  moduleCode,
  slot,
  label,
  hint,
  language,
  saved,
  failure,
  blocked,
  canWrite,
  onDraft,
  onDirty,
  onSaved,
}: {
  id: string;
  moduleCode: string;
  slot: ScreenSlot;
  label: string;
  hint?: string;
  language: AssetLanguage;
  /** From useSavedText. */
  saved: string | null;
  failure: string | null;
  blocked: boolean;
  canWrite: boolean;
  onDraft?: (text: string | null) => void;
  onDirty: (id: string, dirty: boolean) => void;
  onSaved: () => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** What the server now holds, known before the page re-reads it. */
  const [stored, setStored] = useState<string | null>(null);
  const base = stored ?? saved ?? "";
  const text = draft ?? base;
  const dirty = text !== base;

  const change = (next: string | null) => {
    setDraft(next);
    onDraft?.(next);
    onDirty(id, next !== null && next !== base);
  };
  useEffect(() => () => onDirty(id, false), [id, onDirty]);

  const save = async () => {
    if (slot.expected_key === null) return;
    setBusy(true);
    try {
      await saveTextAsset({
        moduleCode,
        assetKey: slot.expected_key,
        language,
        content: text,
      });
      notify.success(`${label} saved in ${languageLabel(language)}`);
      setStored(text);
      onDirty(id, false);
      onSaved();
    } catch (cause) {
      notify.error(`${label} was not saved`, cause);
    } finally {
      setBusy(false);
    }
  };

  const loading = saved === null && failure === null && draft === null;
  return (
    <div id={id} tabIndex={-1} className="scroll-mt-24 rounded-lg outline-none">
      <label className="block">
        <span className="text-sm font-medium text-foreground">
          {label}
          {slot.required ? null : (
            <span className="font-normal text-muted-foreground"> (optional)</span>
          )}
        </span>
        {hint ? <span className="mt-0.5 block text-sm text-muted-foreground">{hint}</span> : null}
        <textarea
          value={text}
          onChange={(e) => change(e.target.value)}
          disabled={!canWrite || loading || blocked || busy}
          rows={Math.min(Math.max(text.split("\n").length + 1, 4), 12)}
          placeholder={loading ? "Loading…" : `Nothing in ${languageLabel(language)} yet`}
          className={`mt-1.5 ${textareaCls}`}
        />
      </label>
      {failure ? <p className="mt-1 text-sm text-warning">{failure}</p> : null}
      {canWrite && dirty ? (
        <div className="mt-2 flex items-center gap-2">
          <Button onClick={() => void save()} disabled={busy || text.trim() === ""}>
            {busy ? "Saving…" : "Save text"}
          </Button>
          <Button variant="ghost" onClick={() => change(null)} disabled={busy}>
            Undo changes
          </Button>
        </div>
      ) : null}
    </div>
  );
}
