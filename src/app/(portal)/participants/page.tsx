import { PageHeader, EmptyState } from "@/components/ui";

export default function ParticipantsPage() {
  return (
    <>
      <PageHeader
        title="Participants"
        subtitle="Coded participant profiles, bulk upload and PIN lifecycle."
      />
      <EmptyState
        title="Participants — scaffolded"
        description="This section is pre-wired and ready for its feature build. Data layer: src/lib/api.ts (demo fixtures until the FastAPI backend is connected)."
      />
    </>
  );
}
