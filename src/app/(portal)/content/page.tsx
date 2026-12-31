/**
 * Course library (WFP-43), walkthrough screen "Course library".
 * Organise modules by audience and delivery mode, keeping facilitator
 * sessions distinct from PBW household learning. Pathway tabs are URL-driven
 * (?pathway=) so the page stays a Server Component; module rows open the
 * screen sequence / asset editor.
 *
 * Live mode: the page is the same Server-Component gate, but the body is
 * the registry course library (GET /admin/modules[?audience_track=]) -
 * audience tabs URL-driven (?audience=) exactly like the demo tabs.
 */
import Link from "next/link";
import { Badge, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { CreateModuleButton } from "@/components/content/CreateModuleButton";
import {
  CONTENT_AS_OF,
  PATHWAYS,
  type Module,
  type Pathway,
  getPathway,
  moduleStatusMeta,
  modulesForPathway,
} from "@/lib/demo/content";
import { CourseLibraryLive } from "@/components/content/CourseLibraryLive";
import { CreateModuleButtonLive } from "@/components/content/CreateModuleButtonLive";
import { parseAudienceTrack } from "@/components/content/module-meta";
import { DEMO_MODE } from "@/lib/api";

const TAB_BASE =
  "rounded-lg px-3.5 py-2 text-sm font-medium transition-colors";
const TAB_ACTIVE = "bg-mint text-teal border border-teal/40";
const TAB_IDLE = "bg-white text-teal-dark border border-border hover:bg-mint-soft";

function PathwayTabs({ current }: { current: Pathway }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2" role="tablist" aria-label="Pathways">
      {PATHWAYS.map((p) => {
        const count = p.moduleOrder.length;
        const active = p.id === current.id;
        return (
          <Link
            key={p.id}
            href={`/content?pathway=${p.id}`}
            role="tab"
            aria-selected={active}
            className={`${TAB_BASE} ${active ? TAB_ACTIVE : TAB_IDLE}`}
          >
            {p.tab}
            <span className="ml-1.5 text-xs text-muted">{count > 0 ? count : "-"}</span>
          </Link>
        );
      })}
    </div>
  );
}

function StatusCell({ module }: { module: Module }) {
  const meta = moduleStatusMeta(module.status);
  return (
    <div className="flex flex-col items-start gap-1">
      <Badge tone={meta.tone}>{meta.label}</Badge>
      {module.flags?.map((flag) => (
        <span key={flag} className="text-[11px] leading-tight text-amber">
          {flag}
        </span>
      ))}
      {module.status === "locked" && module.statusNote ? (
        <span className="max-w-[16rem] text-[11px] leading-tight text-muted">
          {module.statusNote}
        </span>
      ) : null}
    </div>
  );
}

