/**
 * Facilitator profile and sessions (walkthrough: "Facilitator profile and
 * sessions"). Server component; tabs are a small client island.
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, FreshnessNote, PageHeader } from "@/components/ui";
import { DEMO_MODE } from "@/lib/api";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { FacilitatorDetailLive } from "@/components/facilitators/FacilitatorDetailLive";
import { ProfileTabs } from "@/components/facilitators/profile-tabs";
import {
  AS_OF_LABEL,
  communityName,
  fetchFacilitator,
} from "@/lib/demo/facilitators";

export default async function FacilitatorProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // Live mode: fetch by the real facilitator code client-side (authed).
  if (!DEMO_MODE) {
    return <FacilitatorDetailLive facilitatorCode={id} />;
  }

  const facilitator = await fetchFacilitator(id);
  if (!facilitator) notFound();

  const currentGroups = facilitator.assignments
    .filter((a) => a.state === "current")
    .map((a) => a.group_id);
  const context = [
    `${communityName(facilitator.community_id)} (${facilitator.community_id})`,
    facilitator.device ? `Device ${facilitator.device.device_id}` : "No device assigned",
    currentGroups.length > 0
      ? `Assigned groups ${currentGroups.join(" and ")}`
      : "No current group assignment",
  ].join(" • ");

  return (
    <>
      <nav
        aria-label="Breadcrumb"
        className="mb-3 flex items-center gap-2 text-xs text-muted"
      >
        <Link href="/facilitators" className="transition-colors hover:text-teal">
          Facilitators
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-teal-dark">{facilitator.facilitator_id}</span>
      </nav>

      <PageHeader
        title="Facilitator profile and sessions"
        subtitle="Inspect assigned cohorts and device, attendance, session checklist and game participation without inferring individual scores."
        actions={
          <span
            title="Demo build — profile editing ships with the roster service; assignment and device changes follow the audited workflow."
          >
            <Button variant="secondary" disabled>
              Edit profile
            </Button>
          </span>
        }
      />

      <p className="mb-2 text-lg font-semibold tracking-tight text-foreground">
        Facilitator {facilitator.facilitator_id}
      </p>
      <p className="mb-3 text-sm text-muted">{context}</p>
      <div className="mb-3 flex justify-end">
        <DataSourceChip source="demo" />
      </div>
      <div className="mb-6">
        <FreshnessNote asOf={AS_OF_LABEL} />
      </div>

      <ProfileTabs facilitator={facilitator} />

      <div className="mt-6 grid gap-4 text-xs text-muted sm:grid-cols-2 xl:grid-cols-4">
        <p>
          <span className="font-semibold text-teal-dark">Profile.</span> Track
          approved assignments, account status, device, and login history.
        </p>
        <p>
          <span className="font-semibold text-teal-dark">Session record.</span>{" "}
          Register attendance, session completion checklist, content version and
          jingle play.
        </p>
        <p>
          <span className="font-semibold text-teal-dark">Group game.</span> Multiple
          turns/reveals are group records unless participant explicitly identified.
        </p>
        <p>
          <span className="font-semibold text-teal-dark">Operations.</span> Assign
          replacement facilitator or device through audited workflow.
        </p>
      </div>
    </>
  );
}
