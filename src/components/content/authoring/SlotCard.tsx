"use client";

/**
 * One upload slot on a screen panel, authored IN PLACE (no page hop to
 * the asset library): plain label, destination copy, per-language rows
 * with an inline audio player when filled and an Upload/Replace button
 * that uploads immediately against the slot's canonical key. Optional
 * attachments (transcript, captions) render as indented child rows.
 *
 * The technical key (expected_key) stays visible but quiet - power users
 * reconcile uploads with it; staff never need to type it.
 */
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  getAssetFileBlob,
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

export function AudioPlayer({ assetId, language }: { assetId: string; language: string }) {
  // Object URLs keyed by asset id. After a Replace the id changes and the
  // new id simply has no entry yet, so the <audio> src can never sit on a
  // revoked URL; every URL minted here is revoked on unmount.
  const [urls, setUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    let alive = true;
    // The URL this effect run mints, revoked by this run's own cleanup
    // when the id changes or the player unmounts. Keyed by id in state
    // so a Replace (new id) never renders the previous revoked URL.
    let minted: string | null = null;
    (async () => {
      try {
        const blob = await getAssetFileBlob(assetId);
        if (!alive) return;
        minted = URL.createObjectURL(blob);
        setUrls((prev) => ({ ...prev, [assetId]: minted! }));
      } catch {
        /* the row still shows "Ready"; the player is a convenience */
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
      <span className="text-xs text-muted" aria-label={`${language} audio`}>
        Loading player…
      </span>
    );
  }
  return <audio controls preload="none" src={url} className="h-8 w-full max-w-72" />;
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
    <div className={indent ? "flex items-center gap-3 pl-11 pt-2" : "flex items-center gap-3 pt-2"}>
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
      {filled && asset && (slot.type === "audio" || slot.type === "image") ? (
        <AudioPlayer assetId={asset.id} language={language.label} />
      ) : null}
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
  const assetFor = (lang: string) =>
    assets.find(
      (a) =>
        a.asset_key === slot.expected_key &&
        a.language === lang &&
        slot.expected_key !== null,
    );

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
          <div className="mt-1">
            {languages.map((lang) => (
              <LanguageRow
                key={lang.code}
                moduleCode={moduleCode}
                slot={slot}
                language={lang}
                asset={assetFor(lang.code)}
                isAdmin={isAdmin}
                onChanged={onChanged}
              />
            ))}
          </div>
          {childSlots(slot).map((child) => (
            <div key={child.field} className="mt-3 rounded-lg bg-offwhite/70 px-3 py-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-teal-dark">↳ {child.label}</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-muted">Optional</span>
              </div>
              {languages.map((lang) => (
                <LanguageRow
                  key={lang.code}
                  moduleCode={moduleCode}
                  slot={child}
                  language={lang}
                  asset={assets.find(
                    (a) => a.asset_key === child.expected_key && a.language === lang.code,
                  )}
                  isAdmin={isAdmin}
                  onChanged={onChanged}
                  indent
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
