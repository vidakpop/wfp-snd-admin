/**
 * Unknown facilitator ID — styled in the portal's design language with a way
 * back to the roster.
 */
import Link from "next/link";
import { Card, EmptyState, PageHeader } from "@/components/ui";

export default function FacilitatorNotFound() {
  return (
    <>
      <PageHeader
        title="Facilitator not found"
        subtitle="The requested facilitator ID is not on the roster. Check the code or clear any filters on the facilitators list."
      />
      <Card>
        <EmptyState
          title="No facilitator profile for this ID"
          description="Facilitator IDs follow the FAC-### pattern. The roster shows all imported, authorised facilitators."
          action={
            <Link
              href="/facilitators"
              className="inline-flex items-center gap-2 rounded-lg bg-teal px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-deep"
            >
              Back to facilitators
            </Link>
          }
        />
      </Card>
    </>
  );
}
