"use client";

/**
 * Media library table (WFP-43) — walkthrough screen "Media upload and asset
 * library". Versioned assets with MIME, size, duration, checksum and rights
 * columns; client-side type/module filters. Replacing an asset creates a new
 * version — old reports retain original references.
 */
import Link from "next/link";
import { useState } from "react";
import { Badge, Card, CardHeader, EmptyState } from "@/components/ui";
import {
  ASSET_KIND_LABELS,
  type AssetKind,
  type AssetRecord,
  assetStateMeta,
  rightsMeta,
} from "@/lib/demo/content";

const KIND_FILTERS: { id: AssetKind | "all"; label: string }[] = [
  { id: "all", label: "All types" },
  { id: "video", label: ASSET_KIND_LABELS.video },
  { id: "audio", label: ASSET_KIND_LABELS.audio },
  { id: "image", label: ASSET_KIND_LABELS.image },
  { id: "jingle", label: ASSET_KIND_LABELS.jingle },
  { id: "captions", label: ASSET_KIND_LABELS.captions },
  { id: "game", label: ASSET_KIND_LABELS.game },
];

const chipBase = "rounded-full px-3 py-1 text-xs font-medium transition-colors";
const chipActive = "bg-teal text-white";
const chipIdle = "bg-white border border-border text-teal-dark hover:bg-mint-soft";

export function AssetLibrary({
  assets,
  initialModule,
}: {
  assets: AssetRecord[];
  initialModule: string | null;
}) {
  const [kind, setKind] = useState<AssetKind | "all">("all");
  const [moduleId, setModuleId] = useState<string>(initialModule ?? "all");

  const modules = Array.from(
    new Set(assets.map((a) => a.moduleId).filter((m): m is string => m !== null)),
  ).sort();

  const filtered = assets.filter(
    (a) =>
      (kind === "all" || a.kind === kind) &&
      (moduleId === "all" || a.moduleId === moduleId),
  );

  return (
    <Card>
      <CardHeader
        title="Module media assets"
        description={`${filtered.length} of ${assets.length} assets — versioned; the previous version stays reportable after replacement.`}
        actions={
          <label className="flex items-center gap-2 text-xs font-medium text-muted">
            Module
            <select
              aria-label="Filter by module"
              className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary"
              value={moduleId}
              onChange={(e) => setModuleId(e.target.value)}
            >
              <option value="all">All modules</option>
              {modules.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
        }
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-border/70 px-5 py-3">
        {KIND_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={kind === f.id}
            onClick={() => setKind(f.id)}
            className={`${chipBase} ${kind === f.id ? chipActive : chipIdle}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No assets match this filter"
          description="Adjust the type or module filter, or upload a new asset below."
        />
      ) : (
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[62rem]">
            <thead>
              <tr className="table-head">
                <th scope="col" className="px-4 py-3 text-left">File / asset</th>
                <th scope="col" className="px-4 py-3 text-left">Type</th>
                <th scope="col" className="px-4 py-3 text-left">Lang</th>
                <th scope="col" className="px-4 py-3 text-left">Version</th>
                <th scope="col" className="px-4 py-3 text-left">Size</th>
                <th scope="col" className="px-4 py-3 text-left">Duration</th>
                <th scope="col" className="px-4 py-3 text-left">Checksum</th>
                <th scope="col" className="px-4 py-3 text-left">Rights</th>
                <th scope="col" className="px-4 py-3 text-left">State</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => {
                const rights = rightsMeta(a.rights);
                const state = assetStateMeta(a.state);
                return (
                  <tr key={a.id} className="table-row">
                    <td className="table-cell max-w-[20rem]">
                      <p className="font-mono text-sm text-teal-dark">{a.file}</p>
                      <p className="mt-0.5 text-[11px] text-muted">{a.mime}</p>
                      {a.note ? (
                        <p className="mt-0.5 max-w-[16rem] text-[11px] text-muted">
                          {a.note}
                        </p>
                      ) : null}
                    </td>
                    <td className="table-cell">{ASSET_KIND_LABELS[a.kind]}</td>
                    <td className="table-cell">{a.language ?? "—"}</td>
                    <td className="table-cell font-mono text-xs">{a.version}</td>
                    <td className="table-cell">{a.size}</td>
                    <td className="table-cell">{a.duration}</td>
                    <td className="table-cell font-mono text-xs text-muted" title="SHA-256 (truncated display)">
                      {a.checksum}
                    </td>
                    <td className="table-cell">
                      <Badge tone={rights.tone}>{rights.label}</Badge>
                      {a.rightsNote ? (
                        <p className="mt-1 max-w-[10rem] text-[11px] leading-tight text-muted">
                          {a.rightsNote}
                        </p>
                      ) : null}
                    </td>
                    <td className="table-cell">
                      <Badge tone={state.tone}>{state.label}</Badge>
                      {a.moduleId ? (
                        <p className="mt-1 text-[11px] text-muted">
                          <Link
                            href={`/content/${a.moduleId}`}
                            className="font-mono text-teal hover:underline"
                          >
                            {a.moduleId}
                          </Link>
                        </p>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
