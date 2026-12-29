import { PageHeader, EmptyState } from "@/components/ui";

export default function SupportPage() {
  return (
    <>
      <PageHeader
        title="Support contacts"
        subtitle="Offline help directory and escalation numbers."
      />
      <EmptyState
        title="Support contacts — scaffolded"
        description="This section is pre-wired and ready for its feature build. Data layer: src/lib/api.ts (demo fixtures until the FastAPI backend is connected)."
      />
    </>
  );
}
