import { PageHeader, EmptyState } from "@/components/ui";

export default function AdministrationPage() {
  return (
    <>
      <PageHeader
        title="Administration"
        subtitle="Roles, permissions, audit trail and settings."
      />
      <EmptyState
        title="Administration — scaffolded"
        description="This section is pre-wired and ready for its feature build. Data layer: src/lib/api.ts (demo fixtures until the FastAPI backend is connected)."
      />
    </>
  );
}
