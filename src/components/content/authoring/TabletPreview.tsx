"use client";

/**
 * The selected screen as the tablet draws it: same proportions (1280 x 800),
 * same headings, same card grid rules, with this module's real pictures and
 * text. Pressing a part of the screen opens the field that fills it.
 *
 * Mirrors app/(facilitator)/session/[moduleId].tsx and GameRunner.tsx in the
 * tablet app; change them together. Text that ships inside the app (the
 * house rules, the welcome words) is described, never copied here.
 */
import { createContext, useContext, type CSSProperties, type ReactNode } from "react";
import { MessageCircle, Mic, Music, Play, Volume2 } from "lucide-react";
import type {
  DeckCard,
  GameCode,
  GameDeck,
  ModuleAsset,
  ModuleDetail,
  ModuleScreenBlock,
} from "@/lib/api";
import { FileImage } from "./media";
import { cardName, fileFor, questionAudioKey, slotFieldId, type FilesByKey } from "./readiness";

/** Tablet dp, scaled to however wide the preview is. */
const dp = (n: number) => `calc(${n} * 100cqw / 1280)`;
const font = (size: number, weight = 400): CSSProperties => ({
  fontSize: dp(size),
  lineHeight: 1.3,
  fontWeight: weight,
});

/** The tablet's choice grid (src/components/game/choiceGrid.ts). */
function gridColumns(count: number): number {
  if (count <= 5) return Math.max(count, 1);
  if (count === 6) return 3;
  if (count <= 8) return 4;
  return count % 5 === 1 ? 4 : 5;
}

interface PreviewProps {
  module: ModuleDetail;
  block: ModuleScreenBlock;
  name: string;
  position: number;
  count: number;
  files: FilesByKey;
  language: string;
  /** Prompts for the chosen language, unsaved edits included. */
  prompts: string[];
  deck: GameDeck | null;
  gameCode: GameCode | null;
  cardIndex: number | null;
  onPickCard: (index: number | null) => void;
  onPickField: (fieldId: string) => void;
}

const PreviewContext = createContext<PreviewProps | null>(null);
const usePreview = () => useContext(PreviewContext)!;

function Hit({
  label,
  onPress,
  children,
  style,
  className = "",
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
  style?: CSSProperties;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onPress}
      style={style}
      className={`cursor-pointer text-left transition-shadow hover:ring-2 hover:ring-primary/50 ${className}`}
    >
      {children}
    </button>
  );
}

/** An empty place on the screen, marked as empty rather than filled in. */
function Empty({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <span
      style={{ ...font(20), borderWidth: dp(2), borderRadius: dp(16), padding: dp(16), ...style }}
      className="grid place-items-center border-dashed border-input bg-white/60 text-center text-[#53675e]"
    >
      {children}
    </span>
  );
}

const pill: CSSProperties = {
  minHeight: dp(56),
  borderRadius: dp(16),
  paddingInline: dp(24),
  gap: dp(10),
  ...font(20, 600),
};

function Listen({ label, fieldId }: { label: string; fieldId?: string }) {
  const { onPickField } = usePreview();
  const content = (
    <>
      <Volume2 style={{ width: dp(26), height: dp(26) }} aria-hidden />
      {label}
    </>
  );
  const cls = "inline-flex items-center bg-[#e7f1ec] text-[#18382f]";
  return fieldId ? (
    <Hit label={`Edit: ${label}`} onPress={() => onPickField(fieldId)} style={pill} className={cls}>
      {content}
    </Hit>
  ) : (
    <span style={pill} className={cls}>
      {content}
    </span>
  );
}

function Center({ children, gap = 24 }: { children: ReactNode; gap?: number }) {
  return (
    <div style={{ gap: dp(gap) }} className="flex h-full flex-col items-center justify-center text-center">
      {children}
    </div>
  );
}

const Heading = ({ children }: { children: ReactNode }) => (
  <p style={font(32, 700)} className="text-[#18382f]">
    {children}
  </p>
);

