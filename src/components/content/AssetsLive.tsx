"use client";

/**
 * Media library — LIVE body (/content/assets, WFP-EP-1 "Asset upload UI").
 * Two sections, each with its own honest state:
 *
 *   - the upload card (ADMIN only — ME_READONLY gets a plain note, never
 *     hidden buttons): file picker (audio/video/image/document),
 *     module select
 *     from GET /admin/modules grouped by audience, asset_key validated
 *     against the server's own grammar, Samburu|Swahili language and an
 *     optional asset-type override. Submit streams the file through
 *     POST /admin/modules/{code}/assets/upload (useAdminMutation: busy
 *     state, indeterminate progress, verbatim 413/422/403 detail), then
 *     refreshes the library below without navigating away. Files above
 *     the server's 200 MiB cap are refused client-side with the same
 *     words the 413 carries — no bytes leave the browser.
 *
 *   - the library table (GET /admin/assets, both roles; newest first,
 *     limit 200): module + audience, key, type, language, size, sha256
 *     (short, full on hover), updated (EAT) and per-row preview/download.
 *     The file endpoint needs the Authorization header, so previews and
 *     downloads fetch the bytes as a Blob and mint an object URL: images
 *     preview inline, audio uses the browser's native player (no added
 *     libraries), video downloads — inline video players are out of
 *     scope for this story. No destructive row actions: the deletion
 *     endpoint is not part of this story's contract and none is invented.
 *
 * ?module= deep-links from a module's detail page; the select prefills
 * only when the code is a real registry module — never a fabricated
 * choice.
 */
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  type BadgeTone,
} from "@/components/ui";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { LoadErrorBanner } from "@/components/administration/LoadErrorBanner";
import { TableSkeleton } from "@/components/data/skeleton";
import { useAdminMutation } from "@/components/data/use-admin-mutation";
import {
  useLiveResource,
  type ResourcePhase,
} from "@/components/data/use-live-resource";
import { formatEatDateTime, titleCase } from "@/components/data/format";
import {
  ASSET_KEY_PATTERN,
  ASSET_UPLOAD_MAX_BYTES,
  ApiError,
  getAssetFileBlob,
  getAssets,
  getModules,
  uploadAsset,
  type AssetLanguage,
  type AssetListItem,
  type AssetType,
  type ModuleAsset,
} from "@/lib/api";
import { useSession } from "@/lib/auth/session";
import {
  AUDIENCE_TABS,
  audienceLabel,
  formatAssetSize,
  languageLabel,
  shortSha,
} from "@/components/content/module-meta";
import { UploadIcon } from "@/components/content/icons";

const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary";
const fieldLabel =
  "mb-1 block text-xs font-semibold uppercase tracking-wide text-muted";
const actionCls =
  "text-sm font-medium text-teal hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal disabled:pointer-events-none disabled:text-muted-foreground/60 disabled:hover:no-underline";

/** The server's own 413 wording, applied before any bytes leave: same
 * cap, same vocabulary (the server's copy adds how many bytes it had
 * received; client-side nothing was uploaded yet). */
const oversizeMessage = (sizeBytes: number): string =>
  `uploaded file exceeds the ${ASSET_UPLOAD_MAX_BYTES}-byte ` +
  `(${Math.round(ASSET_UPLOAD_MAX_BYTES / (1024 * 1024))} MiB) limit — ` +
  `the selected file is ${sizeBytes} bytes; it was not uploaded`;

/** Stored-file name from the registry's file_uri (…/MIL01/key__sw.png). */
const storedFileName = (fileUri: string): string =>
  fileUri.split("/").pop() || "asset";

/** Asset kind → badge tone (calm hues: kinds are facts, not statuses). */
const TYPE_TONE: Record<AssetListItem["asset_type"], BadgeTone> = {
  audio: "sky",
  video: "gray",
  image: "mint",
  document: "amber",
};

