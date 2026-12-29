import { PageHeader, EmptyState } from "@/components/ui";

export default function CommunitiesPage() {
  return (
    <>
      <PageHeader
        title="Communities & groups"
        subtitle="Community register, cohorts, facilitator and device assignments."
      />
      <EmptyState
        title="Communities & groups — scaffolded"
        description="This section is pre-wired and ready for its feature build. Data layer: src/lib/api.ts (demo fixtures until the FastAPI backend is connected)."
      />
    </>
  );
}
