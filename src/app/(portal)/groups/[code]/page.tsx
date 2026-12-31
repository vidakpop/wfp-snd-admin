import { notFound } from "next/navigation";
import { GroupDetailLive } from "@/components/groups/GroupDetailLive";
import { DEMO_MODE } from "@/lib/api";

export const metadata = { title: "Group" };

/**
 * Group detail route — the delivery-spine hub. Live mode renders the
 * cohort read model (facts + roster + facilitators + sessions +
 * devices). The demo registry keys groups by a different id shape than
 * the live API codes, so demo mode routes group detail through the
 * community pages where the demo cohort tables live (notFound here).
 */
export default async function GroupDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const groupCode = decodeURIComponent(code);

  if (!DEMO_MODE) {
    return <GroupDetailLive groupCode={groupCode} />;
  }

  notFound();
}
