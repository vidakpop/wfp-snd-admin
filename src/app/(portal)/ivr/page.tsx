import { PageHeader, EmptyState } from "@/components/ui";

export default function IvrPage() {
  return (
    <>
      <PageHeader
        title="IVR tracking"
        subtitle="Consent, campaigns, call attempts and exceptions."
      />
      <EmptyState
        title="IVR tracking — scaffolded"
        description="This section is pre-wired and ready for its feature build. Data layer: src/lib/api.ts (demo fixtures until the FastAPI backend is connected)."
      />
    </>
  );
}
