import { PageHeader, EmptyState } from "@/components/ui";

export default function AnalyticsPage() {
  return (
    <>
      <PageHeader
        title="Learning analytics"
        subtitle="Funnel, question, media and facilitator analytics."
      />
      <EmptyState
        title="Learning analytics — scaffolded"
        description="This section is pre-wired and ready for its feature build. Data layer: src/lib/api.ts (demo fixtures until the FastAPI backend is connected)."
      />
    </>
  );
}
