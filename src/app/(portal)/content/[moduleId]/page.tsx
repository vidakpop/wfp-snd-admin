/**
 * Module editor route (WFP-43) — /content/[moduleId]. Server page resolving
 * the module from demo fixtures and rendering header, module settings and
 * the interactive editor (screen sequence, assets, release history).
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, PageHeader } from "@/components/ui";
import { ModuleEditor } from "@/components/content/ModuleEditor";
import {
  assetsForModule,
  gamesForModule,
  getModule,
  getPathway,
  moduleStatusMeta,
  releaseEventsForModule,
} from "@/lib/demo/content";
import { LivePending } from "@/components/shell/LivePending";
import { DEMO_MODE } from "@/lib/api";

const linkButtonClass =
  "inline-flex items-center rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft";

async function ModuleEditorPageDemo({
  params,
}: {
  params: Promise<{ moduleId: string }>;
}) {
  const { moduleId } = await params;
  const moduleRecord = getModule(moduleId);
  if (!moduleRecord) notFound();

  const pathway = getPathway(moduleRecord.pathwayId);
  const status = moduleStatusMeta(moduleRecord.status);
  const assets = assetsForModule(moduleRecord.id);
  const games = gamesForModule(moduleRecord.id);
  const history = releaseEventsForModule(moduleRecord.id);

  return (
    <>
      <nav className="mb-2 flex flex-wrap items-center gap-1.5 text-xs text-muted" aria-label="Breadcrumb">
        <Link href="/content" className="hover:text-teal">
          Course content
        </Link>
        <span aria-hidden="true">/</span>
        <span>{pathway?.tab ?? moduleRecord.id.slice(0, 3)}</span>
        <span aria-hidden="true">/</span>
        <span>
          Module {moduleRecord.sequence} / Edit
        </span>
      </nav>

      <PageHeader
        title="Module editor and screen sequence"
        subtitle="Build modules from reusable screen types, preserving facilitator workflow and content version."
        actions={
          <>
            <Link href="/content" className={linkButtonClass}>
              Back to library
            </Link>
            <Link href={`/content/assets?module=${moduleRecord.id}`} className={linkButtonClass}>
              Media library
            </Link>
            <Link href="/content/publish" className={linkButtonClass}>
              Review &amp; publish
            </Link>
          </>
        }
      />

      <div className="mb-2 flex flex-wrap items-baseline gap-x-3">
        <p className="text-lg font-semibold tracking-tight text-foreground">
          {moduleRecord.title}
        </p>
        <p className="text-sm text-muted-foreground">
          {moduleRecord.id} · {pathway?.name ?? ""} ·{" "}
          {pathway?.deliveryMode ?? ""} — {moduleRecord.screens.length} screens
          · {assets.length} assets · {games.length} game
          {games.length === 1 ? "" : "s"}
        </p>
      </div>

      {/* Module settings summary (§06 module configuration) */}
      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Module configuration
          </p>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex items-start justify-between gap-3">
              <dt className="text-muted">Module ID / version</dt>
              <dd className="text-right font-mono text-teal-dark">
                {moduleRecord.id} · {moduleRecord.version}
                {moduleRecord.draftVersion ? (
                  <span className="text-amber"> · draft {moduleRecord.draftVersion}</span>
                ) : null}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-muted">Status</dt>
              <dd>
                <Badge tone={status.tone}>{status.label}</Badge>
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-muted">Availability</dt>
              <dd className="max-w-[60%] text-right text-teal-dark">{moduleRecord.availability}</dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-muted">Prerequisites</dt>
              <dd className="text-right font-mono text-xs text-teal-dark">
                {moduleRecord.prerequisites.length > 0 ? moduleRecord.prerequisites.join(", ") : "None"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-muted">Jingle / IVR association</dt>
              <dd className="max-w-[60%] text-right font-mono text-xs text-teal-dark">
                {moduleRecord.jingleId ?? "— none associated"}
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Objectives
          </p>
          <ul className="mt-3 space-y-1.5 text-sm text-teal-dark">
            {moduleRecord.objectives.map((o) => (
              <li key={o} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />
                {o}
              </li>
            ))}
          </ul>
          {moduleRecord.notes && moduleRecord.notes.length > 0 ? (
            <div className="mt-3 space-y-1">
              {moduleRecord.notes.map((n) => (
                <p key={n} className="rounded-lg bg-sky-soft px-3 py-1.5 text-xs text-sky">
                  {n}
                </p>
              ))}
            </div>
          ) : null}
        </Card>

        <Card className="px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Languages &amp; translation coverage
          </p>
          <div className="mt-3 space-y-2">
            {moduleRecord.languages.map((lang) => {
              const total = moduleRecord.screens.length;
              const approved = moduleRecord.screens.filter(
                (s) => (s.translationState[lang] ?? (s.text[lang] ? "approved" : "missing")) === "approved",
              ).length;
              const pending = moduleRecord.screens.filter(
                (s) => (s.translationState[lang] ?? (s.text[lang] ? "approved" : "missing")) === "pending",
              ).length;
              return (
                <div key={lang} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-teal-dark">{lang}</span>
                  <span className="text-xs text-muted">
                    {approved} / {total} screens approved
                    {pending > 0 ? ` · ${pending} in translation` : ""}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-muted">
            Read-aloud audio attaches per screen key; missing approved text or
            audio blocks the language package (admin brief §05).
          </p>
        </Card>
      </div>

      <ModuleEditor module={moduleRecord} assets={assets} games={games} history={history} />
    </>
  );
}

export default function ModuleEditorPage(props: Parameters<typeof ModuleEditorPageDemo>[0]) {
  if (!DEMO_MODE) {
    return (
      <>
        <PageHeader
          title="Module editor"
          subtitle="Edit the module screen sequence, narration and assets."
        />
        <LivePending
          title="Module editor"
          service="Content package registry"
          detail="Module authoring writes to the content registry, which ships with the content service. Until then this editor would show fixture data, which connected deployments never present as real."
          ticket="WFP-46"
        />
      </>
    );
  }
  return ModuleEditorPageDemo(props);
}