function Prompts({ heading, recap = false }: { heading: string; recap?: boolean }) {
  const { block, files, language, prompts, onPickField } = usePreview();
  const fieldId = slotFieldId(block.block_id, "prompts");
  const [statement, ...rest] = recap ? prompts : [undefined, ...prompts];
  return (
    <div style={{ gap: dp(20) }} className={`flex h-full flex-col ${recap ? "items-center text-center" : ""}`}>
      <Heading>{heading}</Heading>
      {prompts.length === 0 ? (
        <Hit label="Write the questions" onPress={() => onPickField(fieldId)} style={{ borderRadius: dp(16) }} className="w-full flex-1">
          <Empty style={{ height: "100%" }}>
            No questions in this language. The tablet uses{" "}
            {files.has(`prompts_${block.block_id.replace(/-/g, "_")}`)
              ? "the ones in another language."
              : "its built-in ones."}
          </Empty>
        </Hit>
      ) : (
        <>
          {statement ? (
            <p style={{ ...font(22), maxWidth: dp(900) }} className="text-[#18382f]">
              {statement}
            </p>
          ) : null}
          <div style={{ gap: dp(14), width: recap ? dp(900) : "100%" }} className="flex flex-col">
            {rest.map((prompt, i) => (
              <Hit
                key={`${i}-${prompt}`}
                label={`Edit question ${i + 1}`}
                onPress={() => onPickField(fieldId)}
                style={{ borderRadius: dp(16), borderWidth: dp(2), padding: dp(16), gap: dp(16), minHeight: dp(72) }}
                className="flex items-center border-[#d6e1d8] bg-white"
              >
                <span style={font(20, 700)} className="text-[#146d60]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span style={font(22)} className="min-w-0 flex-1 text-[#162722]">
                  {prompt}
                </span>
                {fileFor(files, questionAudioKey(block.block_id, i + 1), language) ? (
                  <Volume2 style={{ width: dp(26), height: dp(26) }} className="shrink-0 text-[#146d60]" aria-hidden />
                ) : null}
              </Hit>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Story() {
  const { block, files, language, onPickField } = usePreview();
  const slot = block.slots.find((s) => s.field === "video_file");
  const file = fileFor(files, slot?.expected_key, language);
  return (
    <Hit
      label={file ? "Open the story video" : "Add the story video"}
      onPress={() => onPickField(slotFieldId(block.block_id, "video_file"))}
      style={{ borderRadius: dp(16) }}
      className={`grid h-full w-full place-items-center ${file ? "bg-[#18382f] text-white" : ""}`}
    >
      {file ? (
        <span style={{ gap: dp(16), ...font(22, 600) }} className="flex flex-col items-center">
          <Play style={{ width: dp(80), height: dp(80) }} aria-hidden />
          Story video
        </span>
      ) : (
        <Empty style={{ height: "100%", width: "100%" }}>
          No video yet. The tablet uses its built-in version.
        </Empty>
      )}
    </Hit>
  );
}

function Picture({
  assetKey,
  alt,
  size,
  whole = false,
}: {
  assetKey: string | null | undefined;
  alt: string;
  size: CSSProperties;
  /** Show all of it, as the course map does; the games fill their frame. */
  whole?: boolean;
}) {
  const { files, language } = usePreview();
  const file: ModuleAsset | null = fileFor(files, assetKey, language);
  return file ? (
    <span style={{ ...size, borderRadius: dp(12) }} className="block shrink-0 overflow-hidden bg-[#e7f1ec]">
      <FileImage
        asset={file}
        alt={alt}
        className={`h-full w-full ${whole ? "object-contain" : "object-cover"}`}
      />
    </span>
  ) : (
    <Empty style={{ ...size, padding: dp(8), ...font(16) }}>No picture</Empty>
  );
}

const GAME_HEADING: Record<GameCode, [string, string]> = {
  G01: ["Pass the tablet", "Tap a card, discuss, flip to reveal."],
  G02: ["Pass the tablet", ""],
  G03: ["Which food group?", ""],
  G04: ["Pass the tablet", ""],
  G05: ["Choose two actions for your family", "Your choice is private. You can also skip."],
};

function CardGrid({ teach }: { teach: boolean }) {
  const { deck, gameCode, onPickCard } = usePreview();
  if (!deck || !gameCode) return null;
  const columns = gridColumns(deck.cards.length);
  const compact = deck.cards.length > columns;
  const [heading, line] = GAME_HEADING[gameCode];
  return (
    <div style={{ gap: dp(16) }} className="flex h-full flex-col items-center text-center">
      <p style={font(30, 700)} className="text-[#18382f]">
        {teach ? heading : deck.question_en?.trim() || heading}
      </p>
      <p style={font(20)} className="text-[#53675e]">
        {teach ? line : deck.instruction_en?.trim() || line}
      </p>
      <div
        style={{
          gap: dp(16),
          gridTemplateColumns: `repeat(${columns}, minmax(0, ${dp(compact ? 380 : 260)}))`,
        }}
        className="grid w-full flex-1 content-center justify-center"
      >
        {deck.cards.map((card, i) => (
          <Hit
            key={`${card.key}-${i}`}
            label={`Open ${cardName(card, i)}`}
            onPress={() => onPickCard(i)}
            style={{ borderRadius: dp(16), borderWidth: dp(2), padding: dp(14), gap: dp(12) }}
            className={`flex items-center border-[#7f9188] bg-white ${compact ? "" : "flex-col"}`}
          >
            <Picture
              assetKey={card.image_asset_key}
              alt={cardName(card, i)}
              size={compact ? { width: dp(96), height: dp(96) } : { width: "100%", height: dp(180) }}
            />
            <span style={font(20, 600)} className="line-clamp-2 min-w-0 text-[#18382f]">
              {card.label?.trim() || card.prompt_text_en?.trim() || ""}
            </span>
          </Hit>
        ))}
      </div>
    </div>
  );
}

function OpenCard({ card, index }: { card: DeckCard; index: number }) {
  const { gameCode, onPickField, deck } = usePreview();
  const field = (name: string) => `card-${index}-${name}`;
  const question = card.prompt_text_en?.trim();
  const choices = card.choices ?? [];
  const answers = (card.answer_items_en ?? []).filter((a) => a.trim());
  const face: CSSProperties = {
    borderRadius: dp(20),
    borderWidth: dp(2),
    padding: dp(24),
    gap: dp(14),
  };
  return (
    <div style={{ gap: dp(24) }} className="flex h-full items-stretch justify-center">
      <div style={{ ...face, width: dp(520) }} className="flex flex-col items-center justify-center border-[#d6e1d8] bg-white text-center">
        <Hit label="Open the picture field" onPress={() => onPickField(field("image"))} style={{ borderRadius: dp(12) }}>
          <Picture assetKey={card.image_asset_key} alt={cardName(card, index)} size={{ width: dp(300), height: dp(210) }} />
        </Hit>
        {card.label?.trim() ? (
          <p style={font(26, 700)} className="text-[#18382f]">{card.label}</p>
        ) : null}
        {question ? <p style={font(22)} className="text-[#162722]">{question}</p> : null}
        {gameCode === "G05" ? null : <Listen label="Listen to the question" fieldId={field("question")} />}
      </div>
      {gameCode === "G01" ? (
        <div style={{ ...face, width: dp(520) }} className="flex flex-col items-center justify-center border-[#146d60] bg-[#e7f1ec] text-center">
          <MessageCircle style={{ width: dp(54), height: dp(54) }} className="text-[#146d60]" aria-hidden />
          {answers.length > 0 ? (
            answers.map((a) => (
              <p key={a} style={font(22)} className="text-[#162722]">{a}</p>
            ))
          ) : (
            <p style={font(20)} className="text-[#53675e]">No answer text yet</p>
          )}
          <Listen label="Listen to the answer" fieldId={field("answer")} />
        </div>
      ) : null}
      {gameCode === "G02" || gameCode === "G04" ? (
        <div style={{ gap: dp(14), width: dp(520) }} className="grid grid-cols-2 content-center">
          {choices.length === 0 ? (
            <Empty style={{ gridColumn: "1 / -1" }}>No choices yet</Empty>
          ) : (
            choices.map((choice, c) => (
              <Hit
                key={`${choice.option_id}-${c}`}
                label={`Open choice ${c + 1}`}
                onPress={() => onPickField(field(`choice-${c}-image`))}
                style={{ borderRadius: dp(16), borderWidth: dp(2), padding: dp(12), gap: dp(8) }}
                className="flex flex-col items-center border-[#7f9188] bg-white text-center"
              >
                <Picture assetKey={choice.image_asset_key} alt="" size={{ width: "100%", height: dp(110) }} />
                <span style={font(18, 600)} className="text-[#18382f]">
                  {choice.option_id.replace(/HELPER_/g, "").replace(/_/g, " ").toLowerCase()}
                </span>
              </Hit>
            ))
          )}
        </div>
      ) : null}
      {gameCode === "G03" ? (
        <div style={{ gap: dp(16), width: dp(420) }} className="flex flex-col justify-center">
          {(deck?.categories.length ? deck.categories : ["GO", "GROW", "GLOW"]).map((bucket) => (
            <span
              key={bucket}
              style={{ ...pill, minHeight: dp(84), borderWidth: dp(2) }}
              className={`flex items-center justify-center border-[#7f9188] text-[#18382f] ${
                card.classify_target === bucket ? "bg-[#e7f1ec]" : "bg-white"
              }`}
            >
              {bucket}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function Game({ teach = false }: { teach?: boolean }) {
  const { deck, gameCode, cardIndex, block, onPickField } = usePreview();
  if (!deck || deck.cards.length === 0) {
    return (
      <Hit
        label="Set up this game"
        onPress={() => onPickField(`field-${block.block_id}-game`)}
        style={{ borderRadius: dp(16) }}
        className="h-full w-full"
      >
        <Empty style={{ height: "100%" }}>
          {deck ? "This game has no cards." : "No game chosen."} The tablet uses its built-in cards.
        </Empty>
      </Hit>
    );
  }
  // Only these two open as a grid; the other games go card by card.
  const grid = gameCode === "G01" || gameCode === "G05";
  const index = cardIndex ?? (grid ? null : 0);
  const card = index === null ? undefined : deck.cards[index];
  return card && index !== null ? (
    <OpenCard card={card} index={index} />
  ) : (
    <CardGrid teach={teach} />
  );
}

function Stage() {
  const { block, module, name } = usePreview();
  switch (block.block_type) {
    case "module_card": {
      const cover = block.slots.find((s) => s.type === "image");
      const voice = block.slots.find((s) => s.type === "audio");
      return (
        <Center>
          <div
            style={{ width: dp(460), borderRadius: dp(20), borderWidth: dp(2), padding: dp(16), gap: dp(12) }}
            className="flex flex-col border-[#7f9188] bg-white text-left"
          >
            <Picture whole assetKey={cover?.expected_key} alt={module.title} size={{ width: "100%", height: dp(240) }} />
            <span style={font(18)} className="text-[#53675e]">Module {module.module_order}</span>
            <span style={font(24, 700)} className="text-[#18382f]">{module.title}</span>
          </div>
          {voice ? <Listen label="Listen" fieldId={slotFieldId(block.block_id, voice.field)} /> : null}
        </Center>
      );
    }
    case "welcome":
      return (
        <Center>
          <Mic style={{ width: dp(96), height: dp(96) }} className="text-[#146d60]" aria-hidden />
          <p style={font(56, 700)} className="text-[#18382f]">Welcome!</p>
          <p style={font(20)} className="text-[#53675e]">The welcome words and picture are built into the tablet.</p>
          <Listen label="Listen" fieldId={slotFieldId(block.block_id, "welcome_audio")} />
        </Center>
      );
    case "house_rules":
      return (
        <div style={{ gap: dp(20) }} className="flex h-full flex-col">
          <Heading>How we interact</Heading>
          <Empty style={{ flex: 1 }}>The six house rules are built into the tablet.</Empty>
        </div>
      );
    case "icebreaker":
      return <Prompts heading="Getting to know each other" />;
    case "recap":
      return <Prompts heading="Last time..." recap />;
    case "discuss":
      return <Prompts heading="Guided discussion" />;
    case "reflect":
      return <Prompts heading="Reflect together" />;
    case "story":
      return <Story />;
    case "learning_content":
      return <Game teach />;
    case "game":
      return <Game />;
    case "promise_close":
      return <Game />;
    default:
      return (
        <Center>
          <Music style={{ width: dp(64), height: dp(64) }} aria-hidden />
          <Heading>{name}</Heading>
        </Center>
      );
  }
}

export function TabletPreview(props: PreviewProps) {
  const { module, block, name, position, count, cardIndex, deck } = props;
  const onMap = block.block_type === "module_card";
  const group = block.block_type === "game" || block.block_type === "promise_close";
  return (
    <PreviewContext value={props}>
      <div className="@container w-full rounded-2xl bg-[#1d2624] p-2">
        <div
          role="group"
          aria-label={`Tablet preview: ${name}`}
          className="flex aspect-[1280/800] flex-col overflow-hidden rounded-lg bg-[#f5f7f3]"
        >
          {onMap ? null : (
            <div style={{ paddingInline: dp(32), paddingBlock: dp(14) }} className="shrink-0 border-b border-[#d6e1d8] bg-white">
              <p style={font(24, 700)} className="truncate text-[#18382f]">{module.title}</p>
              <p style={font(18)} className="text-[#53675e]">
                Module {module.module_order} · {name}
              </p>
              <div style={{ gap: dp(10), marginTop: dp(10) }} className="flex" aria-hidden>
                {Array.from({ length: count }, (_, i) => (
                  <span
                    key={i}
                    style={{ height: dp(8), borderRadius: dp(4) }}
                    className={`flex-1 ${i <= position ? "bg-[#146d60]" : "bg-[#d6e1d8]"}`}
                  />
                ))}
              </div>
            </div>
          )}
          <div style={{ padding: dp(28) }} className="min-h-0 flex-1 overflow-hidden">
            <Stage />
          </div>
          {onMap ? null : (
            <div style={{ paddingInline: dp(32), paddingBlock: dp(14) }} className="flex shrink-0 items-center justify-between border-t border-[#d6e1d8] bg-white">
              <span style={{ ...pill, borderWidth: dp(2) }} className="inline-flex items-center border-[#7f9188] text-[#18382f]">
                Back
              </span>
              <span style={pill} className="inline-flex items-center bg-[#146d60] text-white">
                {group ? "Participation complete" : "Continue"}
              </span>
            </div>
          )}
        </div>
      </div>
      {cardIndex !== null && deck && (props.gameCode === "G01" || props.gameCode === "G05") ? (
        <button
          type="button"
          onClick={() => props.onPickCard(null)}
          className="mt-2 text-sm font-medium text-primary hover:underline"
        >
          Show all {deck.cards.length} cards
        </button>
      ) : null}
    </PreviewContext>
  );
}
