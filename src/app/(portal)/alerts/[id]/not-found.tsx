/**
 * Alert not found — invalid /alerts/[id] within the demo queue.
 */
import Link from "next/link";
import { Card, EmptyState } from "@/components/ui";

export default function AlertNotFound() {
  return (
    <Card className="mt-6">
      <EmptyState
        title="Alert not found"
        description="This alert id does not exist in the queue. Alerts are internal — staff only. Return to the alert list and open an available incident."
        action={
          <Link
            href="/alerts"
            className="text-sm font-medium text-teal hover:underline"
          >
            ← Back to alerts
          </Link>
        }
      />
    </Card>
  );
}
