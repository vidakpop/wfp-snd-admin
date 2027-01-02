"use client";

/**
 * Stored files in the workspace: loading them for the preview, and the one
 * upload field used for every picture, recording and video.
 *
 * The file endpoint needs the sign-in header, so bytes are fetched and shown
 * through an object URL. Addresses are shared for the life of the workspace
 * and released when it closes.
 */
import { useEffect, useRef, useState } from "react";
import { FileAudio, FileVideo, ImageIcon, Play, Upload } from "lucide-react";
import {
  ASSET_UPLOAD_MAX_BYTES,
  deleteAsset,
  getAssetFileBlob,
  uploadAsset,
  type AssetLanguage,
  type ModuleAsset,
} from "@/lib/api";
import { ConfirmDialog } from "@/components/ui";
import { notify } from "@/lib/notify";
import { formatAssetSize, languageLabel } from "@/components/content/module-meta";
import { withoutWhiteBackground } from "./clearBackground";
import { GOV_LANGUAGES } from "./coverage";
import { fileFor, keyState, type FilesByKey, type ItemState } from "./readiness";

/* --------------------------------------------------------- file store --- */

const urls = new Map<string, Promise<string>>();
// A replaced file keeps its id, so the digest is part of the address.
const urlKey = (asset: ModuleAsset) => `${asset.id}:${asset.sha256}`;

function loadUrl(asset: ModuleAsset): Promise<string> {
  const key = urlKey(asset);
  let url = urls.get(key);
  if (!url) {
    url = getAssetFileBlob(asset.id).then((blob) => URL.createObjectURL(blob));
    url.catch(() => urls.delete(key));
    urls.set(key, url);
  }
  return url;
}

export function releaseFiles(): void {
  for (const url of urls.values()) {
    url.then((u) => URL.revokeObjectURL(u)).catch(() => undefined);
  }
  urls.clear();
}