export function AssetsLive({
  initialModule,
  initialKey,
}: {
  initialModule: string | null;
  initialKey: string | null;
}) {
  const { user } = useSession();
  const isAdmin = user.role === "ADMIN";
  // The library is the page's primary resource; a mutation refresh keeps
  // the current rows on screen while the fresh registry state arrives.
  const resource = useLiveResource(() => getAssets());

  return (
    <>
      <div className="mb-3 flex justify-end">
        {resource.data !== null ? (
          <DataSourceChip source="live" />
        ) : resource.phase === "loading" ? (
          <DataSourceChip source="connecting" />
        ) : null}
      </div>

      {isAdmin ? (
        <AssetUploadCard
          initialModule={initialModule}
          initialKey={initialKey}
          onUploaded={resource.reload}
        />
      ) : (
        <UploadsAdminOnlyCard />
      )}

      <div className="mt-6">
        <AssetLibraryCard
          assets={resource.data}
          phase={resource.phase}
          error={resource.error}
          onRetry={resource.retry}
          isAdmin={isAdmin}
        />
      </div>
    </>
  );
}

/** ME_READONLY upload section — an honest note, not hidden buttons. */
function UploadsAdminOnlyCard() {
  return (
    <Card>
      <CardHeader
        title="Upload asset"
        description="Registering new media against a module is an administrator write."
      />
      <div className="px-5 py-8 text-center">
        <p className="text-sm font-semibold text-teal-dark">
          Uploads are administrator-only
        </p>
        <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-muted">
          Your role (M&amp;E read-only) can browse, preview and download the
          library below — the server refuses asset uploads for it on every
          request.
        </p>
      </div>
    </Card>
  );
}

/**
 * ADMIN-only upload card. One useAdminMutation drives the submit: busy
 * disables every control, an indeterminate progress bar plus a status
 * line narrate the stream, and the server's own detail (413, 422, 403)
 * is surfaced verbatim on failure. The module list is its own live
 * resource — while it loads the select says so, and if it fails the
 * card shows the retry banner instead of a dead form.
 */
