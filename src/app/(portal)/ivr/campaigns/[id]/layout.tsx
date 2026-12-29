import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Badge, PageHeader } from "@/components/ui";
import { CampaignTabs } from "@/components/ivr/CampaignTabs";
import { ExportSummaryButton } from "@/components/ivr/ExportSummaryButton";
import { STATUS_META } from "@/components/ivr/status";
import { getCampaign, triggerRuleLabel } from "@/lib/demo/ivr";

/**
 * Shared campaign shell (design p26–27): breadcrumb, campaign header with
 * status and export action, then the section tabs. Every campaign page
 * renders inside this layout.
 */
export default async function CampaignLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const campaign = getCampaign(id);
  if (!campaign) notFound();

  return (
    <>
      <nav
        aria-label="Breadcrumb"
        className="mb-3 flex items-center gap-2 text-xs text-muted"
      >
        <Link href="/ivr" className="text-teal hover:underline">
          IVR tracking
        </Link>
        <span aria-hidden>/</span>
        <span aria-current="page" className="font-medium text-teal-dark">
          {campaign.id}
        </span>
      </nav>
      <PageHeader
        title={`${campaign.id} · ${campaign.moduleId}`}
        subtitle={`${campaign.name} · Trigger: ${triggerRuleLabel(campaign.triggerRuleId)} · ${campaign.groups.map((g) => g.id).join(", ")}`}
        actions={
          <div className="flex items-center gap-3">
            <Badge tone={STATUS_META[campaign.status].tone}>
              {STATUS_META[campaign.status].label}
            </Badge>
            <ExportSummaryButton campaignId={campaign.id} />
          </div>
        }
      />
      <CampaignTabs campaignId={campaign.id} />
      <div className="mt-4">{children}</div>
    </>
  );
}
