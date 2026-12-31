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

import type { ModuleAsset, ModuleScreenBlock, ScreenSlot } from "@/lib/api";
import {
  screenCompletion,
  screenDestination,
  screenKind,
  screenShortLabel,
  type GovLanguage,
} from "./coverage";
import { SlotCard } from "./SlotCard";

function GameSlotRow({ slot, moduleCode }: { slot: ScreenSlot; moduleCode: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-white px-4 py-3">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-mint text-sm text-teal" aria-hidden>
        ◈
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-teal-dark">{slot.label}</p>
        <p className="text-xs text-muted">
          The game runs on the tablet on this screen. Its deck is authored on the game authoring page, never uploaded here.
        </p>
      </div>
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
              <GameSlotRow key={slot.field} slot={slot} moduleCode={moduleCode} />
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
