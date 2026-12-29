/**
 * All-languages coverage matrix (ticket WFP-41): screen/message keys ×
 * languages, one cell per language showing text and read-aloud status
 * (text ✓ / text missing / audio ✓ / audio missing).
 */
import { Fragment } from "react";
import {
  LANGUAGES,
  SHARED_MODULE_ID,
  moduleTitle,
  type AllLanguagesRow,
  type KeyCoverage,
} from "@/lib/demo/languages";

const CELL_BASE = "inline-flex items-center rounded px-1 py-0.5 font-mono text-[10px] font-semibold";

interface CellPart {
  cls: string;
  glyph: string;
  label: string;
}

const textCell = (status: KeyCoverage["text"], configured: boolean): CellPart => {
  if (status === null)
    return { cls: "bg-offwhite text-muted border border-border", glyph: "T —", label: "No translatable text (audio-only key)" };
  if (!configured)
    return { cls: "bg-offwhite text-muted border border-border", glyph: "T ·", label: "Not started (language not configured)" };
  if (status === "approved") return { cls: "bg-mint text-teal", glyph: "T ✓", label: "Text approved" };
  if (status === "missing") return { cls: "bg-rose-soft text-rose", glyph: "T ✗", label: "Text missing" };
  return {
    cls: "bg-amber-soft text-amber",
    glyph: "T ~",
    label: `Text ${status === "review" ? "in review" : status === "translated" ? "translated, pending review" : "in draft"}`,
  };
};

const audioCell = (status: KeyCoverage["audio"], configured: boolean): CellPart => {
  if (status === "not_required")
    return { cls: "bg-offwhite text-muted border border-border", glyph: "A —", label: "Read-aloud not required for this element" };
  if (!configured)
    return { cls: "bg-offwhite text-muted border border-border", glyph: "A ·", label: "Not started (language not configured)" };
  if (status === "approved") return { cls: "bg-mint text-teal", glyph: "A ✓", label: "Audio approved" };
  if (status === "missing") return { cls: "bg-rose-soft text-rose", glyph: "A ✗", label: "Audio missing" };
  return {
    cls: "bg-amber-soft text-amber",
    glyph: "A ~",
    label: `Audio ${status === "review" ? "in review" : "uploaded, pending review"}`,
  };
};

const groupLabel = (moduleId: string): string =>
  moduleId === SHARED_MODULE_ID ? "Shared UI & help" : `${moduleId} · ${moduleTitle(moduleId)}`;

export function AllLanguagesMatrix({ rows }: { rows: AllLanguagesRow[] }) {
  return (
    <div className="max-w-full overflow-x-auto">
      <p className="border-b border-border/70 px-5 py-2.5 text-xs text-muted">
        Legend — <span className="font-mono font-semibold">T</span> text ·{" "}
        <span className="font-mono font-semibold">A</span> read-aloud audio ·{" "}
        <span className="font-semibold text-teal">✓</span> approved ·{" "}
        <span className="font-semibold text-amber">~</span> in progress ·{" "}
        <span className="font-semibold text-rose">✗</span> missing ·{" "}
        <span className="text-muted">— / ·</span> not applicable or not started
      </p>
      <table className="w-full min-w-[900px] text-left">
        <thead className="table-head">
          <tr>
            <th scope="col" className="px-4 py-2.5">Screen key</th>
            <th scope="col" className="px-4 py-2.5">English master</th>
            {LANGUAGES.map((l) => (
              <th scope="col" key={l.code} className="px-4 py-2.5">
                {l.nameEnglish}
                <span className="ml-1 font-mono font-normal normal-case">({l.locale})</span>
                {l.isMaster ? (
                  <span className="ml-1 font-normal normal-case text-teal">master</span>
                ) : null}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ def, cells }, i) => {
            const showGroup = i === 0 || rows[i - 1].def.moduleId !== def.moduleId;
            return (
              <Fragment key={def.keyId}>
                {showGroup ? (
                  <tr className="border-b border-border/70 bg-mint/60">
                    <td colSpan={2 + LANGUAGES.length} className="px-4 py-1.5 text-xs font-semibold text-teal-dark">
                      {groupLabel(def.moduleId)}
                    </td>
                  </tr>
                ) : null}
                <tr className="table-row">
                  <td className="table-cell">
                    <span className="font-mono text-xs text-teal-dark">{def.key}</span>
                    {def.commonAsset ? (
                      <span
                        className="ml-2 text-[10px] uppercase tracking-wide text-muted"
                        title="Package-common audio asset shared by every module"
                      >
                        common asset
                      </span>
                    ) : null}
                  </td>
                  <td className="table-cell text-sm">{def.label}</td>
                  {LANGUAGES.map((l) => {
                    const coverage = cells[l.code];
                    const t = textCell(coverage.text, l.configured);
                    const a = audioCell(coverage.audio, l.configured);
                    return (
                      <td key={l.code} className="table-cell">
                        <span className="inline-flex flex-wrap gap-1" title={`${t.label} · ${a.label}`}>
                          <span className={`${CELL_BASE} ${t.cls}`}>{t.glyph}</span>
                          <span className={`${CELL_BASE} ${a.cls}`}>{a.glyph}</span>
                        </span>
                      </td>
                    );
                  })}
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
