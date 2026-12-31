/**
 * Status chip primitives for the Languages feature. Kept server-safe -
 * every chip is a plain span (no interactivity), built on the shared Badge.
 */
import { Badge, type BadgeTone } from "@/components/ui";
import type {
  AudioStatus,
  LanguageCoverageSummary,
  ReleaseGateState,
  TextStatus,
  WorkflowStage,
} from "@/lib/demo/languages";

export function TextStatusChip({
  status,
  configured = true,
}: {
  status: TextStatus | null;
  configured?: boolean;
}) {
  if (status === null) return <Badge tone="gray">- no text</Badge>;
  if (status === "approved") return <Badge tone="mint">Approved</Badge>;
  if (status === "review") return <Badge tone="amber">In review</Badge>;
  if (status === "translated") return <Badge tone="sky">Translated</Badge>;
  if (status === "draft") return <Badge tone="gray">Draft</Badge>;
  return configured ? <Badge tone="rose">Missing</Badge> : <Badge tone="gray">Not started</Badge>;
}

export function AudioStatusChip({
  status,
  configured = true,
}: {
  status: AudioStatus;
  configured?: boolean;
}) {
  if (status === "approved") return <Badge tone="mint">Approved</Badge>;
  if (status === "review") return <Badge tone="amber">In review</Badge>;
  if (status === "uploaded") return <Badge tone="sky">Uploaded</Badge>;
  if (status === "not_required") return <Badge tone="gray">- optional</Badge>;
  return configured ? <Badge tone="rose">Missing</Badge> : <Badge tone="gray">Not started</Badge>;
}

export function GateChip({ gate }: { gate: ReleaseGateState }) {
  if (gate === "cleared") return <Badge tone="mint">Cleared</Badge>;
  if (gate === "review") return <Badge tone="amber">In review</Badge>;
  if (gate === "blocked") return <Badge tone="rose">Blocked</Badge>;
  return <Badge tone="gray">Not started</Badge>;
}

const STAGE_TONE: Record<WorkflowStage, BadgeTone> = {
  draft: "gray",
  translate: "sky",
  linguistic_review: "amber",
  cultural_approval: "amber",
  published: "mint",
};

const STAGE_LABEL: Record<WorkflowStage, string> = {
  draft: "Draft",
  translate: "Translate",
  linguistic_review: "Linguistic review",
  cultural_approval: "Cultural/content approval",
  published: "Published",
};

export function StageChip({ stage }: { stage: WorkflowStage }) {
  return <Badge tone={STAGE_TONE[stage]}>{STAGE_LABEL[stage]}</Badge>;
}

export function ActiveChip({ isActive }: { isActive: boolean }) {
  return isActive ? <Badge tone="mint">Active</Badge> : <Badge tone="amber">Planned</Badge>;
}

/** Package-level release flag: blocked while approved coverage is missing. */
export function ReleaseBadge({ summary }: { summary: LanguageCoverageSummary }) {
  if (!summary.language.configured) return <Badge tone="gray">Not configured</Badge>;
  if (summary.gate === "cleared") return <Badge tone="mint">Release clear</Badge>;
  return <Badge tone="rose">Block release</Badge>;
}

/** Numerator/denominator with a percent chip; "-" when the language is not configured. */
export function CoverageCount({
  done,
  total,
  configured = true,
  hint,
}: {
  done: number;
  total: number;
  configured?: boolean;
  hint?: string;
}) {
  if (!configured) {
    return (
      <span className="block">
        <span className="text-sm font-medium text-muted">- / {total}</span>
        <span className="block text-xs text-muted">not configured</span>
      </span>
    );
  }
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  const tone: BadgeTone = pct === 100 ? "mint" : pct >= 50 ? "amber" : "rose";
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="text-sm font-semibold text-teal-dark">
        {done} / {total}
      </span>
      <Badge tone={tone}>{pct}%</Badge>
      {hint ? <span className="text-xs text-muted">{hint}</span> : null}
    </span>
  );
}
