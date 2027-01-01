/**
 * Game authoring route (WFP-43), /content/games. Walkthrough screen
 * "Game authoring and pass-and-play": configure picture cards, spoken
 * questions, reveal content and scoring without forcing one response per
 * session.
 */
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { GameAuthoring } from "@/components/content/GameAuthoring";
import { GAME_ACTIVITIES, getModule, moduleContextLabel } from "@/lib/demo/content";
import { DEMO_MODE } from "@/lib/api";

function GamesPageDemo() {
  // Serializable map, functions cannot cross the server→client boundary.
  const moduleLabels: Record<string, string> = Object.fromEntries(
    GAME_ACTIVITIES.map((g) => {
      const moduleRecord = getModule(g.moduleId);
      return [g.moduleId, moduleRecord ? moduleContextLabel(moduleRecord) : g.moduleId];
    }),
  );

  return (
    <>
      <PageHeader
        title="Game authoring"
        subtitle="Configure picture cards, spoken questions, reveal content and scoring without forcing one response per session."
        actions={
          <span className="text-xs text-muted">
            {GAME_ACTIVITIES.length} game activities · {GAME_ACTIVITIES.filter((g) => g.scored).length} scored
          </span>
        }
      />
      <GameAuthoring games={GAME_ACTIVITIES} moduleLabels={moduleLabels} />
    </>
  );
}

/** Live: games are edited on the screen that runs them, in the module. */
export default async function GamesPage(props: {
  searchParams: Promise<{ module?: string }>;
}) {
  if (!DEMO_MODE) {
    const sp = await props.searchParams;
    redirect(sp.module ? `/content/${encodeURIComponent(sp.module)}` : "/content");
  }
  return GamesPageDemo();
}
