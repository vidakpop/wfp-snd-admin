"use client";

/**
 * "Create module" action (walkthrough, Course library). Opens a demo dialog
 * with the §06 module configuration fields. Demo only: submissions show a
 * confirmation note — records persist once the FastAPI backend is connected.
 */
import { useState } from "react";
import { Badge, Button } from "@/components/ui";
import { LANGUAGE_LABELS, PATHWAYS, type LanguageCode } from "@/lib/demo/content";
import { PlusIcon } from "./icons";

const inputClass =
  "w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark placeholder:text-muted/70";

export function CreateModuleButton() {
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [title, setTitle] = useState("");
  const [pathwayId, setPathwayId] = useState(PATHWAYS[0].id);
  const [languages, setLanguages] = useState<LanguageCode[]>(["EN", "SAQ"]);

  const pathway = PATHWAYS.find((p) => p.id === pathwayId) ?? PATHWAYS[0];

  const toggleLanguage = (code: LanguageCode) => {
    setLanguages((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  const canSubmit = title.trim().length > 0 && languages.length > 0;

  return (
    <>
      <Button onClick={() => { setSubmitted(false); setOpen(true); }}>
        <PlusIcon className="h-4 w-4" />
        Create module
      </Button>

      {open ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-teal-dark/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-module-title"
            className="w-full max-w-lg rounded-xl border border-border bg-white shadow-lg"
          >
            <div className="flex items-start justify-between gap-3 border-b border-border/70 px-5 py-4">
              <div>
                <h2 id="create-module-title" className="text-sm font-semibold text-teal-dark">
                  Create module
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  Content templates, not an unrestricted page builder (admin brief §06).
                </p>
              </div>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Close
              </Button>
            </div>

            {submitted ? (
              <div className="px-5 py-8 text-center">
                <Badge tone="mint">Draft module queued</Badge>
                <p className="mt-3 text-sm text-teal-dark">
                  “{title.trim()}” would be created as a v0.1.0 draft in{" "}
                  {pathway.name}.
                </p>
                <p className="mt-1 text-xs text-muted">
                  Demo — the record saves when the content backend is connected.
                  New modules start from the standard screen sequence.
                </p>
                <div className="mt-4">
                  <Button onClick={() => setOpen(false)}>Done</Button>
                </div>
              </div>
            ) : (
              <form
                className="space-y-4 px-5 py-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (canSubmit) setSubmitted(true);
                }}
              >
                <div>
                  <label
                    htmlFor="new-module-title"
                    className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted"
                  >
                    Module title *
                  </label>
                  <input
                    id="new-module-title"
                    className={inputClass}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Caring for a sick child at home"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-module-pathway"
                    className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted"
                  >
                    Pathway *
                  </label>
                  <select
                    id="new-module-pathway"
                    className={inputClass}
                    value={pathwayId}
                    onChange={(e) => setPathwayId(e.target.value)}
                  >
                    {PATHWAYS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.audience} · {p.deliveryMode})
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-xs text-muted">
                    Availability follows the pathway rule: {pathway.availabilityRule}
                  </p>
                </div>

                <fieldset>
                  <legend className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                    Supported languages *
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {(["EN", "SAQ", "SW"] as LanguageCode[]).map((code) => (
                      <label
                        key={code}
                        className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-sm text-teal-dark"
                      >
                        <input
                          type="checkbox"
                          checked={languages.includes(code)}
                          onChange={() => toggleLanguage(code)}
                        />
                        {LANGUAGE_LABELS[code]} ({code})
                      </label>
                    ))}
                  </div>
                </fieldset>

                <p className="rounded-lg bg-sky-soft px-3 py-2 text-xs text-sky">
                  Read-aloud audio is mandatory for every screen text element; missing
                  approved text or audio blocks the language package (admin brief §05).
                </p>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button variant="secondary" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={!canSubmit}>
                    Create draft
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
