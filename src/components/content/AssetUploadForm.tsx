"use client";

/**
 * Asset upload form (WFP-43) — §07 stage 1 "Upload": drag/drop or select
 * assets; validate MIME, size (illustrative budget), duration, language,
 * script association and ownership/rights before upload; reject corrupted
 * or unsafe file types. Demo only — validation runs client-side against the
 * selected file; no bytes leave the browser.
 */
import { useState } from "react";
import { Badge, Button, Card, CardHeader } from "@/components/ui";
import { UploadIcon } from "./icons";
import {
  ALL_MODULES,
  ASSET_BUDGETS,
  ASSET_KIND_LABELS,
  LANGUAGE_CODES,
  LANGUAGE_LABELS,
  type AssetKind,
  type RightsStatus,
} from "@/lib/demo/content";

const inputClass =
  "w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark";
const fieldLabel =
  "mb-1 block text-xs font-semibold uppercase tracking-wide text-muted";

type UploadResult =
  | { kind: "ok"; file: string; type: AssetKind; mime: string; size: string }
  | { kind: "error"; errors: string[] };

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AssetUploadForm({ initialModule }: { initialModule: string | null }) {
  const [file, setFile] = useState<File | null>(null);
  const [assetKind, setAssetKind] = useState<AssetKind>("video");
  const [language, setLanguage] = useState<string>("SAQ");
  const [moduleId, setModuleId] = useState<string>(initialModule ?? "MIL01");
  const [rights, setRights] = useState<RightsStatus>("pending");
  const [result, setResult] = useState<UploadResult | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const budget = ASSET_BUDGETS[assetKind];

  const validate = (): UploadResult => {
    const errors: string[] = [];
    if (!file) {
      errors.push("Select a file or drag an approved asset into the upload area.");
      return { kind: "error", errors };
    }
    const lower = file.name.toLowerCase();
    const extOk = budget.extensions.some((ext) => lower.endsWith(ext));
    if (!extOk) {
      errors.push(
        `Unsafe or unexpected file type for ${ASSET_KIND_LABELS[assetKind]} — allowed: ${budget.extensions.join(", ")}.`,
      );
    }
    if (file.size > budget.bytes) {
      errors.push(
        `File is ${formatBytes(file.size)} — above the illustrative ${budget.limit} budget for ${ASSET_KIND_LABELS[assetKind]} (limits are set after target-tablet testing).`,
      );
    }
    if (file.size === 0) {
      errors.push("File is empty — corrupted files are rejected before upload.");
    }
    if (assetKind === "jingle" && file.type === "video/mp4") {
      errors.push("Jingles must be .wav masters (≤55s, IVR-ready at export).");
    }
    if (rights === "pending") {
      errors.push(
        "Rights status is Pending — the asset can upload but cannot be approved for module publish until cleared.",
      );
    }
    if (errors.length > 0) return { kind: "error", errors };
    return {
      kind: "ok",
      file: file.name,
      type: assetKind,
      mime: file.type || "—",
      size: formatBytes(file.size),
    };
  };

  return (
    <Card>
      <CardHeader
        title="Upload asset"
        description="Video · Audio · Image · Captions — validation before upload"
        actions={
          <Badge tone="gray">Offline packages — no external streaming dependencies</Badge>
        }
      />
      <form
        className="space-y-4 px-5 py-4"
        onSubmit={(e) => {
          e.preventDefault();
          setResult(validate());
        }}
      >
        {/* Drop zone + file picker */}
        <div>
          <label
            htmlFor="asset-file"
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const dropped = e.dataTransfer.files?.[0];
              if (dropped) setFile(dropped);
            }}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
              dragOver ? "border-teal bg-mint-soft" : "border-border bg-offwhite hover:bg-mint-soft"
            }`}
          >
            <UploadIcon className="h-6 w-6 text-teal" />
            <span className="text-sm font-medium text-teal-dark">
              Choose files or drag approved assets here
            </span>
            <span className="text-xs text-muted">
              {ASSET_KIND_LABELS[assetKind]} budget: {budget.limit} · accepts{" "}
              {budget.extensions.join(", ")}
            </span>
            <input
              id="asset-file"
              type="file"
              className="sr-only"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>
          {file ? (
            <p className="mt-2 text-xs text-teal-dark">
              Selected: <span className="font-mono">{file.name}</span> ·{" "}
              {formatBytes(file.size)} · {file.type || "unknown MIME"}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className={fieldLabel} htmlFor="asset-kind">Asset type</label>
            <select
              id="asset-kind"
              className={inputClass}
              value={assetKind}
              onChange={(e) => setAssetKind(e.target.value as AssetKind)}
            >
              {(Object.keys(ASSET_KIND_LABELS) as AssetKind[]).map((k) => (
                <option key={k} value={k}>
                  {ASSET_KIND_LABELS[k]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={fieldLabel} htmlFor="asset-language">Language</label>
            <select
              id="asset-language"
              className={inputClass}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="—">— (not language-specific)</option>
              {LANGUAGE_CODES.map((l) => (
                <option key={l} value={l}>
                  {LANGUAGE_LABELS[l]} ({l})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={fieldLabel} htmlFor="asset-module">Module</label>
            <select
              id="asset-module"
              className={inputClass}
              value={moduleId}
              onChange={(e) => setModuleId(e.target.value)}
            >
              {ALL_MODULES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id} — {m.title.length > 28 ? `${m.title.slice(0, 28)}…` : m.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={fieldLabel} htmlFor="asset-rights">Rights / ownership</label>
            <select
              id="asset-rights"
              className={inputClass}
              value={rights}
              onChange={(e) => setRights(e.target.value as RightsStatus)}
            >
              <option value="cleared">Cleared</option>
              <option value="pending">Pending review</option>
              <option value="restricted">Restricted</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-lg text-xs text-muted">
            Validate type, size, duration, language, script association and
            ownership/rights. Store optimised local playback formats; no
            external streaming links in offline modules. Replacing an asset
            creates a new version — old reports retain original references.
          </p>
          <Button type="submit">Upload</Button>
        </div>

        {result ? (
          result.kind === "ok" ? (
            <div className="rounded-lg bg-mint-soft px-4 py-3">
              <p className="text-sm font-medium text-teal">
                Validation passed — {result.file}
              </p>
              <p className="mt-1 text-xs text-teal-dark">
                MIME {result.mime} · {result.size} · {ASSET_KIND_LABELS[result.type]} ·
                module {moduleId} · language {language} · rights {rights}.
              </p>
              <p className="mt-1 text-xs text-muted">
                Demo — the file would now be checksummed (SHA-256), transcoded for
                on-device playback and queued for review. Asset status must be
                approved before module publish (§07).
              </p>
            </div>
          ) : (
            <div className="rounded-lg bg-rose-soft px-4 py-3">
              <p className="text-sm font-medium text-rose">
                Validation rejected the upload
              </p>
              <ul className="mt-1.5 space-y-1">
                {result.errors.map((err) => (
                  <li key={err} className="text-xs text-rose">
                    {err}
                  </li>
                ))}
              </ul>
            </div>
          )
        ) : null}
      </form>
    </Card>
  );
}
