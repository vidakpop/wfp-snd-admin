"use client";

/** The shared dialog for callers that pass their content as `body`. */
import type { ReactNode } from "react";
import { ConfirmDialog as SharedDialog } from "@/components/ui/confirm-dialog";

export function ConfirmDialog({
  body,
  focusCancel = false,
  ...props
}: {
  open: boolean;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  busy?: boolean;
  /** Hard to undo: Cancel takes focus and the action is red. */
  focusCancel?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <SharedDialog {...props} focusCancel={focusCancel} tone={focusCancel ? "danger" : "primary"}>
      <div className="mt-2 text-sm text-muted-foreground">{body}</div>
    </SharedDialog>
  );
}