function AssetUploadCard({
  initialModule,
  initialKey,
  onUploaded,
}: {
  initialModule: string | null;
  initialKey: string | null;
  onUploaded: () => void;
}) {
  const modulesResource = useLiveResource(() => getModules());
  const modules = modulesResource.data;

  const [file, setFile] = useState<File | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [moduleCode, setModuleCode] = useState("");
  const [moduleTouched, setModuleTouched] = useState(false);
  const [assetKey, setAssetKey] = useState("");
  const [keyTouched, setKeyTouched] = useState(false);
  const [language, setLanguage] = useState<"" | AssetLanguage>("");
  const [assetTypeOverride, setAssetTypeOverride] = useState<"" | AssetType>(
    "",
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [lastUpload, setLastUpload] = useState<ModuleAsset | null>(null);

  // ?module= prefill — derived at render, not set in an effect: the
  // select shows the deep-linked module only while it is a real registry
  // module and the user has not made their own choice (never a
  // fabricated selection; an unknown code leaves the select untouched).
  const prefillModule =
    !moduleTouched &&
    modules !== null &&
    initialModule !== null &&
    modules.some((m) => m.module_code === initialModule)
      ? initialModule
      : null;
  const selectedModule = moduleCode || prefillModule || "";

  // ?key= prefill — the canonical slot key deep-linked from a module's
  // session screen. Shown only while untouched and grammar-valid; the
  // user's own typing always wins.
  const prefillKey =
    !keyTouched && initialKey !== null && ASSET_KEY_PATTERN.test(initialKey)
      ? initialKey
      : null;
  const selectedKey = assetKey || prefillKey || "";

  const uploadAct = useAdminMutation(
    async () => {
      // validate() ran before run(); the guards only satisfy TS.
      if (file === null || language === "" || selectedModule === "") return;
      const asset = await uploadAsset({
        moduleCode: selectedModule,
        file,
        assetKey: selectedKey,
        language,
        assetType: assetTypeOverride === "" ? undefined : assetTypeOverride,
      });
      setLastUpload(asset);
      // The bytes are stored; the picker resets so the same file cannot
      // silently upload twice. The key/module stay for follow-up uploads
      // (the sw version of the same key, for example).
      setFile(null);
      setFileInputKey((k) => k + 1);
      setFieldErrors({});
    },
    {
      successMessage: "Asset uploaded — registered in the content registry.",
      onDone: onUploaded,
    },
  );

  const selectFile = (selected: File | null) => {
    setFile(selected);
    // A transcript/captions file cannot be derived server-side — select
    // document for it unless the user has already chosen a type.
    if (
      selected !== null &&
      assetTypeOverride === "" &&
      /\.(pdf|vtt|txt)$/i.test(selected.name)
    ) {
      setAssetTypeOverride("document");
    }
    const message =
      selected === null
        ? null
        : selected.size > ASSET_UPLOAD_MAX_BYTES
          ? oversizeMessage(selected.size)
          : selected.size === 0
            ? "The selected file is empty — the registry refuses it."
            : null;
    setFieldErrors((prev) => ({ ...prev, file: message ?? "" }));
  };

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) =>
      prev[field] ? { ...prev, [field]: "" } : prev,
    );
  };

  const validate = (next: Record<string, string>) => {
    if (file === null) {
      next.file = "Select an audio, video, image or document file to upload.";
    } else if (file.size === 0) {
      next.file = "The selected file is empty — the registry refuses it.";
    } else if (file.size > ASSET_UPLOAD_MAX_BYTES) {
      next.file = oversizeMessage(file.size);
    }
    if (!selectedModule) next.moduleCode = "Select the module.";
    // selectedKey, not the typed-only state: a deep-linked canonical key
    // passes validation the moment it lands (validate what submits).
    if (!ASSET_KEY_PATTERN.test(selectedKey)) {
      next.assetKey =
        "asset_key must be 1-64 characters of lowercase letters, digits or underscores";
    }
    if (!language) next.language = "Select the language.";
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (uploadAct.busy) return;
    const next: Record<string, string> = {};
    validate(next);
    setFieldErrors(next);
    if (Object.keys(next).length > 0) return;
    uploadAct.clear();
    setLastUpload(null);
    void uploadAct.run();
  };

  const busy = uploadAct.busy;

  if (modulesResource.phase === "error" && modulesResource.error !== null) {
    return (
      <Card>
        <CardHeader
          title="Upload asset"
          description="Streams the file to the registry (200 MiB cap); sha256 and size are computed server-side."
        />
        <div className="px-5 py-4">
          <LoadErrorBanner
            label="The module list"
            error={modulesResource.error}
            onRetry={modulesResource.retry}
          />
          <p className="mt-3 text-xs text-muted">
            The upload needs the registry&apos;s module list — Retry reloads
            it once the server responds.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader
        title="Upload asset"
        description="Streams the file to the registry (200 MiB cap); sha256 and size are computed server-side. Re-uploading the same asset key and language replaces the asset."
      />
      <form className="space-y-4 px-5 py-4" onSubmit={submit}>
        {/* Drop zone + file picker — accept mirrors the server's derive
            set; anything else reaches the server and gets its 422. */}
        <div>
          <label
            htmlFor="asset-file"
            onDragOver={(e) => {
              e.preventDefault();
              if (!busy) setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              if (busy) return;
              selectFile(e.dataTransfer.files?.[0] ?? null);
            }}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
              dragOver
                ? "border-teal bg-mint-soft"
                : "border-border bg-offwhite hover:bg-mint-soft"
            }`}
          >
            <UploadIcon className="h-6 w-6 text-teal" />
            <span className="text-sm font-medium text-teal-dark">
              Choose a file or drop it here
            </span>
            <span className="text-xs text-muted">
              Audio, video, image or document (PDF · WebVTT · text) · up
              to 200 MiB · larger files are refused before the upload
              starts
            </span>
            <input
              id="asset-file"
              key={fileInputKey}
              type="file"
              accept="audio/*,video/*,image/*,.pdf,.vtt,.txt"
              className="sr-only"
              disabled={busy}
              onChange={(e) => {
                selectFile(e.target.files?.[0] ?? null);
                e.target.value = "";
              }}
            />
          </label>
          {file !== null ? (
            <p className="mt-2 text-xs text-teal-dark">
              Selected: <span className="font-mono">{file.name}</span> ·{" "}
              {formatAssetSize(file.size)} · {file.type || "unknown content type"}
            </p>
          ) : null}
          {fieldErrors.file ? (
            <p
              role="alert"
              className="mt-1.5 text-xs font-medium text-warning"
            >
              {fieldErrors.file}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className={fieldLabel} htmlFor="asset-module">
              Module
            </label>
            <select
              id="asset-module"
              className={inputCls}
              value={selectedModule}
              disabled={modules === null || busy}
              onChange={(e) => {
                setModuleCode(e.target.value);
                setModuleTouched(true);
                clearFieldError("moduleCode");
              }}
            >
              <option value="">
                {modules === null ? "Loading modules…" : "Select module…"}
              </option>
              {modules === null
                ? null
                : AUDIENCE_TABS.map((tab) => {
                    const track = tab.value;
                    if (track === null) return null;
                    const group = modules.filter(
                      (m) => m.audience_track === track,
                    );
                    if (group.length === 0) return null;
                    return (
                      <optgroup key={track} label={tab.label}>
                        {group.map((m) => (
                          <option key={m.module_code} value={m.module_code}>
                            {m.module_code} — {m.title}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })}
            </select>
            {fieldErrors.moduleCode ? (
              <p role="alert" className="mt-1.5 text-xs font-medium text-warning">
                {fieldErrors.moduleCode}
              </p>
            ) : null}
          </div>

          <div>
            <label className={fieldLabel} htmlFor="asset-key">
              Asset key
            </label>
            <input
              id="asset-key"
              type="text"
              className={inputCls}
              value={selectedKey}
              placeholder="welcome_audio"
              disabled={busy}
              aria-invalid={fieldErrors.assetKey ? true : undefined}
              onChange={(e) => {
                setAssetKey(e.target.value);
                setKeyTouched(true);
                clearFieldError("assetKey");
              }}
            />
            {fieldErrors.assetKey ? (
              <p role="alert" className="mt-1.5 text-xs font-medium text-warning">
                {fieldErrors.assetKey}
              </p>
            ) : (
              <p className="mt-1 text-[11px] text-muted">
                Lowercase letters, digits and underscores (1–64).
              </p>
            )}
          </div>

          <div>
            <label className={fieldLabel} htmlFor="asset-language">
              Language
            </label>
            <select
              id="asset-language"
              className={inputCls}
              value={language}
              disabled={busy}
              onChange={(e) => {
                setLanguage(e.target.value as "" | AssetLanguage);
                clearFieldError("language");
              }}
            >
              <option value="">Select language…</option>
              <option value="samburu">{languageLabel("samburu")}</option>
              <option value="sw">{languageLabel("sw")}</option>
            </select>
            {fieldErrors.language ? (
              <p role="alert" className="mt-1.5 text-xs font-medium text-warning">
                {fieldErrors.language}
              </p>
            ) : null}
          </div>

          <div>
            <label className={fieldLabel} htmlFor="asset-type">
              Asset type (optional)
            </label>
            <select
              id="asset-type"
              className={inputCls}
              value={assetTypeOverride}
              disabled={busy}
              onChange={(e) =>
                setAssetTypeOverride(e.target.value as "" | AssetType)
              }
            >
              <option value="">Derive from the file</option>
              <option value="audio">Audio</option>
              <option value="video">Video</option>
              <option value="image">Image</option>
              <option value="document">Document — transcript · WebVTT</option>
            </select>
            <p className="mt-1 text-[11px] text-muted">
              Left derived, the server reads the content type (422 on
              unknowns). Documents — transcripts and captions — are always
              sent as their type: a PDF content type cannot be derived.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-lg text-xs text-muted">
            Upsert key: module + asset key + language — uploading the same
            combination replaces the stored file and re-pins its digest.
          </p>
          <span
            title={
              modules === null
                ? "The module list is still loading"
                : undefined
            }
          >
            <Button type="submit" disabled={busy || modules === null}>
              {busy ? "Uploading…" : "Upload asset"}
            </Button>
          </span>
        </div>

        {busy ? (
          <div role="status" aria-live="polite">
            <progress
              aria-label="Upload progress"
              className="h-1.5 w-full accent-teal"
            />
            <p className="mt-1.5 text-xs text-muted">
              Streaming {file?.name ?? "the file"} to the registry — the
              server computes its sha256 as the bytes arrive.
            </p>
          </div>
        ) : null}

        {lastUpload !== null ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border border-primary/25 bg-mint-soft px-3 py-2 text-xs font-medium text-teal"
          >
            Uploaded {lastUpload.asset_key} to {lastUpload.module_code} (
            {languageLabel(lastUpload.language)}) —{" "}
            {formatAssetSize(lastUpload.size_bytes)}, sha256{" "}
            <span className="font-mono">{shortSha(lastUpload.sha256)}…</span>
            <span className="mt-1 block font-normal text-muted">
              The library below shows the registry&apos;s newest state.
            </span>
          </div>
        ) : null}

        {uploadAct.message || uploadAct.error ? (
          <p
            role={uploadAct.error ? "alert" : "status"}
            aria-live="polite"
            className={
              uploadAct.error
                ? "rounded-lg border border-warning/40 bg-warning-soft px-3 py-2 text-xs font-medium text-warning"
                : "text-xs font-medium text-teal"
            }
          >
            {uploadAct.error ?? uploadAct.message}
          </p>
        ) : null}
      </form>
    </Card>
  );
}

/** The registered-asset library — honest per-state: skeleton on the
 * initial fetch, retry banner on failure, an explicit empty state, and
 * the registry's own rows otherwise (never a fabricated one). */
function AssetLibraryCard({
  assets,
  phase,
  error,
  onRetry,
  isAdmin,
}: {
  assets: AssetListItem[] | null;
  phase: ResourcePhase;
  error: ApiError | null;
  onRetry: () => void;
  isAdmin: boolean;
}) {
  return (
    <Card>
      <CardHeader
        title={
          assets === null
            ? "Asset library"
            : `Asset library — ${assets.length} registered`
        }
        description="Every asset registered across the registry's modules, newest first (the server caps the list at the 200 most recent)."
      />
      {phase === "error" && error !== null ? (
        <div className="px-5 py-4">
          <LoadErrorBanner
            label="The asset library"
            error={error}
            onRetry={onRetry}
          />
        </div>
      ) : assets === null ? (
        <TableSkeleton rows={6} cols={8} filterBar={false} />
      ) : assets.length === 0 ? (
        <EmptyState
          title="No assets registered yet"
          description={
            isAdmin
              ? "The first upload above populates the library."
              : "Assets appear here as administrators upload them."
          }
        />
      ) : (
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[68rem] text-left">
            <caption className="sr-only">
              Registered asset library — module, asset key, type, language,
              size, checksum, last update, preview and download
            </caption>
            <thead className="table-head">
              <tr>
                <th scope="col" className="px-4 py-3">Module</th>
                <th scope="col" className="px-4 py-3">Asset key</th>
                <th scope="col" className="px-4 py-3">Type</th>
                <th scope="col" className="px-4 py-3">Language</th>
                <th scope="col" className="px-4 py-3">Size</th>
                <th scope="col" className="px-4 py-3">SHA-256</th>
                <th scope="col" className="px-4 py-3">Updated</th>
                <th scope="col" className="px-4 py-3 text-right">
                  <span className="sr-only">Preview and download</span>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {assets.map((asset) => (
                <tr key={asset.id} className="table-row">
                  <td className="table-cell">
                    <Link
                      href={`/content/${asset.module_code}`}
                      className="font-mono text-sm font-semibold text-teal hover:underline"
                      title={asset.module_title}
                    >
                      {asset.module_code}
                    </Link>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {audienceLabel(asset.audience_track)}
                    </p>
                  </td>
                  <td className="table-cell">
                    <span
                      className="font-mono text-xs text-teal-dark"
                      title={asset.file_uri}
                    >
                      {asset.asset_key}
                    </span>
                  </td>
                  <td className="table-cell">
                    <Badge tone={TYPE_TONE[asset.asset_type]}>
                      {titleCase(asset.asset_type)}
                    </Badge>
                  </td>
                  <td className="table-cell text-sm" title={asset.language}>
                    {languageLabel(asset.language)}
                  </td>
                  <td className="table-cell text-sm tabular-nums">
                    {formatAssetSize(asset.size_bytes)}
                  </td>
                  <td className="table-cell">
                    <span
                      className="font-mono text-xs text-teal-dark"
                      title={asset.sha256}
                    >
                      {shortSha(asset.sha256)}…
                    </span>
                  </td>
                  <td className="table-cell text-xs tabular-nums text-muted">
                    {formatEatDateTime(asset.updated_at_utc)}
                  </td>
                  <td className="table-cell">
                    <AssetRowActions asset={asset} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="border-t border-border/70 px-5 py-3 text-xs text-muted-foreground">
        Assets are registered in the content registry · previews and
        downloads stream through the authed file endpoint · timestamps
        shown in EAT
      </p>
    </Card>
  );
}

/**
 * Per-row preview + download. The file endpoint requires the
 * Authorization header, so the bytes are fetched as a Blob and minted
 * into an object URL: images render an inline thumbnail, audio gets
 * the browser's native play/pause control (no added libraries), and
 * video downloads — inline video players are out of scope for this
 * story. The object URL is revoked when the preview closes or the row
 * unmounts, so previewed bytes never leak.
 */
function AssetRowActions({ asset }: { asset: AssetListItem }) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busyKind, setBusyKind] = useState<"preview" | "download" | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const urlRef = useRef<string | null>(null);

  const dropUrl = () => {
    if (urlRef.current !== null) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    setPreviewUrl(null);
  };
  useEffect(() => dropUrl, []);

  const failure = (cause: unknown, fallback: string): string =>
    cause instanceof ApiError
      ? cause.detail ?? cause.message
      : cause instanceof Error
        ? cause.message
        : fallback;

  const previewable =
    asset.asset_type === "image" || asset.asset_type === "audio";

  const togglePreview = async () => {
    setError(null);
    if (previewUrl !== null) {
      dropUrl();
      return;
    }
    setBusyKind("preview");
    try {
      const blob = await getAssetFileBlob(asset.id);
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setPreviewUrl(url);
    } catch (cause) {
      setError(failure(cause, "The preview could not be loaded."));
    } finally {
      setBusyKind(null);
    }
  };

  const download = async () => {
    setError(null);
    setBusyKind("download");
    try {
      const blob = await getAssetFileBlob(asset.id);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = storedFileName(asset.file_uri);
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      // The object URL is only needed for the click itself — revoke it
      // once the browser has taken the download.
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (cause) {
      setError(failure(cause, "The download failed."));
    } finally {
      setBusyKind(null);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="inline-flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
        {previewable ? (
          <button
            type="button"
            className={actionCls}
            disabled={busyKind !== null}
            onClick={() => void togglePreview()}
          >
            {busyKind === "preview"
              ? "Loading…"
              : previewUrl !== null
                ? "Hide preview"
                : "Preview"}
          </button>
        ) : null}
        <button
          type="button"
          className={actionCls}
          disabled={busyKind !== null}
          onClick={() => void download()}
        >
          {busyKind === "download" ? "Preparing…" : "Download"}
        </button>
      </div>

      {previewUrl !== null ? (
        asset.asset_type === "image" ? (
          /* eslint-disable-next-line @next/next/no-img-element -- authed object URL from the file endpoint, not a static asset next/image could optimize */
          <img
            src={previewUrl}
            alt={`Stored image preview of ${asset.asset_key}`}
            className="h-20 w-20 rounded-lg border border-border object-cover"
          />
        ) : (
          <audio controls src={previewUrl} className="h-8 max-w-[16rem]" />
        )
      ) : null}

      {error !== null ? (
        <p role="alert" className="text-xs font-medium text-warning">
          {error}
        </p>
      ) : null}
    </div>
  );
}
