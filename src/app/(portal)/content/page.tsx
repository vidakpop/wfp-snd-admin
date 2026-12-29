import { PageHeader, EmptyState } from "@/components/ui";

export default function ContentPage() {
  return (
    <>
      <PageHeader
        title="Course content"
        subtitle="Pathways, modules, screens, media, games and publishing."
      />
      <EmptyState
        title="Course content — scaffolded"
        description="This section is pre-wired and ready for its feature build. Data layer: src/lib/api.ts (demo fixtures until the FastAPI backend is connected)."
      />
    </>
  );
}
