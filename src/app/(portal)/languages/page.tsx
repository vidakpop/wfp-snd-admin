import { PageHeader, EmptyState } from "@/components/ui";

export default function LanguagesPage() {
  return (
    <>
      <PageHeader
        title="Languages"
        subtitle="Language catalogue, translated labels and audio coverage."
      />
      <EmptyState
        title="Languages — scaffolded"
        description="This section is pre-wired and ready for its feature build. Data layer: src/lib/api.ts (demo fixtures until the FastAPI backend is connected)."
      />
    </>
  );
}
