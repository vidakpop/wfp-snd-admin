import { PageHeader, EmptyState } from "@/components/ui";

export default function ReportsPage() {
  return (
    <>
      <PageHeader
        title="Reports & exports"
        subtitle="WFP-facing summaries and restricted internal extracts."
      />
      <EmptyState
        title="Reports & exports — scaffolded"
        description="This section is pre-wired and ready for its feature build. Data layer: src/lib/api.ts (demo fixtures until the FastAPI backend is connected)."
      />
    </>
  );
}
