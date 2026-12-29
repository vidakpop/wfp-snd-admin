import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { AnalyticsTabs } from "@/components/analytics/AnalyticsTabs";
import { QuestionsScreen } from "@/components/analytics/QuestionsScreen";

export const metadata: Metadata = {
  title: "Question-level analytics — WFP SND Admin",
};

export default function QuestionsPage() {
  return (
    <>
      <PageHeader
        title="Question-level analytics"
        subtitle="Identify difficult or ambiguous questions, compare first versus final response and diagnose language or media barriers."
      />
      <AnalyticsTabs active="questions" />
      <QuestionsScreen />
    </>
  );
}
