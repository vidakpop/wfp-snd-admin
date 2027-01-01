import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { AnalyticsTabs } from "@/components/analytics/AnalyticsTabs";
import { QuestionsScreen } from "@/components/analytics/QuestionsScreen";
import { LivePending } from "@/components/shell/LivePending";
import { DEMO_MODE } from "@/lib/api";

export const metadata: Metadata = {
  title: "Question-level analytics. WFP SND Admin",
};

function QuestionsPageDemo() {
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

export default function QuestionsPage() {
  if (!DEMO_MODE) {
    return (
      <>
        <PageHeader
          title="Question-level analytics"
        />
        <LivePending
          title="Learning analytics"
          detail="It needs session data from the tablets."
        />
      </>
    );
  }
  return QuestionsPageDemo();
}
