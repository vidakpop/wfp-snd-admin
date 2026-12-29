/**
 * Draft tablet preview — simplified landscape tablet/phone frame showing a
 * single screen's text with the read-aloud speaker icon, so translators see
 * context while editing (WFP-43; walkthrough "Preview tablet": render the
 * actual tablet view with the selected language and version).
 *
 * Server-safe pure component (no hooks, no "use client").
 */
import { SpeakerIcon } from "./icons";
import { Badge } from "@/components/ui";
import type { TranslationState } from "@/lib/demo/content";

export function TabletPreview({
  moduleCode,
  screenKey,
  blockLabel,
  languageLabel,
  title,
  text,
  mediaHint,
  audioFile,
  hint,
  translationState = "approved",
}: {
  moduleCode: string;
  screenKey?: string;
  blockLabel: string;
  languageLabel: string;
  title: string;
  text: string;
  mediaHint?: string | null;
  audioFile?: string | null;
  hint?: string;
  translationState?: TranslationState;
}) {
  return (
    <div>
      <div className="rounded-2xl border border-border bg-teal-dark p-2 shadow-[0_2px_8px_rgba(36,59,53,0.18)]">
        <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-white">
          {/* Mini status bar */}
          <div className="flex items-center justify-between border-b border-border px-3 py-1.5">
            <span className="text-[10px] font-semibold tracking-wide text-teal">
              WFP SND
            </span>
            <span className="text-[10px] font-medium text-muted">
              {moduleCode} · {languageLabel}
            </span>
          </div>

          {/* Media placeholder strip for video/game screens */}
          {mediaHint ? (
            <div className="mx-3 mt-2.5 flex items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-mint-soft px-3 py-3.5">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-mint text-teal">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                >
                  <path d="M8 5.5v13l11-6.5-11-6.5Z" />
                </svg>
              </span>
              <span className="font-mono text-[10px] text-muted">{mediaHint}</span>
            </div>
          ) : null}

          {/* Screen content */}
          <div className="px-4 pt-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-teal">
              {blockLabel}
            </p>
            <p className="mt-1 text-sm font-semibold leading-snug text-teal-dark">
              {title}
            </p>
            <p className="mt-1.5 line-clamp-4 text-xs leading-relaxed text-teal-dark/85">
              {text}
            </p>
          </div>

          {/* Bottom hint + speaker */}
          {hint ? (
            <p className="absolute bottom-3 left-4 max-w-[60%] text-[10px] leading-tight text-muted">
              {hint}
            </p>
          ) : null}
          <div className="absolute bottom-2.5 right-3 flex items-center gap-1.5 rounded-full bg-mint px-2.5 py-1.5 text-teal">
            <SpeakerIcon className="h-4 w-4" />
            <span className="text-[10px] font-medium">Read aloud</span>
          </div>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <p className="text-xs text-muted">
          Draft tablet preview — {moduleCode}
          {screenKey ? (
            <span className="font-mono"> · {screenKey}</span>
          ) : null}
        </p>
        {audioFile ? (
          <Badge tone="mint">Read-aloud: {audioFile}</Badge>
        ) : (
          <Badge tone="gray">No read-aloud attached</Badge>
        )}
        {translationState !== "approved" ? (
          <Badge tone={translationState === "pending" ? "amber" : "rose"}>
            {translationState === "pending"
              ? "Translation pending review"
              : "Translation missing"}
          </Badge>
        ) : null}
      </div>
    </div>
  );
}
