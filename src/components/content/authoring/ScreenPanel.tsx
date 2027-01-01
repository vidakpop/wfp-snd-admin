"use client";

/**
 * One screen's authoring panel: where the selected block's uploads happen
 * in place. The structure answers the two questions staff actually ask:
 *   "What is this screen?"     → plain header + WHERE it lands
 *   "What do I load here?"     → slot cards with per-language upload
 *
 * Audio slots are grouped under a distinct "Audio played on this screen"
 * band first (the tablet's guide voice for the screen), then visual and
 * text slots, then games. A completion footer says what is left in
 * plain words - no scanning chips to count.
 */
import Link from "next/link";
import { toast } from "sonner";

import {
  getModuleGames,
  patchModuleScreen,
  type GameCode,
  type ModuleAsset,
  type ModuleScreenBlock,
  type ScreenSlot,
} from "@/lib/api";
import { useLiveResource } from "@/components/data/use-live-resource";
import {
  screenCompletion,
  screenDestination,
  screenKind,
  screenShortLabel,
  type GovLanguage,
} from "./coverage";
import { SlotCard } from "./SlotCard";

/** The deck binding: WHICH of the module's mapped games this screen
 *  runs. The choice publishes as the block's game_ref; an unbound
 *  screen runs the tablet's bundled fixture deck (the select says so
 *  instead of hiding the fallback). */
function GameSlotRow({
  slot,
  moduleCode,
  blockId,
  isAdmin,
  onChanged,
}: {
  slot: ScreenSlot;
  moduleCode: string;
  blockId: string;
  isAdmin: boolean;
  onChanged: () => void;
}) {
  const games = useLiveResource(() => getModuleGames(moduleCode));
  const rows = games.data ?? [];

  const bind = async (value: string) => {
    const code: GameCode | null = value === "" ? null : (value as GameCode);
    try {
      await patchModuleScreen(moduleCode, blockId, { game_code: code });
      toast.success(
        code === null
          ? "Deck unbound, the tablet runs its fixture deck"
          : `Runs deck ${code}`,
      );
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not change the deck");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-white px-4 py-3">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-mint text-sm text-teal" aria-hidden>
        ◈
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-teal-dark">{slot.label}</p>
        <p className="text-xs text-muted">
          The deck the tablet runs on this screen. Its cards are authored on the game authoring page.
        </p>
      </div>
      <label className="flex items-center gap-2 text-xs text-muted">
        <span className="sr-only sm:not-sr-only">Deck</span>
        <select
          value={slot.game_code ?? ""}
          disabled={!isAdmin}
          onChange={(e) => void bind(e.target.value)}
          className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs font-medium text-teal-dark disabled:opacity-60"
        >
          <option value="">Unbound (tablet fixture deck)</option>
          {rows.map((g) => (
            <option key={g.game_code} value={g.game_code}>
              {g.game_code} · {g.game_label}
            </option>
          ))}
        </select>
      </label>
      <Link
        href={`/content/games?module=${moduleCode}`}
        className="rounded-lg border border-teal bg-white px-3 py-1.5 text-xs font-medium text-teal transition-colors hover:bg-mint-soft"
      >
        Author deck →
      </Link>
    </div>
  );
}

export function ScreenPanel({
  moduleCode,
  block,
  screenIndex,
  screenCount,
  languages,
  assets,
  isAdmin,
  onChanged,
}: {
  moduleCode: string;
  block: ModuleScreenBlock;
  screenIndex: number;
  screenCount: number;
  languages: GovLanguage[];
  assets: ModuleAsset[];
  isAdmin: boolean;
  onChanged: () => void;
}) {
  const completion = screenCompletion(block, languages);
  const kind = screenKind(block);
  const audioSlots = block.slots.filter((s) => s.type === "audio");
  const otherSlots = block.slots.filter((s) => s.type !== "audio" && s.type !== "game_ref");
  const gameSlots = block.slots.filter((s) => s.type === "game_ref");
  const screenName = screenShortLabel(block);

  return (
    <section
      aria-label={block.label_en}
      className="rounded-xl border border-border bg-white/70 px-5 py-4"
    >
      <header className="border-b border-border pb-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-teal">
          Screen {screenIndex + 1} of {screenCount}
        </p>
        <h2 className="mt-1 text-lg font-bold text-teal-dark">
          {block.block_type === "module_card" ? "Course map card" : block.label_en}
        </h2>
        <p className="mt-1 text-sm text-muted">{screenDestination(block)}</p>
        <p className="mt-2 text-sm">
          {completion.total === 0 ? (
            kind === "game" ? (
              <span className="text-muted">
                Group game: its deck is authored on the game authoring page, nothing is uploaded here.
              </span>
            ) : (
              <span className="text-muted">
                Facilitation only: this screen runs from the session script, no uploads needed.
              </span>
            )
          ) : completion.complete ? (
            <span className="font-medium text-teal">
              ✓ This screen is complete ({completion.filled} of {completion.total} uploads in place)
            </span>
          ) : (
            <span className="font-medium text-amber-dark">
              {completion.filled} of {completion.total} uploads in place
            </span>
          )}
        </p>
      </header>

      {audioSlots.length > 0 ? (
        <section aria-label="Audio played on this screen" className="mt-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal text-sm text-white" aria-hidden>
              ♪
            </span>
            <h3 className="text-sm font-bold text-teal-dark">Audio played on this screen</h3>
          </div>
          <p className="mb-2 text-xs text-muted">
            The tablet&apos;s speaker button plays these recordings to guide the facilitator through this exact screen.
          </p>
          <div className="space-y-2">
            {audioSlots.map((slot) => (
              <SlotCard
                key={slot.field}
                moduleCode={moduleCode}
                slot={slot}
                screenName={screenName}
                languages={languages}
                assets={assets}
                isAdmin={isAdmin}
                onChanged={onChanged}
              />
            ))}
          </div>
        </section>
      ) : null}

      {otherSlots.length > 0 ? (
        <section aria-label="Visual and text content" className="mt-4">
          <h3 className="mb-2 text-sm font-bold text-teal-dark">Visual &amp; text content</h3>
          <div className="space-y-2">
            {otherSlots.map((slot) => (
              <SlotCard
                key={slot.field}
                moduleCode={moduleCode}
                slot={slot}
                screenName={screenName}
                languages={languages}
                assets={assets}
                isAdmin={isAdmin}
                onChanged={onChanged}
              />
            ))}
          </div>
        </section>
      ) : null}

      {gameSlots.length > 0 ? (
        <section aria-label="Games on this screen" className="mt-4">
          <h3 className="mb-2 text-sm font-bold text-teal-dark">Games</h3>
          <div className="space-y-2">
            {gameSlots.map((slot) => (
              <GameSlotRow
                key={slot.field}
                slot={slot}
                moduleCode={moduleCode}
                blockId={block.block_id}
                isAdmin={isAdmin}
                onChanged={onChanged}
              />
            ))}
          </div>
        </section>
      ) : null}

      {completion.missing.length > 0 ? (
        <footer className="mt-4 rounded-lg bg-amber-soft px-4 py-3">
          <p className="text-xs font-semibold text-amber-dark">
            Still missing on this screen
          </p>
          <ul className="mt-1 list-inside list-disc text-xs text-amber-dark/90">
            {completion.missing.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </footer>
      ) : null}
    </section>
  );
}
