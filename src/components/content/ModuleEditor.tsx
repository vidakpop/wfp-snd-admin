"use client";

/**
 * Module editor (WFP-43) — walkthrough screen "Module editor and screen
 * sequence". Ordered screen list built from the real tablet engine block
 * types with drag-free reorder buttons (up/down), per-screen text by
 * language, facilitator instructions, asset slots, optional/required flag,
 * and a draft tablet preview panel so translators see context. Save draft
 * flags missing assets, required screens and pending translations.
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge, Button, Card, CardHeader, EmptyState } from "@/components/ui";
import { TabletPreview } from "./TabletPreview";
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, LockIcon, PlusIcon } from "./icons";
import {
  ASSET_KIND_LABELS,
  LANGUAGE_LABELS,
  REQUIRED_SCREEN_TYPES,
  SCREEN_TYPE_META,
  SCREEN_TYPE_ORDER,
  type AssetRecord,
  type GameActivity,
  type LanguageCode,
  type Module,
  type ModuleReleaseEvent,
  type Screen,
  type ScreenType,
  type TranslationState,
  assetStateMeta,
  rightsMeta,
  translationMeta,
} from "@/lib/demo/content";

const inputClass =
  "w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-teal-dark placeholder:text-muted/70 disabled:bg-offwhite disabled:text-muted";
const fieldLabel =
  "mb-1 block text-xs font-semibold uppercase tracking-wide text-muted";

type Tab = "screens" | "assets" | "history";

function effectiveTranslationState(
  screen: Screen,
  lang: LanguageCode,
): TranslationState {
  return screen.translationState[lang] ?? (screen.text[lang] ? "approved" : "missing");
}

function computeValidationFlags(screens: Screen[], languages: LanguageCode[]): string[] {
  const flags: string[] = [];
  for (const type of REQUIRED_SCREEN_TYPES) {
    if (!screens.some((s) => s.type === type && s.required)) {
      flags.push(`Required screen missing: ${SCREEN_TYPE_META[type].label}`);
    }
  }
  screens.forEach((s, i) => {
    const pos = String(i + 1).padStart(2, "0");
    for (const sl of s.assetSlots) {
      if (sl.required && sl.assetId === null) {
        flags.push(`Screen ${pos} · ${s.title} — ${sl.label} not attached`);
      }
    }
    for (const lang of languages) {
      const state = effectiveTranslationState(s, lang);
      if (state === "missing") {
        flags.push(`Screen ${pos} · ${s.title} — ${LANGUAGE_LABELS[lang]} text missing`);
      } else if (state === "pending") {
        flags.push(`Screen ${pos} · ${s.title} — ${LANGUAGE_LABELS[lang]} translation pending linguistic review`);
      }
    }
  });
  return flags;
}

export function ModuleEditor({
  module,
  assets,
  games,
  history,
}: {
  module: Module;
  assets: AssetRecord[];
  games: GameActivity[];
  history: ModuleReleaseEvent[];
}) {
  const locked = module.status === "locked";
  const [tab, setTab] = useState<Tab>("screens");
  const [screens, setScreens] = useState<Screen[]>(module.screens);
  const [selectedId, setSelectedId] = useState<string>(module.screens[0]?.id ?? "");
  const [previewLang, setPreviewLang] = useState<LanguageCode>(module.languages[0] ?? "EN");
  const [addType, setAddType] = useState<ScreenType>("story");
  const [newCount, setNewCount] = useState(0);
  const [screenSaved, setScreenSaved] = useState<string | null>(null);
  const [draftSaved, setDraftSaved] = useState<{ flags: number } | null>(null);

  const selected = screens.find((s) => s.id === selectedId) ?? screens[0];
  const flags = useMemo(
    () => computeValidationFlags(screens, module.languages),
    [screens, module.languages],
  );

  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= screens.length) return;
    setScreens((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const update = (patch: Partial<Screen>) => {
    if (!selected) return;
    setScreens((prev) =>
      prev.map((s) => (s.id === selected.id ? { ...s, ...patch } : s)),
    );
    setDraftSaved(null);
  };

  const updateText = (lang: LanguageCode, value: string) => {
    if (!selected) return;
    update({
      text: { ...selected.text, [lang]: value },
      translationState: {
        ...selected.translationState,
        [lang]: value.trim().length === 0 ? "missing" : (selected.translationState[lang] ?? "pending"),
      },
    });
  };

  const updateSlotAsset = (slotIndex: number, assetId: string | null) => {
    if (!selected) return;
    const assetSlots = selected.assetSlots.map((sl, i) =>
      i === slotIndex ? { ...sl, assetId } : sl,
    );
    update({ assetSlots });
  };

  const addScreen = () => {
    const id = `${module.id.toLowerCase()}_new_${newCount + 1}`;
    const n = String(screens.length + 1).padStart(2, "0");
    const screen: Screen = {
      id,
      key: `${module.id.toLowerCase()}_${addType}_${n}`,
      type: addType,
      title: SCREEN_TYPE_META[addType].label,
      required: false,
      facilitatorInstructions: "",
      text: { EN: "" },
      translationState: { EN: "missing" },
      assetSlots: [],
      navigation: "",
      accessibilityLabel: "",
    };
    setScreens((prev) => [...prev, screen]);
    setSelectedId(id);
    setNewCount((c) => c + 1);
    setDraftSaved(null);
  };

  const saveDraft = () => {
    setScreenSaved(null);
    setDraftSaved({ flags: flags.length });
  };

  /* ---------------- Tabs ---------------- */

  const tabs: { id: Tab; label: string }[] = [
    { id: "screens", label: "Screens" },
    { id: "assets", label: `Assets (${assets.length})` },
    { id: "history", label: `Release history (${history.length})` },
  ];

  return (
    <div>
      {/* Locked banner (content gate) */}
      {locked ? (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-border bg-rose-soft px-4 py-3">
          <LockIcon className="mt-0.5 h-4 w-4 shrink-0 text-rose" />
          <p className="text-sm text-rose">
            Locked pending clinical sign-off — <strong>publishable: false</strong>.
            Editing is disabled until the draft-merge defects and the Naserian vs
            Nkoitoi mother-name conflict are resolved and clinical sign-off is
            obtained (content gate, Hub 06).
          </p>
        </div>
      ) : null}

      {/* Tab bar */}
      <div className="mb-4 flex flex-wrap items-center gap-2" role="tablist" aria-label="Module editor sections">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              tab === t.id
                ? "bg-mint text-teal border border-teal/40"
                : "bg-white text-teal-dark border border-border hover:bg-mint-soft"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "screens" ? (
        <div>
          {/* Draft saved banner */}
          {draftSaved ? (
            <div className="mb-4 rounded-xl border border-border bg-mint-soft px-4 py-3">
              <p className="text-sm font-medium text-teal-dark">
                <CheckIcon className="mr-1.5 inline h-4 w-4 text-teal" />
                Draft saved — {module.draftVersion ?? module.version} · 28 Dec 2026,
                14:30 EAT (demo)
              </p>
              <p className="mt-0.5 text-xs text-muted">
                {draftSaved.flags === 0
                  ? "No validation flags — the module is ready for review."
                  : `${draftSaved.flags} validation flag${draftSaved.flags === 1 ? "" : "s"} recorded with the draft (see Validation).`}
              </p>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Column 1 — ordered screen list */}
            <div className="lg:col-span-3">
              <Card>
                <CardHeader title="Screen order" description={`${screens.length} screens`} />
                <ol className="py-2">
                  {screens.map((s, i) => (
                    <li
                      key={s.id}
                      className={`border-b border-border/60 px-3 py-2.5 last:border-b-0 ${
                        s.id === selected?.id ? "bg-mint" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedId(s.id)}
                          className="min-w-0 flex-1 text-left"
                          aria-current={s.id === selected?.id ? "true" : undefined}
                        >
                          <p className="font-mono text-[11px] text-muted">
                            {String(i + 1).padStart(2, "0")} · {s.key}
                          </p>
                          <p className="mt-0.5 truncate text-sm font-medium text-teal-dark">
                            {s.title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <Badge tone="mint">{SCREEN_TYPE_META[s.type].label}</Badge>
                            <Badge tone={s.required ? "teal" : "gray"}>
                              {s.required ? "Required" : "Optional"}
                            </Badge>
                          </div>
                        </button>
                        <div className="flex flex-col gap-1">
                          <button
                            type="button"
                            aria-label={`Move screen ${i + 1} up`}
                            disabled={locked || i === 0}
                            onClick={() => move(i, -1)}
                            className="rounded-md border border-border bg-white p-1 text-teal hover:bg-mint-soft disabled:opacity-40"
                          >
                            <ArrowUpIcon className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Move screen ${i + 1} down`}
                            disabled={locked || i === screens.length - 1}
                            onClick={() => move(i, 1)}
                            className="rounded-md border border-border bg-white p-1 text-teal hover:bg-mint-soft disabled:opacity-40"
                          >
                            <ArrowDownIcon className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
                <div className="flex items-center gap-2 border-t border-border/70 px-3 py-3">
                  <select
                    aria-label="New screen type"
                    value={addType}
                    disabled={locked}
                    onChange={(e) => setAddType(e.target.value as ScreenType)}
                    className="min-w-0 flex-1 rounded-lg border border-border bg-white px-2 py-2 text-xs text-teal-dark"
                  >
                    {SCREEN_TYPE_ORDER.map((t) => (
                      <option key={t} value={t}>
                        {SCREEN_TYPE_META[t].label}
                      </option>
                    ))}
                  </select>
                  <Button variant="secondary" disabled={locked} onClick={addScreen} className="px-2.5! py-2!">
                    <PlusIcon className="h-4 w-4" />
                    Add screen
                  </Button>
                </div>
              </Card>
            </div>

            {/* Column 2 — per-screen editor */}
            <div className="lg:col-span-5">
              {selected ? (
                <Card>
                  <CardHeader
                    title="Per screen"
                    description={`${module.id} · ${moduleContextLabelShort(module)} · Edit`}
                  />
                  <div className="space-y-4 px-5 py-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className={fieldLabel} htmlFor="screen-key">Screen key</label>
                        <input id="screen-key" className={`${inputClass} font-mono`} value={selected.key} readOnly />
                      </div>
                      <div>
                        <label className={fieldLabel} htmlFor="screen-type">Screen type (block)</label>
                        <select
                          id="screen-type"
                          className={inputClass}
                          value={selected.type}
                          disabled={locked}
                          onChange={(e) => update({ type: e.target.value as ScreenType })}
                        >
                          {SCREEN_TYPE_ORDER.map((t) => (
                            <option key={t} value={t}>
                              {SCREEN_TYPE_META[t].label} — {SCREEN_TYPE_META[t].blurb}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className={fieldLabel} htmlFor="screen-title">Screen title</label>
                      <input
                        id="screen-title"
                        className={inputClass}
                        value={selected.title}
                        disabled={locked}
                        onChange={(e) => update({ title: e.target.value })}
                      />
                    </div>

                    <label className="flex items-center gap-2 text-sm text-teal-dark">
                      <input
                        type="checkbox"
                        checked={selected.required}
                        disabled={locked}
                        onChange={(e) => update({ required: e.target.checked })}
                      />
                      Required screen (unchecked = optional)
                    </label>

                    <div>
                      <label className={fieldLabel} htmlFor="facilitator-instructions">
                        Facilitator instructions
                      </label>
                      <textarea
                        id="facilitator-instructions"
                        className={inputClass}
                        rows={3}
                        value={selected.facilitatorInstructions}
                        disabled={locked}
                        onChange={(e) => update({ facilitatorInstructions: e.target.value })}
                        placeholder="Shown to the facilitator only, never to participants"
                      />
                    </div>

                    {/* Text by language */}
                    <div>
                      <p className={fieldLabel}>Screen text by language</p>
                      <div className="space-y-3">
                        {module.languages.map((lang) => {
                          const state = effectiveTranslationState(selected, lang);
                          const meta = translationMeta(state);
                          return (
                            <div key={lang}>
                              <div className="mb-1 flex items-center justify-between">
                                <span className="text-xs font-medium text-teal-dark">
                                  {LANGUAGE_LABELS[lang]} ({lang})
                                </span>
                                <Badge tone={meta.tone}>{meta.label}</Badge>
                              </div>
                              <textarea
                                aria-label={`Screen text — ${LANGUAGE_LABELS[lang]}`}
                                className={inputClass}
                                rows={2}
                                value={selected.text[lang] ?? ""}
                                disabled={locked}
                                onChange={(e) => updateText(lang, e.target.value)}
                                placeholder={
                                  lang === "SAQ"
                                    ? "Samburu copy from the approved OLM master script"
                                    : "Text shown on the tablet screen"
                                }
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Asset slots */}
                    <div>
                      <p className={fieldLabel}>Asset slots</p>
                      {selected.assetSlots.length === 0 ? (
                        <p className="text-xs text-muted">
                          No media on this screen type.
                        </p>
                      ) : (
                        <ul className="space-y-2">
                          {selected.assetSlots.map((sl, i) => {
                            const attached = sl.assetId !== null;
                            const isGame = sl.kind === "game";
                            const game = isGame
                              ? games.find((g) => g.id === sl.assetId)
                              : undefined;
                            return (
                              <li
                                key={`${sl.kind}-${sl.label}-${i}`}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm text-teal-dark">
                                    {sl.label}
                                    {sl.required ? (
                                      <span className="text-rose"> *</span>
                                    ) : null}
                                    <span className="ml-1.5 text-[11px] text-muted">
                                      {ASSET_KIND_LABELS[sl.kind]}
                                    </span>
                                  </p>
                                  {attached ? (
                                    isGame ? (
                                      <p className="truncate font-mono text-[11px] text-teal">
                                        {game ? `${game.id} — ${game.name}` : sl.assetId}
                                      </p>
                                    ) : (
                                      <p className="truncate font-mono text-[11px] text-teal">
                                        {sl.assetId}
                                      </p>
                                    )
                                  ) : (
                                    <p className="text-[11px] text-amber">Not attached</p>
                                  )}
                                </div>
                                <div className="flex items-center gap-2">
                                  {isGame ? (
                                    <Link
                                      href="/content/games"
                                      className="text-xs font-medium text-teal hover:underline"
                                    >
                                      Open game authoring
                                    </Link>
                                  ) : (
                                    <select
                                      aria-label={`${sl.label} — attach asset`}
                                      className="rounded-lg border border-border bg-white px-2 py-1.5 text-xs text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary disabled:bg-offwhite"
                                      value={sl.assetId ?? ""}
                                      disabled={locked}
                                      onChange={(e) =>
                                        updateSlotAsset(i, e.target.value === "" ? null : e.target.value)
                                      }
                                    >
                                      <option value="">— not attached —</option>
                                      {assets
                                        .filter((a) => a.kind === sl.kind)
                                        .map((a) => (
                                          <option key={a.id} value={a.id}>
                                            {a.file}
                                            {a.state === "ready" ? "" : ` (${a.state})`}
                                          </option>
                                        ))}
                                    </select>
                                  )}
                                  <Link
                                    href={`/content/assets?module=${module.id}`}
                                    className="text-xs font-medium text-teal hover:underline"
                                  >
                                    Replace in library
                                  </Link>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className={fieldLabel} htmlFor="screen-navigation">Navigation</label>
                        <input
                          id="screen-navigation"
                          className={inputClass}
                          value={selected.navigation}
                          disabled={locked}
                          onChange={(e) => update({ navigation: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className={fieldLabel} htmlFor="screen-accessibility">Accessibility label</label>
                        <input
                          id="screen-accessibility"
                          className={inputClass}
                          value={selected.accessibilityLabel}
                          disabled={locked}
                          onChange={(e) => update({ accessibilityLabel: e.target.value })}
                        />
                      </div>
                    </div>

                    {screenSaved ? (
                      <p className="rounded-lg bg-mint-soft px-3 py-2 text-xs text-teal">
                        <CheckIcon className="mr-1 inline h-3.5 w-3.5" />
                        {screenSaved}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button
                        variant="secondary"
                        disabled={locked}
                        onClick={() =>
                          setScreenSaved(
                            `Screen “${selected.title}” saved to draft ${module.draftVersion ?? module.version} (demo).`,
                          )
                        }
                      >
                        Save screen
                      </Button>
                      <Button disabled={locked} onClick={saveDraft}>
                        Save draft
                      </Button>
                      {locked ? (
                        <span className="text-xs text-muted">
                          Read-only — module locked by content gate
                        </span>
                      ) : null}
                    </div>
                  </div>
                </Card>
              ) : (
                <Card>
                  <EmptyState
                    title="No screen selected"
                    description="Add a screen to start building the sequence."
                  />
                </Card>
              )}
            </div>

            {/* Column 3 — preview + validation */}
            <div className="space-y-4 lg:col-span-4">
              <Card className="px-5 py-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Draft preview
                  </p>
                  <label className="flex items-center gap-2 text-xs font-medium text-muted">
                    Language
                    <select
                      aria-label="Preview language"
                      className="rounded-lg border border-border bg-white px-2 py-1.5 text-sm text-teal-dark transition-colors placeholder:text-muted/70 hover:border-primary/40 focus-visible:border-primary"
                      value={previewLang}
                      onChange={(e) => setPreviewLang(e.target.value as LanguageCode)}
                    >
                      {module.languages.map((l) => (
                        <option key={l} value={l}>
                          {LANGUAGE_LABELS[l]} ({l})
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {selected ? (
                  <TabletPreview
                    moduleCode={module.id}
                    screenKey={selected.key}
                    blockLabel={SCREEN_TYPE_META[selected.type].label}
                    languageLabel={`${LANGUAGE_LABELS[previewLang]} (${previewLang})`}
                    title={selected.title}
                    text={
                      selected.text[previewLang] ??
                      `[${LANGUAGE_LABELS[previewLang]} text missing — read-aloud unavailable]`
                    }
                    translationState={effectiveTranslationState(selected, previewLang)}
                    mediaHint={
                      selected.type === "story"
                        ? selected.assetSlots.find((s) => s.kind === "video")?.assetId ?? null
                        : selected.type === "game"
                          ? "Tap picture to hear question"
                          : null
                    }
                    audioFile={
                      selected.assetSlots.find((s) => s.kind === "audio")?.assetId ?? null
                    }
                    hint={selected.navigation}
                  />
                ) : null}
                <p className="mt-3 text-xs text-muted">
                  Render actual tablet view with the selected language and version —
                  the preview always reflects the draft, never the published release.
                </p>
              </Card>

              <Card className="px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Validation
                </p>
                {flags.length === 0 ? (
                  <p className="mt-2 flex items-center gap-2 text-sm text-teal">
                    <CheckIcon className="h-4 w-4" />
                    All required screens and assets in place.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1.5">
                    {flags.slice(0, 6).map((f) => (
                      <li key={f} className="text-xs leading-relaxed text-amber">
                        {f}
                      </li>
                    ))}
                    {flags.length > 6 ? (
                      <li className="text-xs text-muted">
                        + {flags.length - 6} more flags
                      </li>
                    ) : null}
                  </ul>
                )}
                <p className="mt-2 text-xs text-muted">
                  Save draft records these flags; missing assets or required screens
                  block release.
                </p>
              </Card>

              <Card className="px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Sequence
                </p>
                <p className="mt-2 text-xs leading-relaxed text-teal-dark">
                  Welcome → house rules → recap / icebreaker → story → guided
                  discussion → game → reflect → promise &amp; close. The jingle and
                  final checklist attach to the closing screen; games interleave
                  between scenes.
                </p>
              </Card>
            </div>
          </div>
        </div>
      ) : null}

      {tab === "assets" ? (
        <Card>
          <CardHeader
            title={`${module.id} media assets`}
            description="Upload versioned videos, read-aloud clips, images, jingles, captions and game assets for offline packages."
            actions={
              <Link
                href={`/content/assets?module=${module.id}`}
                className="text-sm font-medium text-teal hover:underline"
              >
                Open media library
              </Link>
            }
          />
          {assets.length === 0 ? (
            <EmptyState
              title="No assets attached to this module"
              description="Placeholder-driven modules list their assets once OLM production lands."
              action={
                <Link
                  href={`/content/assets?module=${module.id}`}
                  className="text-sm font-medium text-teal hover:underline"
                >
                  Upload asset
                </Link>
              }
            />
          ) : (
            <div className="max-w-full overflow-x-auto">
              <table className="w-full min-w-[46rem]">
                <thead>
                  <tr className="table-head">
                    <th scope="col" className="px-4 py-3 text-left">File / asset</th>
                    <th scope="col" className="px-4 py-3 text-left">Type</th>
                    <th scope="col" className="px-4 py-3 text-left">Lang</th>
                    <th scope="col" className="px-4 py-3 text-left">Version</th>
                    <th scope="col" className="px-4 py-3 text-left">Size</th>
                    <th scope="col" className="px-4 py-3 text-left">Rights</th>
                    <th scope="col" className="px-4 py-3 text-left">State</th>
                  </tr>
                </thead>
                <tbody>
                  {assets.map((a) => {
                    const rights = rightsMeta(a.rights);
                    const state = assetStateMeta(a.state);
                    return (
                      <tr key={a.id} className="table-row">
                        <td className="table-cell">
                          <p className="font-mono text-sm text-teal-dark">{a.file}</p>
                          {a.note ? (
                            <p className="mt-0.5 max-w-[16rem] text-[11px] text-muted">{a.note}</p>
                          ) : null}
                        </td>
                        <td className="table-cell">{ASSET_KIND_LABELS[a.kind]}</td>
                        <td className="table-cell">{a.language ?? "—"}</td>
                        <td className="table-cell font-mono text-xs">{a.version}</td>
                        <td className="table-cell">{a.size}</td>
                        <td className="table-cell">
                          <Badge tone={rights.tone}>{rights.label}</Badge>
                        </td>
                        <td className="table-cell">
                          <Badge tone={state.tone}>{state.label}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : null}

      {tab === "history" ? (
        <Card>
          <CardHeader
            title={`${module.id} release history`}
            description="Immutable releases — old versions remain reportable."
            actions={
              <Link
                href="/content/publish"
                className="text-sm font-medium text-teal hover:underline"
              >
                Review &amp; publish
              </Link>
            }
          />
          {history.length === 0 ? (
            <EmptyState
              title="No release history yet"
              description="This module is still in draft — releases appear here once a package is validated and published."
            />
          ) : (
            <ul className="divide-y divide-border/70">
              {history.map((h) => (
                <li key={h.version} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5">
                  <div>
                    <p className="font-mono text-sm font-semibold text-teal-dark">
                      {h.version}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {h.at} · {h.actor}
                    </p>
                    <p className="mt-1 max-w-xl text-xs text-teal-dark">{h.note}</p>
                  </div>
                  <Badge
                    tone={
                      h.state === "released"
                        ? "teal"
                        : h.state === "in review"
                          ? "amber"
                          : h.state === "locked"
                            ? "rose"
                            : "gray"
                    }
                  >
                    {h.state}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ) : null}
    </div>
  );
}

/** Short context label for the per-screen header, e.g. "Module 1 / Edit". */
function moduleContextLabelShort(module: Module): string {
  return `Module ${module.sequence} / Edit`;
}
