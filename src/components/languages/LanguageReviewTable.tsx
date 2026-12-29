/**
 * Per-language coverage review table (walkthrough frame 18): one row per
 * stable screen/message key with the English master, translation workflow
 * status, read-aloud state and per-key release gate. Rows are grouped by
 * module (MIL01–06 / shared UI).
 */
import { EmptyState } from "@/components/ui";
import {
  SHARED_MODULE_ID,
  moduleTitle,
  type MatrixRow,
} from "@/lib/demo/languages";
import { AudioStatusChip, GateChip, TextStatusChip } from "./statusChips";

const groupLabel = (moduleId: string): string =>
  moduleId === SHARED_MODULE_ID ? "Shared UI & help" : `${moduleId} · ${moduleTitle(moduleId)}`;

export function LanguageReviewTable({
  rows,
  configured,
  emptyTitle,
  emptyDescription,
}: {
  rows: MatrixRow[];
  configured: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (rows.length === 0) {
    return (
      <EmptyState
        title={emptyTitle ?? "No rows in scope"}
        description={emptyDescription}
      />
    );
  }
  return (
    <div className="max-w-full overflow-x-auto">
      <table className="w-full min-w-[820px] text-left">
        <thead className="table-head">
          <tr>
            <th scope="col" className="px-4 py-2.5">Screen key</th>
            <th scope="col" className="px-4 py-2.5">Screen ID</th>
            <th scope="col" className="px-4 py-2.5">English master</th>
            <th scope="col" className="px-4 py-2.5">Translation</th>
            <th scope="col" className="px-4 py-2.5">Read-aloud</th>
            <th scope="col" className="px-4 py-2.5">Release gate</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const header =
              i === 0 || rows[i - 1].def.moduleId !== row.def.moduleId
                ? groupLabel(row.def.moduleId)
                : null;
            return (
              <ModuleFragment key={row.def.keyId} header={header} row={row} configured={configured} />
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ModuleFragment({
  header,
  row,
  configured,
}: {
  header: string | null;
  row: MatrixRow;
  configured: boolean;
}) {
  return (
    <>
      {header ? (
        <tr className="border-b border-border/70 bg-mint/60">
          <td colSpan={6} className="px-4 py-1.5 text-xs font-semibold text-teal-dark">
            {header}
          </td>
        </tr>
      ) : null}
      <tr className="table-row">
        <td className="table-cell">
          <span className="font-mono text-xs text-teal-dark">{row.def.key}</span>
          {row.def.commonAsset ? (
            <span className="ml-2 text-[10px] uppercase tracking-wide text-muted" title="Package-common audio asset shared by every module">
              common asset
            </span>
          ) : null}
        </td>
        <td className="table-cell">
          <span className="font-mono text-xs text-muted">{row.def.screen}</span>
        </td>
        <td className="table-cell text-sm">{row.def.label}</td>
        <td className="table-cell">
          <TextStatusChip status={row.coverage.text} configured={configured} />
        </td>
        <td className="table-cell">
          <AudioStatusChip status={row.coverage.audio} configured={configured} />
          {!row.def.audioRequired ? (
            <span className="ml-2 text-[10px] uppercase tracking-wide text-muted">
              optional
            </span>
          ) : null}
        </td>
        <td className="table-cell">
          <GateChip gate={row.gate} />
        </td>
      </tr>
    </>
  );
}
