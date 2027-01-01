"use client";

/**
 * Media library: find, play and download any uploaded file. Files are added
 * and replaced in the module, on the screen that uses them.
 */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Download, FileText, Image as ImageIcon, Music, Play, Search, Video, type LucideIcon } from "lucide-react";
import { Button, Card, EmptyState, FilterBar } from "@/components/ui";
import { LoadErrorBanner } from "@/components/administration/LoadErrorBanner";
import { TableSkeleton } from "@/components/data/skeleton";
import { useLiveResource } from "@/components/data/use-live-resource";
import { formatUtcDate } from "@/components/data/format";
import { getAssetFileBlob, getAssets, type AssetListItem, type AssetType } from "@/lib/api";
import { formatAssetSize, languageLabel } from "@/components/content/module-meta";
import { notify } from "@/lib/notify";
import { FileImage, releaseFiles, useFileUrl } from "./authoring/media";

const KINDS: Record<AssetType, { label: string; icon: LucideIcon }> = {
  image: { label: "Pictures", icon: ImageIcon },
  audio: { label: "Recordings", icon: Music },
  video: { label: "Videos", icon: Video },
  document: { label: "Text", icon: FileText },
};
/** The server returns the newest 200 and no more. */
const SERVER_LIMIT = 200;
const PAGE = 50;

const controlCls =
  "h-9 rounded-lg border border-input bg-card px-2.5 text-sm text-foreground hover:border-primary/40";

const fileName = (asset: AssetListItem) => asset.file_uri.split("/").pop() || asset.asset_key;

export function AssetsLive({ initialModule }: { initialModule: string | null }) {
  const resource = useLiveResource(() => getAssets());
  const [query, setQuery] = useState("");
  const [moduleCode, setModuleCode] = useState(initialModule ?? "");
  const [kind, setKind] = useState<AssetType | "">("");
  const [language, setLanguage] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [playing, setPlaying] = useState<string | null>(null);

  useEffect(() => releaseFiles, []);

  const all = useMemo(() => resource.data ?? [], [resource.data]);
  const modules = useMemo(
    () => [...new Map(all.map((a) => [a.module_code, a.module_title]))].sort(([a], [b]) => a.localeCompare(b)),
    [all],
  );
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter(
      (a) =>
        (moduleCode === "" || a.module_code === moduleCode) &&
        (kind === "" || a.asset_type === kind) &&
        (language === "" || a.language === language) &&
        (q === "" || `${a.asset_key} ${a.module_title} ${fileName(a)}`.toLowerCase().includes(q)),
    );
  }, [all, query, moduleCode, kind, language]);

  if (resource.error !== null && resource.data === null) {
    return <LoadErrorBanner label="The media library" error={resource.error} onRetry={resource.retry} />;
  }
  if (resource.data === null) return <TableSkeleton rows={8} cols={5} filterBar={false} />;

  const filtered = query !== "" || moduleCode !== "" || kind !== "" || language !== "";

  return (
    <>
      <FilterBar>
        <label className="relative">
          <span className="sr-only">Search files</span>
          <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search files"
            className={`${controlCls} w-56 pl-8`}
          />
        </label>
        <select aria-label="Module" value={moduleCode} onChange={(e) => setModuleCode(e.target.value)} className={`${controlCls} max-w-64`}>
          <option value="">All modules</option>
          {modules.map(([code, title]) => (
            <option key={code} value={code}>
              {code}, {title}
            </option>
          ))}
        </select>
        <select aria-label="Kind" value={kind} onChange={(e) => setKind(e.target.value as AssetType | "")} className={controlCls}>
          <option value="">All kinds</option>
          {(Object.keys(KINDS) as AssetType[]).map((k) => (
            <option key={k} value={k}>
              {KINDS[k].label}
            </option>
          ))}
        </select>
        <select aria-label="Language" value={language} onChange={(e) => setLanguage(e.target.value)} className={controlCls}>
          <option value="">All languages</option>
          {[...new Set(all.map((a) => a.language))].sort().map((l) => (
            <option key={l} value={l}>
              {languageLabel(l)}
            </option>
          ))}
        </select>
        <p className="ml-auto text-sm text-muted-foreground" role="status">
          {shown.length} file{shown.length === 1 ? "" : "s"}
        </p>
      </FilterBar>

      <Card>
        {shown.length === 0 ? (
          <EmptyState
            title={filtered ? "No files match" : "No files yet"}
            description={
              filtered ? "Change the search or the filters." : "Open a module and add files to its screens."
            }
          />
        ) : (
          <ul className="divide-y divide-border">
            {shown.slice(0, limit).map((asset) => (
              <FileRow
                key={asset.id}
                asset={asset}
                playing={playing === asset.id}
                onPlay={() => setPlaying((id) => (id === asset.id ? null : asset.id))}
              />
            ))}
          </ul>
        )}
      </Card>
      {shown.length > limit ? (
        <div className="mt-4 text-center">
          <Button variant="secondary" onClick={() => setLimit((n) => n + PAGE)}>
            Show {Math.min(PAGE, shown.length - limit)} more
          </Button>
        </div>
      ) : null}
      {all.length >= SERVER_LIMIT ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Only the {SERVER_LIMIT} newest files are listed. Open a module to see all of its files.
        </p>
      ) : null}
    </>
  );
}

