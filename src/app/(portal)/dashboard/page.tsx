import { PageHeader, EmptyState } from "@/components/ui";

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Monitor delivery, learning and synchronisation at a glance."
      />
      <EmptyState
        title="Dashboard — scaffolded"
        description="This section is pre-wired and ready for its feature build. Data layer: src/lib/api.ts (demo fixtures until the FastAPI backend is connected)."
      />
    </>
  );
}
