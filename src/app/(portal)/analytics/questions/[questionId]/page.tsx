import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { AnalyticsTabs } from "@/components/analytics/AnalyticsTabs";
import { QuestionDetail } from "@/components/analytics/QuestionDetail";
import { LivePending } from "@/components/shell/LivePending";
import { DEMO_MODE } from "@/lib/api";

export const metadata: Metadata = {
  title: "Question detail — WFP SND Admin",
};

async function QuestionDetailPageDemo({
  params,
  searchParams,
}: {
  params: Promise<{ questionId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { questionId } = await params;
  const sp = await searchParams;
  const languageId = typeof sp.lang === "string" ? sp.lang : null;
  const contentVersion = typeof sp.v === "string" ? sp.v : null;

  return (
    <>
      <PageHeader
        title="Question response breakdown"
        subtitle="First versus final response, retry behaviour and latency for one question at an exact language and content version."
        actions={
          <Link href="/analytics/questions" className="text-sm font-medium text-teal hover:underline">
            ← All questions
          </Link>
        }
      />
      <AnalyticsTabs active="questions" />
      <QuestionDetail
        questionId={decodeURIComponent(questionId)}
        languageId={languageId}
        contentVersion={contentVersion}
      />
    </>
  );
}

export default function QuestionDetailPage(props: Parameters<typeof QuestionDetailPageDemo>[0]) {
  if (!DEMO_MODE) {
    return (
      <>
        <PageHeader
          title="Question analytics"
          subtitle="Per-question response breakdown."
        />
        <LivePending
          title="Question analytics"
          service="Analytics aggregation service"
          detail="Question analytics read the aggregated sync rollups, which ship with the sync analytics epic."
          ticket="WFP-47"
        />
      </>
    );
  }
  return QuestionDetailPageDemo(props);
}
