/**
 * Translation workflow stepper (admin brief §05):
 * Draft → Translate → Linguistic review → Cultural/content approval → Publish.
 */
import { WORKFLOW_STAGES, stageIndex, type WorkflowStage } from "@/lib/demo/languages";

export function WorkflowStepper({ stage }: { stage: WorkflowStage }) {
  const current = stageIndex(stage);
  return (
    <ol className="flex flex-wrap items-start gap-x-2 gap-y-3">
      {WORKFLOW_STAGES.map((step, i) => {
        const state = i < current ? "done" : i === current ? "current" : "pending";
        return (
          <li key={step.id} className="flex items-start gap-2">
            <div
              className={`rounded-lg border px-3 py-2 ${
                state === "current"
                  ? "border-teal bg-mint-soft"
                  : state === "done"
                    ? "border-transparent bg-mint"
                    : "border-border bg-white"
              }`}
            >
              <p
                className={`text-xs font-semibold ${
                  state === "current"
                    ? "text-teal"
                    : state === "done"
                      ? "text-teal"
                      : "text-muted"
                }`}
              >
                {state === "done" ? "✓ " : ""}
                {step.label}
              </p>
              {state === "current" ? (
                <p className="mt-0.5 max-w-[220px] text-[11px] text-muted">{step.description}</p>
              ) : null}
            </div>
            {i < WORKFLOW_STAGES.length - 1 ? (
              <span aria-hidden className="pt-2.5 text-xs text-muted">
                →
              </span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
