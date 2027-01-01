"use client";

/**
 * One upload slot on a screen panel, authored IN PLACE (no page hop to
 * the asset library). The slot TYPE decides the authoring form:
 *
 * - document slots (prompts, transcripts) are TEXT: one textarea per
 *   language with Save - the admin types the content, the backend writes
 *   the same .txt an upload would produce. No download/edit/upload
 *   round trip for text.
 * - image slots are language-neutral: one Upload fills every language
 *   (the same art serves Samburu, Swahili and English - pictures do not
 *   translate). Audio and video stay per-language, with an inline player
 *   when filled so the admin hears/sees what the tablet will play.
 *
 * The technical key (expected_key) stays visible but quiet - power users
 * reconcile uploads with it; staff never need to type it.
 */
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  getAssetFileBlob,
  getTextAsset,
  saveTextAsset,
  uploadAsset,
  type ModuleAsset,
  type ScreenSlot,
} from "@/lib/api";
import { childSlots, slotDestination, slotFilled, type GovLanguage } from "./coverage";

const TYPE_ICONS: Record<ScreenSlot["type"], string> = {
  video: "▶",
  audio: "♪",
  image: "▣",
  document: "≡",
  game_ref: "◈",
};

/** Inline preview for audio and video rows: fetches the stored bytes with
 *  the auth header (a bare src cannot), mints an object URL, revokes it on
 *  id change/unmount. A Replace changes the id, so a stale URL never
 *  renders. */
export function MediaPreview({
  assetId,
  kind,
}: {
  assetId: string;
  kind: "audio" | "video";
}) {
  const [urls, setUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    let alive = true;
    let minted: string | null = null;
    (async () => {
      try {
        const blob = await getAssetFileBlob(assetId);
        if (!alive) return;
        minted = URL.createObjectURL(blob);
        setUrls((prev) => ({ ...prev, [assetId]: minted! }));
      } catch {
        /* the row still shows "Ready"; the preview is a convenience */
      }
    })().catch(() => undefined);
    return () => {
      alive = false;
      if (minted !== null) URL.revokeObjectURL(minted);
    };
  }, [assetId]);

  const url = urls[assetId];
  if (url === undefined) {
    return (
      <span className="text-xs text-muted" aria-label="Loading preview">
        Loading preview…
      </span>
    );
  }
  if (kind === "video") {
    return (
      <video
        controls
        preload="metadata"
        src={url}
        className="mt-2 w-full max-w-72 rounded-lg border border-border"
      />
    );
  }
  return <audio controls preload="none" src={url} className="h-8 w-full max-w-72" />;
}

/** One textarea for a document slot's language: loads the saved text on
 *  mount, Save writes it through the text endpoint. */
