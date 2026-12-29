import { PageHeader, EmptyState } from "@/components/ui";

export default function DevicesPage() {
  return (
    <>
      <PageHeader
        title="Devices & sync"
        subtitle="Inventory, sync health, versions and diagnostics."
      />
      <EmptyState
        title="Devices & sync — scaffolded"
        description="This section is pre-wired and ready for its feature build. Data layer: src/lib/api.ts (demo fixtures until the FastAPI backend is connected)."
      />
    </>
  );
}
