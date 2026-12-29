/**
 * Read-aloud audio mapping (ticket WFP-41): per screen key, the attached
 * pre-recorded narration asset with its mandatory coverage flag, duration,
 * version and logged replays. Approved narration only — no online TTS.
 */
import { Fragment } from "react";
import { Badge, Card, CardHeader, EmptyState } from "@/components/ui";
import {
  formatDuration,
  SHARED_MODULE_ID,
  moduleTitle,
  type MatrixRow,
} from "@/lib/demo/languages";
import { AudioStatusChip } from "./statusChips";

const groupLabel = (moduleId: string): string =>
  moduleId === SHARED_MODULE_ID ? "Shared UI & help" : `${moduleId} · ${moduleTitle(moduleId)}`;

export function ReadAloudMappingTable({
  rows,
  languageName,
  configured,
}: {
  rows: MatrixRow[];
  languageName: string;
  configured: boolean;
}) {
  const hasAnyAsset = rows.some((row) => row.coverage.asset !== null);
  return (
    <Card>
      <CardHeader
        title={`Read-aloud audio mapping — ${languageName}`}
        description="Approved pre-recorded narration attached per content/screen key — no online or on-device text-to-speech. Replays are counted from synced playback events."
      />
      {rows.length === 0 || !hasAnyAsset ? (
        <EmptyState
          title="No narration uploaded"
          description={`No read-aloud assets are recorded for ${languageName} yet. Upload approved pre-recorded narration per screen key.`}
        />
      ) : (
        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[880px] text-left">
            <thead className="table-head">
              <tr>
                <th scope="col" className="px-4 py-2.5">Screen key</th>
                <th scope="col" className="px-4 py-2.5">Screen ID</th>
                <th scope="col" className="px-4 py-2.5">Audio asset</th>
                <th scope="col" className="px-4 py-2.5">Duration</th>
                <th scope="col" className="px-4 py-2.5">Version</th>
                <th scope="col" className="px-4 py-2.5">Mandatory</th>
                <th scope="col" className="px-4 py-2.5">Status</th>
                <th scope="col" className="px-4 py-2.5 text-right">Replays logged</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => {
                const showGroup = i === 0 || rows[i - 1].def.moduleId !== row.def.moduleId;
                const asset = row.coverage.asset;
                return (
                  <Fragment key={row.def.keyId}>
                    {showGroup ? (
                      <tr className="border-b border-border/70 bg-mint/60">
                        <td colSpan={8} className="px-4 py-1.5 text-xs font-semibold text-teal-dark">
                          {groupLabel(row.def.moduleId)}
                        </td>
                      </tr>
                    ) : null}
                    <tr className="table-row">
                      <td className="table-cell">
                        <span className="font-mono text-xs text-teal-dark">{row.def.key}</span>
                      </td>
                      <td className="table-cell">
                        <span className="font-mono text-xs text-muted">{row.def.screen}</span>
                      </td>
                      <td className="table-cell">
                        {asset ? (
                          <span className="font-mono text-xs text-teal-dark">{asset.file}</span>
                        ) : (
                          <span className="text-sm text-muted">—</span>
                        )}
                      </td>
                      <td className="table-cell">
                        {asset ? (
                          <span className="font-mono text-xs text-teal-dark">
                            {formatDuration(asset.durationSec)}
                          </span>
                        ) : (
                          <span className="text-sm text-muted">—</span>
                        )}
                      </td>
                      <td className="table-cell">
                        {asset ? (
                          <span className="font-mono text-xs text-teal-dark">{asset.version}</span>
                        ) : (
                          <span className="text-sm text-muted">—</span>
                        )}
                      </td>
                      <td className="table-cell">
                        {row.def.audioRequired ? (
                          <Badge tone="sky">Mandatory</Badge>
                        ) : (
                          <Badge tone="gray">Optional</Badge>
                        )}
                      </td>
                      <td className="table-cell">
                        <AudioStatusChip status={row.coverage.audio} configured={configured} />
                      </td>
                      <td className="table-cell text-right">
                        {asset && asset.replaysLogged !== null ? (
                          <span className="text-sm font-medium text-teal-dark">
                            {asset.replaysLogged}
                          </span>
                        ) : (
                          <span className="text-sm text-muted" title="No synced playback events yet">
                            —
                          </span>
                        )}
                      </td>
                    </tr>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
