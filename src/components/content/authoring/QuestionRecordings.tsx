"use client";

/**
 * A recording for each question on a discussion screen. The tablet matches
 * them by number, so every row shows the words its recording must say.
 */
import { useState } from "react";
import { languageLabel } from "@/components/content/module-meta";
import type { AssetLanguage, ModuleAsset } from "@/lib/api";
import { GOV_LANGUAGES } from "./coverage";
import { DeleteFileDialog, FileField } from "./media";
import { questionAudioKey, recordedQuestions, slotFieldId, splitLines, type FilesByKey } from "./readiness";
import { useSavedText } from "./TextField";

/** The words on screen when a question's recordings were first seen here. */
type Seen = Record<number, { words: string; files: string }>;

export function QuestionRecordings({
  moduleCode,
  blockId,
  promptKey,
  recap,
  language,
  files,
  canWrite,
  onChanged,
}: {
  moduleCode: string;
  blockId: string;
  promptKey: string;
  recap: boolean;
  language: AssetLanguage;
  files: FilesByKey;
  canWrite: boolean;
  onChanged: () => void;
}) {
  const [removing, setRemoving] = useState<{ number: number; asset: ModuleAsset } | null>(null);
  const [seen, setSeen] = useState<Seen>({});

  // Without text in this language the tablet shows another's, in this order.
  const written = files.get(promptKey);
  const textLanguage = written?.has(language)
    ? language
    : GOV_LANGUAGES.find((l) => written?.has(l.code))?.code ?? language;
  const textFile = written?.get(textLanguage);
  const saved = useSavedText(
    moduleCode,
    promptKey,
    textLanguage,
    textFile !== undefined,
    textFile?.sha256 ?? "",
  );
  const loading = saved.text === null && saved.failure === null;
  const questions = splitLines(saved.text ?? "").slice(recap ? 1 : 0);
  const rows = Math.max(questions.length, recordedQuestions(files, blockId, language));
  /** Every language's recording of one question; empty when it has none. */
  const filesOf = (number: number) =>
    [...(files.get(questionAudioKey(blockId, number))?.values() ?? [])].map((a) => a.sha256).join();

  if (!loading) {
    const fresh = questions.flatMap((words, i) => {
      const current = filesOf(i + 1);
      return current && seen[i + 1]?.files !== current ? [[i + 1, { words, files: current }] as const] : [];
    });
    if (fresh.length > 0) setSeen({ ...seen, ...Object.fromEntries(fresh) });
  }

  return (
    <section aria-label="Question recordings" className="space-y-4">
      <div>
        <h3 className="text-sm font-medium text-foreground">Question recordings</h3>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {loading
            ? "Loading the questions…"
            : saved.failure !== null
              ? "The saved questions could not be read, so their words are not shown here."
              : questions.length === 0
                ? "Write and save the questions first. Then each one gets a place for its recording."
                : textLanguage === language
                  ? "The group taps a question on the tablet to hear it."
                  : `There are no ${languageLabel(language)} questions, so the tablet shows the ${languageLabel(textLanguage)} ones.`}
        </p>
      </div>
      {loading
        ? null
        : Array.from({ length: rows }, (_, i) => {
            const number = i + 1;
            const words = questions[i];
            const before = seen[number];
            const note =
              words === undefined
                ? saved.failure === null
                  ? "There is no such question now, so the tablet does not play this."
                  : null
                : before !== undefined && before.files === filesOf(number) && before.words !== words
                  ? "The question changed. Check that its recordings still match, in every language."
                  : null;
            return (
              <FileField
                key={`${number}-${language}`}
                id={slotFieldId(blockId, `question_${number}_audio`)}
                label={`Question ${number}`}
                hint={words}
                kind="audio"
                target={{ moduleCode, assetKey: questionAudioKey(blockId, number) }}
                files={files}
                language={language}
                required
                canWrite={canWrite}
                onUploaded={onChanged}
                onRemove={(asset) => setRemoving({ number, asset })}
              >
                {note ? <p className="mt-1 text-sm text-warning">{note}</p> : null}
              </FileField>
            );
          })}
      <DeleteFileDialog
        moduleCode={moduleCode}
        asset={removing?.asset ?? null}
        name={removing ? `the recording of question ${removing.number}` : ""}
        onClose={() => setRemoving(null)}
        onDeleted={onChanged}
      />
    </section>
  );
}
