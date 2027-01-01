"use client";

/**
 * The session-flow outline: every screen of the module in delivery
 * order (course-map card first), each with a live completeness dot -
 * the author's journey map (Open edX Studio pattern). Selection drives
 * the canvas; the lifecycle strip at the bottom anchors where the
 * module is in Draft → In review → Published.
 */
import Link from "next/link";

import type { ModuleStatus } from "@/lib/api";
import type { ModuleScreenBlock } from "@/lib/api";
import { screenKind, screenCompletion, screenShortLabel, type GovLanguage } from "./coverage";

const DOT_COMPLETE = "bg-teal";
const DOT_PARTIAL = "bg-amber";
const DOT_EMPTY = "border border-amber";
/** No-upload screens (facilitation or game) read as neutral, never
 * as warning amber: they are complete by design. */
const DOT_NEUTRAL = "border border-muted/60 bg-white";

function completenessTone(block: ModuleScreenBlock, languages: GovLanguage[]) {
  const c = screenCompletion(block, languages);
  if (c.total === 0) return "neutral";
  if (c.complete) return "complete";
  if (c.filled > 0) return "partial";
  return "empty";
}

export function ScreenRail({
  moduleCode,
  blocks,
  languages,
  selectedId,
  onSelect,
  status,
  isAdmin = false,
  onAdd,
  onMove,
  onRename,
  onRemove,
}: {
  moduleCode: string;
  blocks: ModuleScreenBlock[];
  languages: GovLanguage[];
  selectedId: string | null;
  onSelect: (blockId: string) => void;
  status: ModuleStatus;
  /** ADMIN only: the flow is composable data (add, reorder, rename,
   *  remove). Read-only roles never see the controls. */
  isAdmin?: boolean;
  onAdd: (position: number) => void;
  onMove: (blockId: string, position: number) => void;
  onRename: (block: ModuleScreenBlock) => void;
  onRemove: (block: ModuleScreenBlock) => void;
}) {
  return (
    <nav
      aria-label="Session flow"
      className="w-64 shrink-0 rounded-xl border border-border bg-offwhite/60 p-3 lg:sticky lg:top-4 lg:self-start"
    >
      <p className="px-1 pb-2 text-xs font-semibold uppercase tracking-wide text-muted">
        Session flow · {blocks.length} screens
      </p>
      <ol className="space-y-1">
        {blocks.map((block, index) => {
          const tone = completenessTone(block, languages);
          const selected = block.block_id === selectedId;
          const isCard = block.block_type === "module_card";
          const actions = isAdmin && !isCard;
          return (
            <li key={block.block_id} className="group/row">
              <div
                className={`flex items-center gap-1 rounded-lg pr-1 transition-colors ${
                  selected ? "bg-mint ring-1 ring-teal/50" : "hover:bg-white"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect(block.block_id)}
                  aria-current={selected ? "true" : undefined}
                  className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2.5 py-2 text-left"
                >
                  <span
                    aria-hidden
                    className={`h-3 w-3 shrink-0 rounded-full ${
                      tone === "complete"
                        ? DOT_COMPLETE
                        : tone === "partial"
                          ? DOT_PARTIAL
                          : tone === "neutral"
                            ? DOT_NEUTRAL
                            : DOT_EMPTY
                    }`}
                    title={
                      tone === "complete"
                        ? "Every required upload is in place"
                        : tone === "partial"
                          ? "Some uploads are in place"
                          : tone === "neutral"
                            ? screenKind(block) === "game"
                              ? "Group game, its deck is authored on the game page"
                              : "Facilitation only, runs from the session script"
                            : "Required uploads are missing"
                    }
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-teal-dark">
                      {isCard ? "Course map card" : `${screenShortLabel(block)}`}
                    </span>
                    <span className="block text-[11px] text-muted">
                      {isCard
                        ? "Shown before the session"
                        : screenKind(block) === "game"
                          ? `Group game, screen ${block.block_order} of the session`
                          : `Screen ${block.block_order} of the session`}
                    </span>
                  </span>
                  <span className="text-[11px] tabular-nums text-muted">{index + 1}</span>
                </button>
                {actions ? (
                  <span
                    className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover/row:opacity-100 focus-within:opacity-100"
                    aria-label={`Actions for ${block.label_en}`}
                  >
                    <button
                      type="button"
                      aria-label={`Move ${block.label_en} up`}
                      disabled={index === 0}
                      onClick={() => onMove(block.block_id, index)}
                      className="rounded p-1 text-[11px] text-muted transition-colors hover:bg-mint-soft hover:text-teal disabled:opacity-30"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${block.label_en} down`}
                      disabled={index === blocks.length - 1}
                      onClick={() => onMove(block.block_id, index + 2)}
                      className="rounded p-1 text-[11px] text-muted transition-colors hover:bg-mint-soft hover:text-teal disabled:opacity-30"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      aria-label={`Rename ${block.label_en}`}
                      onClick={() => onRename(block)}
                      className="rounded p-1 text-[11px] text-muted transition-colors hover:bg-mint-soft hover:text-teal"
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${block.label_en}`}
                      onClick={() => onRemove(block)}
                      className="rounded p-1 text-[11px] text-muted transition-colors hover:bg-red-50 hover:text-red-600"
                    >
                      ✕
                    </button>
                  </span>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      {isAdmin ? (
        <button
          type="button"
          onClick={() => onAdd(blocks.length)}
          className="mt-2 w-full rounded-lg border border-dashed border-teal/50 bg-white px-3 py-2 text-xs font-medium text-teal transition-colors hover:bg-mint-soft"
        >
          + Add screen
        </button>
      ) : null}

      <div className="mt-4 rounded-lg bg-white px-3 py-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
          Module lifecycle
        </p>
        <ol className="mt-1.5 space-y-1 text-xs">
          {(["draft", "review", "published"] as ModuleStatus[]).map((step) => (
            <li key={step} className="flex items-center gap-2">
              <span
                aria-hidden
                className={`h-2 w-2 rounded-full ${
                  status === step ? "bg-teal" : "bg-border"
                }`}
              />
              <span className={status === step ? "font-semibold text-teal-dark" : "text-muted"}>
                {step === "draft" ? "Draft" : step === "review" ? "In review" : "Published"}
              </span>
            </li>
          ))}
        </ol>
        <Link
          href={`/content/publish?module=${moduleCode}`}
          className="mt-2 block text-xs font-medium text-teal hover:underline"
        >
          Review &amp; publish →
        </Link>
      </div>
    </nav>
  );
}