function FileRow({ asset, playing, onPlay }: { asset: AssetListItem; playing: boolean; onPlay: () => void }) {
  const [busy, setBusy] = useState(false);
  const Icon = KINDS[asset.asset_type].icon;
  const playable = asset.asset_type === "audio" || asset.asset_type === "video";

  const download = async () => {
    setBusy(true);
    try {
      const url = URL.createObjectURL(await getAssetFileBlob(asset.id));
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName(asset);
      link.click();
      URL.revokeObjectURL(url);
      notify.success(`${fileName(asset)} downloaded`);
    } catch (cause) {
      notify.error("The file was not downloaded", cause);
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="px-5 py-3">
      <div className="flex items-center gap-4">
        <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-secondary text-muted-foreground">
          {asset.asset_type === "image" ? <FileImage asset={asset} alt="" /> : <Icon className="size-5" aria-hidden />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{asset.asset_key}</p>
          <p className="truncate text-sm text-muted-foreground">
            <Link href={`/content/${asset.module_code}`} className="hover:text-primary hover:underline">
              {asset.module_code}, {asset.module_title}
            </Link>
          </p>
        </div>
        <span className="hidden w-20 shrink-0 text-sm text-foreground sm:block">{languageLabel(asset.language)}</span>
        <span className="hidden w-44 shrink-0 text-right text-sm tabular-nums text-muted-foreground md:block">
          {formatAssetSize(asset.size_bytes)} · {formatUtcDate(asset.updated_at_utc)}
        </span>
        <span className="flex w-20 shrink-0 justify-end">
          {playable ? (
            <button
              type="button"
              onClick={onPlay}
              aria-expanded={playing}
              aria-label={`${playing ? "Close" : "Play"} ${asset.asset_key}`}
              className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              <Play className="size-4" aria-hidden />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void download()}
            disabled={busy}
            aria-label={`Download ${asset.asset_key}`}
            className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-40"
          >
            <Download className="size-4" aria-hidden />
          </button>
        </span>
      </div>
      {playing ? <Player asset={asset} /> : null}
    </li>
  );
}

function Player({ asset }: { asset: AssetListItem }) {
  const { url, failed } = useFileUrl(asset);
  if (failed) return <p className="mt-3 text-sm text-destructive">This file could not be opened.</p>;
  if (url === null) return <p className="mt-3 text-sm text-muted-foreground">Loading…</p>;
  return asset.asset_type === "video" ? (
    <video src={url} controls autoPlay className="mt-3 max-h-80 rounded-lg" />
  ) : (
    <audio src={url} controls autoPlay className="mt-3 w-full max-w-lg" />
  );
}
