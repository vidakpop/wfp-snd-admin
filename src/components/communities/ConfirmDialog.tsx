"use client";

/**
 * Confirmation dialog for destructive/irreversible actions, with the
 * focus management the portal promises: the confirm button takes focus
 * on open, Tab is trapped between the two actions, Escape cancels, and
 * a backdrop mousedown cancels. Server guard errors (e.g. the 422
 * interlink detail naming what still references the row) render inside
 * `body` verbatim — callers pass a wrap-friendly alert node.
 */
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  busy = false,
  focusCancel = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  /** True while the confirmed action is in flight — both buttons
   * disable so a double-click can never fire the action twice. */
  busy?: boolean;
  /** Destructive confirms focus CANCEL on open (a stray Enter must never
   * fire the destructive action); forms keep the confirm focus so Enter
   * submits. */
  focusCancel?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const confirmRef = useRef<HTMLButtonElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    (focusCancel ? cancelRef.current : confirmRef.current)?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCancel();
        return;
      }
      if (e.key === "Tab") {
        // Minimal focus trap between the two actions.
        e.preventDefault();
        if (document.activeElement === confirmRef.current) {
          cancelRef.current?.focus();
        } else {
          confirmRef.current?.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, onCancel, focusCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-teal-dark/40 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="w-full max-w-md rounded-xl border border-border bg-white p-6 shadow-lg"
      >
        <h2
          id="confirm-dialog-title"
          className="text-base font-semibold text-teal-dark"
        >
          {title}
        </h2>
        <div className="mt-2 text-sm text-muted">{body}</div>
        <div className="mt-6 flex justify-end gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={busy}
            className={`${buttonBase} border border-border bg-white text-teal hover:border-teal hover:bg-mint-soft`}
          >
            Cancel
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`${buttonBase} bg-rose text-white hover:brightness-90`}
          >
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
