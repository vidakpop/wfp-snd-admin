import { notFound } from "next/navigation";
import { GroupRosterLive } from "@/components/groups/GroupRosterLive";
import { DEMO_MODE } from "@/lib/api";

export const metadata = { title: "Call-out roster" };

/**
 * The printable call-out roster for one group. RESTRICTED artifact: it
 * carries master-roster names (PRV-02) — print for roll call, never leave
 * the sheet unattended. Live mode only (demo serves group data through
 * the community pages).
 */
export default async function GroupRosterPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const groupCode = decodeURIComponent(code);

  if (!DEMO_MODE) {
    return <GroupRosterLive groupCode={groupCode} />;
  }

  notFound();
}
