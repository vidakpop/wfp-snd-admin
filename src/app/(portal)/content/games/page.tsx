/**
 * Game authoring route (WFP-43) — /content/games. Walkthrough screen
 * "Game authoring and pass-and-play": configure picture cards, spoken
 * questions, reveal content and scoring without forcing one response per
 * session.
 */
import { PageHeader } from "@/components/ui";
import { GameAuthoring } from "@/components/content/GameAuthoring";
import { GAME_ACTIVITIES, getModule, moduleContextLabel } from "@/lib/demo/content";
import { LivePending } from "@/components/shell/LivePending";
import { DEMO_MODE } from "@/lib/api";

function GamesPageDemo() {
  // Serializable map — functions cannot cross the server→client boundary.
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

export default function GamesPage() {
  if (!DEMO_MODE) {
    return (
      <>
        <PageHeader
          title="Game authoring"
          subtitle="Configure picture cards, spoken questions, reveal content and scoring without forcing one response per session."
        />
        <LivePending
          title="Game authoring"
          service="Content registry (game decks)"
          detail="Modules and assets are now managed in the content registry; game decks ship inside its signed content packages. The authoring UI ships next."
          ticket="WFP-EP-1"
        />
      </>
    );
  }
  return GamesPageDemo();
}
