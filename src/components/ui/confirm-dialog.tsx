"use client";

/**
 * The one dialog for questions and short forms. Focus stays inside it and
 * returns to where it was; Escape cancels. Enter submits from a text field,
 * and never fires a destructive action.
 */
import type { FormEvent, ReactNode } from "react";
import { Dialog } from "radix-ui";
import { Button } from "@/components/ui/button";

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  tone = "primary",
  busy = false,
  confirmDisabled = false,
  focusCancel = false,
  error = null,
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
  /** The form inside is not complete yet. */
  confirmDisabled?: boolean;
  /** For anything hard to undo: Cancel takes focus and Enter in a field
   * does not confirm. */
  focusCancel?: boolean;
  /** Why the last attempt failed. */
  error?: string | null;
  children?: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const submit = (e: FormEvent) => {
    e.preventDefault();
    // The dialog can sit inside another form; its submit is its own.
    e.stopPropagation();
    if (!busy && !confirmDisabled && !focusCancel) onConfirm();
  };
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && !busy && onCancel()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-foreground/30" />
        <Dialog.Content
          role={focusCancel ? "alertdialog" : "dialog"}
          {...(description ? {} : { "aria-describedby": undefined })}
          // A stray click outside must not throw away a half-filled form.
          onInteractOutside={(e) => e.preventDefault()}
          onOpenAutoFocus={(e) => {
            const box = e.currentTarget as HTMLElement;
            const first = focusCancel
              ? box.querySelector<HTMLElement>("[data-cancel]")
              : box.querySelector<HTMLElement>(
                  "input:not([disabled]), select:not([disabled]), textarea:not([disabled])",
                ) ?? box.querySelector<HTMLElement>("[data-confirm]");
            if (first) {
              e.preventDefault();
              first.focus();
            }
          }}
          className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-lg outline-none"
        >
          <form onSubmit={submit} noValidate>
            <Dialog.Title className="text-base font-semibold text-foreground">{title}</Dialog.Title>
            {description ? (
              <Dialog.Description className="mt-2 text-sm text-muted-foreground">
                {description}
              </Dialog.Description>
            ) : null}
            {children}
            {error ? (
              <p role="alert" className="mt-4 whitespace-pre-wrap break-words text-sm font-medium text-destructive">
                {error}
              </p>
            ) : null}
            <div className="mt-6 flex justify-end gap-3">
              <Button
                type="button"
                data-cancel
                size="lg"
                variant="outline"
                onClick={onCancel}
                disabled={busy}
                className="bg-card px-4 hover:border-primary/50 hover:bg-secondary/60"
              >
                Cancel
              </Button>
              <Button
                type={focusCancel ? "button" : "submit"}
                data-confirm
                size="lg"
                variant={tone === "danger" ? "destructive" : "default"}
                onClick={focusCancel ? onConfirm : undefined}
                disabled={busy || confirmDisabled}
                className={
                  tone === "danger"
                    ? "bg-destructive px-4 text-white hover:bg-destructive/90"
                    : "px-4 hover:bg-primary/90"
                }
              >
                {busy ? "Working…" : confirmLabel}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
