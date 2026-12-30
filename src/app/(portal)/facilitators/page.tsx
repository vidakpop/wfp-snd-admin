/**
 * Facilitators — staff roster (walkthrough: "Facilitators" screen).
 * Live roster (authed client fetch) when an API base is configured;
 * deterministic demo registry otherwise — labelled by the data-source chip.
 */
import Link from "next/link";
import {
  Card,
  FreshnessNote,
  PageHeader,
  StatCard,
} from "@/components/ui";
import { DEMO_MODE } from "@/lib/api";
import { AddFacilitatorButton } from "@/components/facilitators/AddFacilitatorButton";
import { ExportXlsxButton } from "@/components/data/export-xlsx-button";
import { DataSourceChip } from "@/components/data/data-source-chip";
import { FacilitatorTable } from "@/components/facilitators/facilitator-table";
import {
  FacilitatorsLive,
} from "@/components/facilitators/FacilitatorsLive";
import {
  AS_OF_LABEL,
  FACILITATOR_TABLETS_STORED,
  fetchFacilitators,
  rosterSummary,
} from "@/lib/demo/facilitators";

export const metadata = { title: "Facilitators — WFP SND admin" };

export default async function FacilitatorsPage() {
  return (
    <>
      <PageHeader
        title="Facilitators"
        subtitle="Manage staff records, group assignments, device ownership and delivery history."
        actions={
          <>
            {DEMO_MODE ? (
              <Link
                href="/facilitators/upload"
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-teal transition-colors hover:border-teal hover:bg-mint-soft"
              >
                Upload facilitators
              </Link>
            ) : null}
            {!DEMO_MODE ? (
              <>
                <AddFacilitatorButton />
                <ExportXlsxButton
                  entity="facilitators"
                  fileName="facilitators-export.xlsx"
                />
              </>
            ) : null}
          </>
        }
      />

      {DEMO_MODE ? <FacilitatorsDemoBody /> : <FacilitatorsLive />}
    </>
  );
}

/** Demo registry content — served when no API base is configured. */
async function FacilitatorsDemoBody() {
  const facilitators = await fetchFacilitators();
  const summary = rosterSummary(facilitators);

  return (
    <>
      <div className="mb-3 flex justify-end">
        <DataSourceChip source="demo" />
      </div>

      <div className="mb-4">
        <FreshnessNote asOf={AS_OF_LABEL} />
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="On roster"
          value={String(summary.total)}
          hint={`${summary.active} active · ${summary.onLeave} on approved leave`}
        />
        <StatCard
          label="Group assignments current"
          value={String(summary.assignmentsCurrent)}
          denominator={String(summary.groupsTotal)}
          hint={`${summary.groupsUnassigned} groups awaiting facilitator assignment`}
        />
        <StatCard
          label="Sessions delivered (all cohorts)"
          value={String(summary.sessionsDelivered)}
          denominator={String(summary.sessionsPlanned)}
          hint="Completed checklists vs planned meetings"
        />
        <StatCard
          label="Facilitator tablets assigned"
          value={String(summary.tabletsAssigned)}
          denominator={String(summary.tabletsDeployed)}
          hint={`${FACILITATOR_TABLETS_STORED} additional tablets in store`}
        />
      </div>

      <FacilitatorTable facilitators={facilitators} />

      <Card className="mt-6 px-5 py-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">
          Operating notes
        </p>
        <div className="mt-3 grid gap-4 text-xs text-muted sm:grid-cols-3">
          <p>
            <span className="font-semibold text-teal-dark">Account.</span> Use a
            distinct facilitator account; never reuse participant credentials.
            Account activity is tracked separately from participants.
          </p>
          <p>
            <span className="font-semibold text-teal-dark">Import.</span> Upload a
            validated staff roster; provision login codes after approval. The
            roster and permissions reach only assigned tablets on next successful
            sync.
          </p>
          <p>
            <span className="font-semibold text-teal-dark">Monitoring.</span>{" "}
            Compare planned and delivered sessions, sync freshness and open
            incidents. Pending or unknown values show “—”, never zero.
          </p>
        </div>
      </Card>
    </>
  );
}