function TextSlotRow({
  moduleCode,
  slot,
  language,
  filled,
  isAdmin,
  onChanged,
}: {
  moduleCode: string;
  slot: ScreenSlot;
  language: GovLanguage;
  filled: boolean;
  isAdmin: boolean;
  onChanged: () => void;
}) {
  const [text, setText] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const key = slot.expected_key;
  const isPrompts = slot.field === "prompts";

  useEffect(() => {
    /* Nothing to load until the slot has a saved/uploaded document; the
     * textarea starts empty and saving converts it to text authoring. */
    if (key === null || !filled) return;
    let alive = true;
    getTextAsset(moduleCode, key, language.code)
      .then((res) => {
        if (alive) {
          setText(res.content);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (alive) setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, [moduleCode, key, language.code, filled]);
  const ready = !filled || loaded;

  const save = async () => {
    if (key === null) return;
    setBusy(true);
    try {
      await saveTextAsset({
        moduleCode,
        assetKey: key,
        language: language.code,
        content: text,
      });
      toast.success(`${language.label} ${slot.label.toLowerCase()} saved`, {
        description: "It renders on this screen on the tablet.",
      });
      onChanged();
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "The save failed.";
      toast.error("The text was not saved", { description: message, duration: 8000 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-2">
      <div className="flex items-center gap-2">
        <span className="w-20 shrink-0 text-xs font-medium text-teal-dark">
          {language.label}
        </span>
        {filled ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 text-xs font-medium text-teal">
            ✓ Saved
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-soft px-2 py-0.5 text-xs font-medium text-amber-dark">
            Missing
          </span>
        )}
      </div>
      {isAdmin ? (
        <>
          <textarea
            value={ready ? text : ""}
            onChange={(e) => setText(e.target.value)}
            rows={isPrompts ? 5 : 6}
            disabled={key === null}
            placeholder={
              isPrompts
                ? "One prompt per line"
                : `${language.label} text…`
            }
            className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-ink placeholder:text-muted/70 focus:border-teal focus:outline-none"
          />
          <button
            type="button"
            onClick={() => void save()}
            disabled={busy || key === null || text.trim().length === 0}
            className="mt-1 rounded-lg bg-teal px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-teal-dark disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save"}
          </button>
        </>
      ) : loaded ? (
        <pre className="mt-1 whitespace-pre-wrap rounded-lg bg-offwhite px-3 py-2 text-xs text-ink">
          {text || "—"}
        </pre>
      ) : null}
    </div>
  );
}

/** One upload control for a language-neutral image slot: a single Upload
 *  fills every language (pictures do not translate). */
function ImageSlotRow({
  moduleCode,
  slot,
  languages,
  assets,
  isAdmin,
  onChanged,
}: {
  moduleCode: string;
  slot: ScreenSlot;
  languages: GovLanguage[];
  assets: ModuleAsset[];
  isAdmin: boolean;
  onChanged: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const filledCount = languages.filter((l) =>
    assets.some(
      (a) => a.asset_key === slot.expected_key && a.language === l.code,
    ),
  ).length;
  const complete = filledCount === languages.length;
  const one = assets.find((a) => a.asset_key === slot.expected_key);

  const upload = async (file: File) => {
    if (slot.expected_key === null) return;
    setBusy(true);
    try {
      // One file, every language: the same art serves all three. Uploads
      // run sequentially so a mid-way failure leaves the earlier ones
      // durable and reports which language it stopped at.
      for (const lang of languages) {
        await uploadAsset({
          moduleCode,
          assetKey: slot.expected_key,
          language: lang.code,
          file,
        });
      }
      toast.success("Image saved for every language", {
        description: "The tablet shows the same art in Samburu, Swahili and English.",
      });
      onChanged();
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "The upload failed.";
      toast.error("The image was not uploaded", { description: message, duration: 8000 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-3 pt-2">
      <span className="w-20 shrink-0 text-xs font-medium text-teal-dark">
        Image
      </span>
      {complete ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 text-xs font-medium text-teal">
          ✓ All languages
        </span>
      ) : filledCount > 0 ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-soft px-2 py-0.5 text-xs font-medium text-amber-dark">
          {filledCount} of {languages.length} languages
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-soft px-2 py-0.5 text-xs font-medium text-amber-dark">
          Missing
        </span>
      )}
      {one ? (
        <span className="text-xs text-muted">{one.file_uri.split("/").pop()}</span>
      ) : null}
      {isAdmin ? (
        <>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy || slot.expected_key === null}
            className="ml-auto rounded-lg border border-teal bg-white px-3 py-1.5 text-xs font-medium text-teal transition-colors hover:bg-mint-soft disabled:opacity-50"
          >
            {busy ? "Uploading…" : complete ? "Replace" : "Upload image"}
          </button>
          <input
            ref={inputRef}
            type="file"
            className="hidden"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void upload(file);
            }}
          />
        </>
      ) : null}
    </div>
  );
}

function LanguageRow({
  moduleCode,
  slot,
  language,
  asset,
  isAdmin,
  onChanged,
  indent,
}: {
  moduleCode: string;
  slot: ScreenSlot;
  language: GovLanguage;
  asset: ModuleAsset | undefined;
  isAdmin: boolean;
  onChanged: () => void;
  indent?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const filled = slotFilled(slot, language.code);

  const pick = () => inputRef.current?.click();

  const upload = async (file: File) => {
    if (slot.expected_key === null) return;
    setBusy(true);
    try {
      await uploadAsset({
        moduleCode,
        assetKey: slot.expected_key,
        language: language.code,
        file,
      });
      toast.success(`${language.label} ${slot.label.toLowerCase()} uploaded`, {
        description: "It plays on this screen on the tablet.",
      });
      onChanged();
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "The upload failed.";
      toast.error("The file was not uploaded", { description: message, duration: 8000 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={indent ? "pl-11" : ""}>
      <div className="flex items-center gap-3 pt-2">
        <span className="w-20 shrink-0 text-xs font-medium text-teal-dark">
          {language.label}
        </span>
        {filled ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 text-xs font-medium text-teal">
            ✓ Ready
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-soft px-2 py-0.5 text-xs font-medium text-amber-dark">
            Missing
          </span>
        )}
        {filled && asset ? (
          <span className="text-xs text-muted">{asset.file_uri.split("/").pop()}</span>
        ) : null}
        {isAdmin ? (
          <>
            <button
              type="button"
              onClick={pick}
              disabled={busy || slot.expected_key === null}
              className="ml-auto rounded-lg border border-teal bg-white px-3 py-1.5 text-xs font-medium text-teal transition-colors hover:bg-mint-soft disabled:opacity-50"
            >
              {busy ? "Uploading…" : filled ? "Replace" : `Upload ${language.label}`}
            </button>
            <input
              ref={inputRef}
              type="file"
              className="hidden"
              accept={slot.type === "audio" ? "audio/*" : slot.type === "video" ? "video/*" : slot.type === "image" ? "image/*" : ".pdf,.vtt,.txt,.docx"}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void upload(file);
              }}
            />
          </>
        ) : null}
      </div>
      {filled && asset && slot.type === "video" ? (
        <MediaPreview assetId={asset.id} kind="video" />
      ) : null}
      {filled && asset && slot.type === "audio" ? (
        <MediaPreview assetId={asset.id} kind="audio" />
      ) : null}
    </div>
  );
}

/** The authoring form for one slot's body, chosen by slot type. */
function SlotBody({
  moduleCode,
  slot,
  languages,
  assets,
  isAdmin,
  onChanged,
}: {
  moduleCode: string;
  slot: ScreenSlot;
  languages: GovLanguage[];
  assets: ModuleAsset[];
  isAdmin: boolean;
  onChanged: () => void;
}) {
  if (slot.type === "document") {
    return (
      <div className="mt-1">
        {languages.map((lang) => (
          <TextSlotRow
            key={lang.code}
            moduleCode={moduleCode}
            slot={slot}
            language={lang}
            filled={slotFilled(slot, lang.code)}
            isAdmin={isAdmin}
            onChanged={onChanged}
          />
        ))}
      </div>
    );
  }
  if (slot.type === "image") {
    return (
      <ImageSlotRow
        moduleCode={moduleCode}
        slot={slot}
        languages={languages}
        assets={assets}
        isAdmin={isAdmin}
        onChanged={onChanged}
      />
    );
  }
  return (
    <div className="mt-1">
      {languages.map((lang) => (
        <LanguageRow
          key={lang.code}
          moduleCode={moduleCode}
          slot={slot}
          language={lang}
          asset={assets.find(
            (a) =>
              a.asset_key === slot.expected_key && a.language === lang.code,
          )}
          isAdmin={isAdmin}
          onChanged={onChanged}
        />
      ))}
    </div>
  );
}

export function SlotCard({
  moduleCode,
  slot,
  screenName,
  languages,
  assets,
  isAdmin,
  onChanged,
}: {
  moduleCode: string;
  slot: ScreenSlot;
  screenName: string;
  languages: GovLanguage[];
  /** getModule().assets - joined by (asset_key, language) for players. */
  assets: ModuleAsset[];
  isAdmin: boolean;
  onChanged: () => void;
}) {
  return (
    <div className="rounded-xl border border-border bg-white px-4 py-3">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mint text-sm text-teal" aria-hidden>
          {TYPE_ICONS[slot.type]}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-teal-dark">{slot.label}</span>
            {slot.required ? (
              <span className="rounded-full bg-offwhite px-2 py-0.5 text-[11px] font-medium text-muted">Required</span>
            ) : (
              <span className="rounded-full bg-offwhite px-2 py-0.5 text-[11px] font-medium text-muted">Optional</span>
            )}
            {slot.expected_key ? (
              <span
                className="font-mono text-[11px] text-muted/70"
                title="The internal key uploads are registered under. You never type it."
              >
                {slot.expected_key}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            {slotDestination(slot, screenName)}
          </p>
          <SlotBody
            moduleCode={moduleCode}
            slot={slot}
            languages={languages}
            assets={assets}
            isAdmin={isAdmin}
            onChanged={onChanged}
          />
          {childSlots(slot).map((child) => (
            <div key={child.field} className="mt-3 rounded-lg bg-offwhite/70 px-3 py-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-teal-dark">↳ {child.label}</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-muted">Optional</span>
              </div>
              <SlotBody
                moduleCode={moduleCode}
                slot={child}
                languages={languages}
                assets={assets}
                isAdmin={isAdmin}
                onChanged={onChanged}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
