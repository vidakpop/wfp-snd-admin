"use client";

/**
 * Branded confirm dialog (destructive / irreversible actions).
 *
 * Client module: it owns focus (useRef/useEffect) so a stray Enter can
 * never fire a destructive action. Re-exported from @/components/ui so
 * every call site keeps a single import path.
 */
import { useEffect, useRef, type ReactNode } from "react";
import { Button as ButtonPrimitive } from "@/components/ui/button";
import { cn } from "cn";

/* Mirrors BUTTON_VARIANT in @/components/ui (the shared wrapper cannot be
 * imported here without a module cycle; only the three variants the dialog
 * uses are mapped). */
const DIALOG_BUTTON: Record<"primary" | "secondary" | "danger", string> = {
  primary: "px-4 hover:bg-primary/90",
  secondary:
    "bg-card px-4 hover:border-primary/50 hover:bg-secondary/60",
  danger: "bg-destructive px-4 text-white hover:bg-destructive/90",
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  tone = "primary",
  busy = false,
  confirmDisabled = false,
  focusCancel = false,
  children,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  tone?: "primary" | "danger";
  busy?: boolean;
  /** True when the embedded form is not submittable yet (e.g. a password
   * still failing policy) — the confirm button disables honestly instead
   * of silently doing nothing on click. */
  confirmDisabled?: boolean;
  /** Destructive confirms focus CANCEL on open and stop the global
   * Enter-to-confirm shortcut — a stray keypress must never fire the
   * destructive action. Forms keep the confirm focus and Enter submits. */
  focusCancel?: boolean;
  /** Optional extra content between description and buttons (e.g. a textarea). */
  children?: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const confirmRef = useRef<HTMLButtonElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    (focusCancel ? cancelRef.current : confirmRef.current)?.focus();
  }, [open, focusCancel]);

  if (!open) return null;
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-4"
      onKeyDown={(e) => {
        if (e.key === "Escape") onCancel();
        if (e.key === "Enter" && !focusCancel && !busy && !confirmDisabled) {
          onConfirm();
        }
      }}
    >
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-lg">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        {description ? (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
        {children}
        <div className="mt-6 flex justify-end gap-3">
          <ButtonPrimitive
            ref={cancelRef}
            size="lg"
            variant="outline"
            onClick={onCancel}
            disabled={busy}
            className={cn(DIALOG_BUTTON.secondary)}
          >
            Cancel
          </ButtonPrimitive>
          <ButtonPrimitive
            ref={confirmRef}
            size="lg"
            variant={tone === "danger" ? "destructive" : "default"}
            onClick={onConfirm}
            disabled={busy || confirmDisabled}
            className={cn(
              tone === "danger" ? DIALOG_BUTTON.danger : DIALOG_BUTTON.primary
            )}
          >
            {busy ? "Working…" : confirmLabel}
          </ButtonPrimitive>
        </div>
      </div>
    </div>
  );
}