/** The file's address once loaded. `wanted` holds back large files. */
export function useFileUrl(
  asset: ModuleAsset | null,
  wanted = true,
): { url: string | null; failed: boolean } {
  const key = asset && wanted ? urlKey(asset) : null;
  const [loaded, setLoaded] = useState<{
    key: string;
    url: string | null;
  } | null>(null);
  useEffect(() => {
    if (key === null || asset === null) return;
    let alive = true;
    loadUrl(asset)
      .then((url) => alive && setLoaded({ key, url }))
      .catch(() => alive && setLoaded({ key, url: null }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const current = loaded !== null && loaded.key === key ? loaded : null;
  return { url: current?.url ?? null, failed: current !== null && current.url === null };
}

/** Picture that fills its box, or nothing while it loads. */
export function FileImage({
  asset,
  alt,
  className = "h-full w-full object-cover",
}: {
  asset: ModuleAsset | null;
  alt: string;
  className?: string;
}) {
  const { url } = useFileUrl(asset);
  if (url === null) return null;
  // eslint-disable-next-line @next/next/no-img-element -- signed-in object URL, not a static asset
  return <img src={url} alt={alt} className={className} />;
}

/** Nothing downloads until someone presses play: videos here can be large. */
function Player({ asset, kind }: { asset: ModuleAsset; kind: "audio" | "video" }) {
  const [wanted, setWanted] = useState(false);
  const { url, failed } = useFileUrl(asset, wanted);
  if (url !== null) {
    return kind === "video" ? (
      <video controls autoPlay src={url} className="mt-2 w-full rounded-lg bg-black" />
    ) : (
      <audio controls autoPlay src={url} className="mt-2 h-9 w-full" />
    );
  }
  return (
    <button
      type="button"
      onClick={() => setWanted(true)}
      disabled={wanted && !failed}
      className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-primary hover:bg-secondary/60 disabled:opacity-60"
    >
      <Play className="size-3.5" aria-hidden />
      {failed ? "Could not load. Try again" : wanted ? "Loading…" : "Play"}
    </button>
  );
}

/* -------------------------------------------------------------- state --- */

const STATE_LABEL: Record<ItemState, string> = {
  ready: "Ready",
  partial: "Some languages",
  missing: "Missing",
};

export function StateTag({
  state,
  label,
  quiet = false,
}: {
  state: ItemState;
  label?: string;
  /** Worth saying, but not a gap. */
  quiet?: boolean;
}) {
  return (
    <span
      className={`shrink-0 text-sm font-medium ${
        state === "ready" ? "text-primary" : quiet ? "text-muted-foreground" : "text-warning"
      }`}
    >
      {label ?? STATE_LABEL[state]}
    </span>
  );
}

/* -------------------------------------------------------------- delete --- */

/** Asks, then deletes one stored file. Open while there is an asset. */
export function DeleteFileDialog({
  moduleCode,
  asset,
  name,
  onClose,
  onDeleted,
}: {
  moduleCode: string;
  asset: ModuleAsset | null;
  name: string;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const remove = async () => {
    if (asset === null) return;
    setBusy(true);
    try {
      const result = await deleteAsset(moduleCode, asset.id);
      if (result.stale_published_package) {
        notify.warning("File deleted. Publish this module again.", {
          description:
            "Tablets that have not finished downloading the published version cannot sync until you do.",
        });
      } else {
        notify.success("File deleted");
      }
      onClose();
      onDeleted();
    } catch (cause) {
      notify.error("The file was not deleted", cause);
    } finally {
      setBusy(false);
    }
  };
  return (
    <ConfirmDialog
      open={asset !== null}
      title={asset ? `Delete ${name} (${languageLabel(asset.language)})?` : ""}
      description="This cannot be undone. If the published version includes it, you will need to publish the module again."
      confirmLabel="Delete file"
      tone="danger"
      focusCancel
      busy={busy}
      onConfirm={() => void remove()}
      onCancel={onClose}
    />
  );
}

/* -------------------------------------------------------- upload field --- */

const ACCEPT = { audio: "audio/*", video: "video/*", image: "image/*" } as const;
const NOUN = { audio: "recording", video: "video", image: "picture" } as const;
const ICON = { audio: FileAudio, video: FileVideo, image: ImageIcon } as const;

/** Where a file goes: the registry key it is stored under. */
export interface FileTarget {
  moduleCode: string;
  assetKey: string;
}

export function FileField({
  id,
  label,
  hint,
  kind,
  target,
  files,
  language,
  required = false,
  canWrite,
  onUploaded,
  onRemove,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  kind: "audio" | "video" | "image";
  target: FileTarget;
  files: FilesByKey;
  language: AssetLanguage;
  required?: boolean;
  canWrite: boolean;
  onUploaded: () => void;
  /** Offers to remove the file in this language. */
  onRemove?: (asset: ModuleAsset) => void;
  children?: React.ReactNode;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [clearWhite, setClearWhite] = useState(true);
  const byLanguage = files.get(target.assetKey);
  // A picture serves every language, so it is never "missing in Swahili".
  const file =
    kind === "image"
      ? fileFor(files, target.assetKey, language)
      : byLanguage?.get(language) ?? null;
  const others = GOV_LANGUAGES.filter(
    (l) => l.code !== language && byLanguage?.has(l.code),
  );
  const noun = NOUN[kind];
  const Icon = ICON[kind];
  const spoken = kind === "image" ? "" : `${languageLabel(language)} `;

  const upload = async (picked: File) => {
    if (!picked.type.startsWith(`${kind}/`)) {
      notify.error(`${label} was not uploaded`, new Error(`${picked.name} is not a ${noun}.`));
      return;
    }
    if (picked.size === 0 || picked.size > ASSET_UPLOAD_MAX_BYTES) {
      notify.error(
        `${label} was not uploaded`,
        new Error(
          picked.size === 0
            ? `${picked.name} is empty.`
            : `${picked.name} is ${formatAssetSize(picked.size)}. The limit is 200 MB.`,
        ),
      );
      return;
    }
    setBusy(true);
    await notify.run(
      {
        loading: `Uploading ${picked.name}…`,
        success: `${label}: ${spoken}${noun} ${file ? "replaced" : "uploaded"}`,
        error: `${label} was not uploaded`,
      },
      async () => {
        const languages: AssetLanguage[] =
          kind === "image" ? GOV_LANGUAGES.map((l) => l.code) : [language];
        const cleared =
          kind === "image" && clearWhite ? await withoutWhiteBackground(picked) : null;
        for (const code of languages) {
          await uploadAsset({ ...target, language: code, file: cleared ?? picked });
        }
      },
    );
    setBusy(false);
    // Also after a failure: part of a three-language picture may have landed.
    onUploaded();
  };

  const pick = () => inputRef.current?.click();

  return (
    <div id={id} tabIndex={-1} className="scroll-mt-24 rounded-lg outline-none">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-foreground">
          {label}
          {required ? null : (
            <span className="font-normal text-muted-foreground"> (optional)</span>
          )}
        </p>
        {required || file ? (
          <StateTag
            state={file ? "ready" : keyState(files, target.assetKey, kind === "image" ? "image" : "other") === "missing" ? "missing" : "partial"}
            // English is for review: the tablet does not wait for it.
            quiet={language === "en" && (byLanguage?.size ?? 0) > 0}
            label={file ? "Ready" : `No ${spoken}${noun}`.replace("  ", " ")}
          />
        ) : null}
      </div>
      {hint ? <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p> : null}

      <div
        onDragOver={(e) => {
          if (!canWrite || busy) return;
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const dropped = e.dataTransfer.files?.[0];
          if (dropped && canWrite && !busy) void upload(dropped);
        }}
        className={`mt-1.5 rounded-lg border px-3 py-2 ${
          dragging
            ? "border-primary bg-secondary"
            : file
              ? "border-border bg-card"
              : "border-dashed border-input bg-background"
        }`}
      >
        {file ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {kind === "image" ? (
              <span className="size-12 shrink-0 overflow-hidden rounded-md bg-secondary">
                <FileImage
                  asset={file}
                  alt={`${label} thumbnail`}
                  className="h-full w-full object-contain"
                />
              </span>
            ) : (
              <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            )}
            <span className="min-w-0 flex-1 text-sm text-muted-foreground">
              {formatAssetSize(file.size_bytes)}
              {file.duration_sec ? ` · ${Math.round(file.duration_sec)} s` : ""}
            </span>
            {kind === "image" ? null : <Player key={file.sha256} asset={file} kind={kind} />}
            {canWrite ? (
              <button
                type="button"
                onClick={pick}
                disabled={busy}
                className="h-8 rounded-lg px-2 text-sm font-medium text-primary hover:bg-secondary/60 disabled:opacity-60"
              >
                {busy ? "Uploading…" : "Replace"}
              </button>
            ) : null}
            {canWrite && onRemove ? (
              <button
                type="button"
                onClick={() => onRemove(file)}
                disabled={busy}
                className="h-8 rounded-lg px-2 text-sm font-medium text-destructive hover:bg-secondary/60 disabled:opacity-60"
              >
                Remove
              </button>
            ) : null}
          </div>
        ) : canWrite ? (
          <button
            type="button"
            onClick={pick}
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 py-2 text-sm font-medium text-primary disabled:opacity-60"
          >
            <Upload className="size-4" aria-hidden />
            {busy ? "Uploading…" : `Upload ${spoken}${noun}, or drop it here`}
          </button>
        ) : (
          <p className="py-1 text-sm text-muted-foreground">No file yet</p>
        )}
      </div>
      {kind !== "image" && !file && others.length > 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">
          The tablet uses {others[0]!.label} until this is added.
        </p>
      ) : null}
      {kind === "image" && canWrite ? (
        <label className="mt-1.5 flex w-fit items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={clearWhite}
            disabled={busy}
            onChange={(e) => setClearWhite(e.target.checked)}
            className="size-4 accent-primary"
          />
          Remove a white background
        </label>
      ) : null}
      {children}
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept={ACCEPT[kind]}
        aria-label={`${label} file`}
        onChange={(e) => {
          const picked = e.target.files?.[0];
          e.target.value = "";
          if (picked) void upload(picked);
        }}
      />
    </div>
  );
}
