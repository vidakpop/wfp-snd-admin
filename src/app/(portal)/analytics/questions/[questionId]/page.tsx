import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { AnalyticsTabs } from "@/components/analytics/AnalyticsTabs";
import { QuestionDetail } from "@/components/analytics/QuestionDetail";

export const metadata: Metadata = {
  title: "Question detail — WFP SND Admin",
};

export default async function QuestionDetailPage({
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
