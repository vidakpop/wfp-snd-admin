import { PageHeader, EmptyState } from "@/components/ui";

export default function FacilitatorsPage() {
  return (
    <>
      <PageHeader
        title="Facilitators"
        subtitle="Staff records, assignments, devices and delivery history."
      />
      <EmptyState
        title="Facilitators — scaffolded"
        description="This section is pre-wired and ready for its feature build. Data layer: src/lib/api.ts (demo fixtures until the FastAPI backend is connected)."
      />
    </>
  );
}
