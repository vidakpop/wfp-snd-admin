import { Card, CardHeader, EmptyState } from "@/components/ui";
import { DEMO_MODE } from "@/lib/api";

/**
 * Live-mode placeholder for sections whose backend service has not shipped
 * yet. In live deployments demo fixtures must never be presented as real
 * programme data, so the page renders this honest notice instead. Each
 * notice names the service that will serve the section and stays silent
 * about anything it cannot prove. In demo mode the caller renders the
 * fixture body instead (full walkthrough reviewability).
 */

export function LivePending({
  title,
  service,
  detail,
  ticket,
}: {
  /** What the section needs, phrased as the user-facing capability. */
  title: string;
  /** The concrete backend service/endpoint family that will serve it. */
  service: string;
  /** One sentence on what will appear here once the service ships. */
  detail: string;
  /** Notion ticket reference for tracking. */
  ticket?: string;
}) {
  return (
    <Card>
      <CardHeader
        title={title}
        description={service}
      />
      <EmptyState
        title="Not connected to the programme database yet"
        description={detail}
      />
      {ticket ? (
        <p className="px-5 pb-5 text-xs text-muted-foreground">
          Tracked as {ticket} in the project board.
        </p>
      ) : null}
    </Card>
  );
}

/** Convenience: renders children only in demo mode — the fixture body.
 * Live mode renders the LivePending notice instead. */
export function DemoOnly({
  children,
  pending,
}: {
  children: React.ReactNode;
  pending: React.ReactNode;
}) {
  return <>{DEMO_MODE ? children : pending}</>;
}