function ModuleTable({ modules }: { modules: Module[] }) {
  return (
    <div className="max-w-full overflow-x-auto">
      <table className="w-full min-w-[52rem]">
        <thead>
          <tr className="table-head">
            <th scope="col" className="px-4 py-3 text-left">Module</th>
            <th scope="col" className="px-4 py-3 text-left">Title</th>
            <th scope="col" className="px-4 py-3 text-left">Version</th>
            <th scope="col" className="px-4 py-3 text-left">Languages</th>
            <th scope="col" className="px-4 py-3 text-left">Availability</th>
            <th scope="col" className="px-4 py-3 text-left">Status</th>
          </tr>
        </thead>
        <tbody>
          {modules.map((m) => {
            return (
              <tr key={m.id} className="table-row">
                <td className="table-cell">
                  <Link
                    href={`/content/${m.id}`}
                    className="font-mono text-sm font-semibold text-teal hover:underline"
                  >
                    {m.id}
                  </Link>
                  <p className="mt-0.5 text-[11px] text-muted">#{m.sequence}</p>
                </td>
                <td className="table-cell max-w-[18rem]">
                  <Link
                    href={`/content/${m.id}`}
                    className="text-sm font-medium text-teal-dark hover:text-teal"
                  >
                    {m.title}
                  </Link>
                  {m.jingleId ? (
                    <p className="mt-0.5 font-mono text-[11px] text-muted">
                      jingle {m.jingleId}
                    </p>
                  ) : null}
                </td>
                <td className="table-cell">
                  <p className="font-mono text-sm text-teal-dark">{m.version}</p>
                  {m.draftVersion ? (
                    <p className="mt-0.5 text-[11px] text-amber">
                      draft {m.draftVersion} in review
                    </p>
                  ) : null}
                </td>
                <td className="table-cell">
                  <div className="flex flex-wrap gap-1">
                    {m.languages.map((l) => (
                      <Badge key={l} tone="gray">
                        {l}
                      </Badge>
                    ))}
                  </div>
                </td>
                <td className="table-cell max-w-[16rem]">
                  <p className="text-sm text-teal-dark">{m.availability}</p>
                  {m.prerequisites.length > 0 ? (
                    <p className="mt-0.5 text-[11px] text-muted">
                      Prerequisite: {m.prerequisites.join(", ")}
                    </p>
                  ) : null}
                </td>
                <td className="table-cell">
                  <StatusCell module={m} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

async function CourseLibraryPageDemo({
  searchParams,
}: {
  searchParams: Promise<{ pathway?: string; audience?: string }>;
}) {
  const sp = await searchParams;
  const pathway = getPathway(sp.pathway ?? "PW-MIL") ?? PATHWAYS[0];
  const modules = modulesForPathway(pathway.id);
  const published = modules.filter((m) => m.status === "published").length;
  const drafts = modules.filter((m) => m.status === "draft").length;
  const locked = modules.filter((m) => m.status === "locked").length;

  const summary =
    modules.length > 0
      ? `${modules.length} modules · ${published} published · ${drafts} draft${locked > 0 ? ` · ${locked} locked` : ""}`
      : "No modules yet";

  return (
    <>
      <PageHeader
        title="Course library"
        subtitle="Organise modules by audience and delivery mode, keeping facilitator sessions distinct from PBW household learning."
        actions={<CreateModuleButton />}
      />
      <p className="-mt-3 mb-5 text-xs text-muted">
        Catalogue as of <span className="font-medium text-teal-dark">{CONTENT_AS_OF}</span> ·
        demo fixtures, production content arrives only via approved, signed manifests
      </p>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <PathwayTabs current={pathway} />
        <div className="flex items-center gap-2 text-xs text-muted">
          <Badge tone={pathway.status === "published" ? "teal" : pathway.status === "draft" ? "gray" : "amber"}>
            {pathway.status === "awaiting approval" ? "Awaiting approval" : pathway.status}
          </Badge>
          <span>{pathway.audience} · {pathway.deliveryMode}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Module table */}
        <div className="xl:col-span-2">
          <Card>
            <CardHeader
              title={`${pathway.name}, ${summary}`}
              description={pathway.availabilityRule}
            />
            {modules.length === 0 ? (
              <EmptyState
                title="PBW facilitated sessions, list requires programme approval"
                description={
                  pathway.approvalNote ??
                  "No modules are authored for this pathway yet."
                }
                action={
                  <Badge tone="amber">Awaiting approval</Badge>
                }
              />
            ) : (
              <ModuleTable modules={modules} />
            )}
          </Card>
        </div>

        {/* Right column, walkthrough info cards */}
        <div className="space-y-4">
          <Card className="px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Pathways
            </p>
            <p className="mt-2 text-sm leading-relaxed text-teal-dark">
              MIL and husbands: six facilitator modules each; PBW household: 12
              modules; PBW facilitator list requires approval.
            </p>
            <p className="mt-2 text-xs text-muted">
              PBW group session content is kept separate from PBW home modules.
            </p>
          </Card>
          <Card className="px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Versioning
            </p>
            <p className="mt-2 text-sm leading-relaxed text-teal-dark">
              View the exact published version and draft state.
            </p>
            <p className="mt-2 text-xs text-muted">
              Releases are immutable; tablets may legitimately retain older
              content until the next sync.
            </p>
          </Card>
          <Card className="px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Editing
            </p>
            <p className="mt-2 text-sm leading-relaxed text-teal-dark">
              Select a module to open screen sequence and asset editor.
            </p>
            <p className="mt-2 text-xs text-muted">
              Build content from templates, not an unrestricted page builder.
            </p>
          </Card>
          <Card className="px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Releases
            </p>
            <p className="mt-2 text-sm leading-relaxed text-teal-dark">
              Manage audience, language, prerequisites and monthly assignment
              rules.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <Link
                href="/content/publish"
                className="text-sm font-medium text-teal hover:underline"
              >
                Manage releases
              </Link>
              <Badge tone="gray">Internal staff only</Badge>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

export default async function CourseLibraryPage(props: Parameters<typeof CourseLibraryPageDemo>[0]) {
  if (!DEMO_MODE) {
    const sp = await props.searchParams;
    const audience = parseAudienceTrack(sp.audience);
    return (
      <>
        <PageHeader
          title="Course library"
          subtitle="Organise modules by audience and delivery mode, keeping facilitator sessions distinct from PBW household learning."
          actions={<CreateModuleButtonLive />}
        />
        <CourseLibraryLive audience={audience} />
      </>
    );
  }
  return CourseLibraryPageDemo(props);
}
