"use client";

/**
 * The session in delivery order. Each row says what the screen is and what
 * it still needs; everything that changes the order lives in its menu.
 */
import { Check, EllipsisVertical, Plus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ModuleScreenBlock } from "@/lib/api";
import type { ScreenReadiness } from "./readiness";

export function ScreenRail({
  blocks,
  names,
  readiness,
  selectedId,
  canWrite,
  busy,
  onSelect,
  onAdd,
  onMove,
  onRename,
  onRemove,
}: {
  blocks: ModuleScreenBlock[];
  names: Map<string, string>;
  readiness: Map<string, ScreenReadiness>;
  selectedId: string | null;
  canWrite: boolean;
  busy: boolean;
  onSelect: (blockId: string) => void;
  onAdd: () => void;
  onMove: (block: ModuleScreenBlock, toIndex: number) => void;
  onRename: (block: ModuleScreenBlock) => void;
  onRemove: (block: ModuleScreenBlock) => void;
}) {
  // The map card is not part of the session, and the close always ends it:
  // without it a facilitator cannot finish or save the session.
  const pinned = (b: ModuleScreenBlock | undefined) =>
    !b || b.block_type === "module_card" || b.block_type === "promise_close";
  return (
    <nav aria-label="Screens">
      <ol className="space-y-0.5">
        {blocks.map((block, index) => {
          const name = names.get(block.block_id) ?? block.label_en;
          const state = readiness.get(block.block_id);
          const gaps = state?.issues.length ?? 0;
          const blocked = state?.issues.some((i) => i.level === "tablet") ?? false;
          const selected = block.block_id === selectedId;
          const fixed = pinned(block);
          return (
            <li
              key={block.block_id}
              className={`flex items-center rounded-lg ${
                selected ? "bg-secondary" : "hover:bg-secondary/50"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelect(block.block_id)}
                aria-current={selected ? "true" : undefined}
                className="flex min-w-0 flex-1 items-center gap-2.5 px-2.5 py-2 text-left"
              >
                <span className="w-4 shrink-0 text-right text-sm tabular-nums text-muted-foreground">
                  {block.block_type === "module_card" ? "" : index + (blocks[0]?.block_type === "module_card" ? 0 : 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={`block truncate text-sm text-foreground ${selected ? "font-semibold" : "font-medium"}`}
                  >
                    {name}
                  </span>
                  {gaps > 0 ? (
                    <span className={`block text-xs ${blocked ? "text-warning" : "text-muted-foreground"}`}>
                      {blocked
                        ? `${state!.issues.filter((i) => i.level === "tablet").length} missing`
                        : "Language missing"}
                    </span>
                  ) : null}
                </span>
                {gaps === 0 && (state?.total ?? 0) > 0 ? (
                  <Check className="size-4 shrink-0 text-primary" aria-label="Ready" />
                ) : null}
              </button>
              {canWrite && block.block_type !== "module_card" ? (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label={`Change ${name}`}
                    disabled={busy}
                    className="mr-1 grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-card hover:text-foreground disabled:opacity-40"
                  >
                    <EllipsisVertical className="size-4" aria-hidden />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuItem
                      disabled={fixed || pinned(blocks[index - 1])}
                      onSelect={() => onMove(block, index - 1)}
                    >
                      Move up
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={fixed || pinned(blocks[index + 1])}
                      onSelect={() => onMove(block, index + 1)}
                    >
                      Move down
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => onRename(block)}>Rename</DropdownMenuItem>
                    {fixed ? null : (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onSelect={() => onRemove(block)}>
                          Remove
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null}
            </li>
          );
        })}
      </ol>
      {canWrite && blocks.length > 0 ? (
        <button
          type="button"
          onClick={onAdd}
          disabled={busy}
          className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-primary hover:bg-secondary/50 disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden />
          Add screen
        </button>
      ) : null}
    </nav>
  );
}
