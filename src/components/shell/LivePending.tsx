import { Card, EmptyState } from "@/components/ui";

/** A section whose data service does not exist yet. Says so, and where the
 * same information can be found today if anywhere. */
export function LivePending({
  title,
  detail,
}: {
  title: string;
  detail?: string;
}) {
  return (
    <Card>
      <EmptyState title={`${title} is not available yet`} description={detail} />
    </Card>
  );
}
