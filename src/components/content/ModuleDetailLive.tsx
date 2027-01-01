"use client";

/** Loads one module and opens its workspace. */
import { LoadErrorBanner } from "@/components/administration/LoadErrorBanner";
import { NotFoundPanel } from "@/components/data/error-retry";
import { DetailSkeleton } from "@/components/data/skeleton";
import { useLiveResource } from "@/components/data/use-live-resource";
import { PageHeader } from "@/components/ui";
import { getModule } from "@/lib/api";
import { useCanWrite } from "@/lib/auth/session";
import { ModuleWorkspace } from "@/components/content/authoring/ModuleWorkspace";

export function ModuleDetailLive({
  moduleCode,
  initialScreen,
  initialCheck,
}: {
  moduleCode: string;
  initialScreen: string | null;
  initialCheck: boolean;
}) {
  const canWrite = useCanWrite();
  const resource = useLiveResource(() => getModule(moduleCode));

  if (resource.phase === "error" && resource.error !== null) {
    if (resource.error.isNotFound) {
      return <NotFoundPanel code={moduleCode} label="module" backHref="/content" />;
    }
    return (
      <>
        <PageHeader title={moduleCode} />
        <LoadErrorBanner label="This module" error={resource.error} onRetry={resource.retry} />
      </>
    );
  }
  if (resource.data === null) return <DetailSkeleton />;
  return (
    <ModuleWorkspace
      module={resource.data}
      canWrite={canWrite}
      initialScreen={initialScreen}
      initialCheck={initialCheck}
      onRefresh={resource.reload}
    />
  );
}
