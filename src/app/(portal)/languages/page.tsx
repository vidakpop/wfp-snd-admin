/**
 * Language catalogue (walkthrough frame 17, admin brief §05, ticket WFP-41):
 * approved language options with coverage, approval status and per-group
 * preference. Server-rendered from the typed demo fixtures.
 */
import { FreshnessNote, PageHeader } from "@/components/ui";
import { AssetCoverageCard } from "@/components/languages/AssetCoverageCard";
import { HintedButton } from "@/components/languages/HintedButton";
import { LanguageCatalogueTable } from "@/components/languages/LanguageCatalogueTable";
import { LanguageSectionTabs } from "@/components/languages/LanguageSectionTabs";
import { ReleasePolicyCard } from "@/components/languages/ReleasePolicyCard";
import {
  DATA_AS_OF_EAT,
  getLanguageAssetBreakdown,
  getLanguageSummaries,
} from "@/lib/demo/languages";
import { LivePending } from "@/components/shell/LivePending";
import { DEMO_MODE } from "@/lib/api";

function LanguagesPageDemo() {
  const summaries = getLanguageSummaries();
  const focusBreakdown = getLanguageAssetBreakdown("samburu");

  return (
    <>
      <PageHeader
        title="Language catalogue"
        subtitle="Enable approved language options and maintain local text, narration and cultural review for each pathway."
        actions={
          <HintedButton
            variant="primary"
            title="Demo build — add-language form opens here (stable ID, locale, native label)"
          >
            Add language
          </HintedButton>
        }
      />
      <LanguageSectionTabs active="catalogue" />
      <div className="mb-5">
        <FreshnessNote asOf={DATA_AS_OF_EAT} />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <LanguageCatalogueTable summaries={summaries} />
        </div>
        <div className="space-y-6">
          <AssetCoverageCard breakdown={focusBreakdown} />
          <ReleasePolicyCard />
        </div>
      </div>
    </>
  );
}

export default function LanguagesPage() {
  if (!DEMO_MODE) {
    return (
      <>
        <PageHeader
          title="Language catalogue"
          subtitle="Enable approved language options and maintain local text, narration and cultural review for each pathway."
        />
        <LivePending
          title="Language catalogue"
          service="Language registry"
          detail="Approved languages and per-module narration coverage are served by the content service registry once it ships. Samburu and Swahili content is locked to OLM-approved recordings."
          ticket="WFP-46"
        />
      </>
    );
  }
  return LanguagesPageDemo();
}
