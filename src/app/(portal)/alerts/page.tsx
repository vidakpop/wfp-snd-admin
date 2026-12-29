import { PageHeader, EmptyState } from "@/components/ui";

export default function AlertsPage() {
  return (
    <>
      <PageHeader
        title="Alerts & exceptions"
        subtitle="Operational alerts with owners and resolution history."
      />
      <EmptyState
        title="Alerts & exceptions — scaffolded"
        description="This section is pre-wired and ready for its feature build. Data layer: src/lib/api.ts (demo fixtures until the FastAPI backend is connected)."
      />
    </>
  );
}
