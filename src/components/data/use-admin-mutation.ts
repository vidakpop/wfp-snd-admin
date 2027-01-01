"use client";

/**
 * Mutation hook for admin write actions, the write twin of useLiveResource:
 * one busy flag, one toast for the outcome, and a refresh callback so pages
 * reload after a change lands.
 *
 * Pages never repeat the outcome in the page: the toast is the message. The
 * exception is an open dialog, where the reason belongs beside the form, so
 * it passes `inlineError` and renders `error` itself.
 */
import { useCallback, useState } from "react";
import { ApiError } from "@/lib/api";
import { errorText, notify } from "@/lib/notify";

export interface AdminMutation {
  busy: boolean;
  /** Why it failed. Render it only with `inlineError`. */
  error: string | null;
  run: () => Promise<void>;
  clear: () => void;
}

export function useAdminMutation(
  action: () => Promise<unknown>,
  options: {
    successMessage: string;
    /** What did not happen, e.g. "The alert was not resolved". */
    errorTitle?: string;
    inlineError?: boolean;
    onDone?: () => void;
  },
): AdminMutation {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const errorTitle = options.errorTitle ?? "The change was not saved";

  const run = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      await action();
      notify.clear(errorTitle);
      notify.success(options.successMessage);
      options.onDone?.();
    } catch (cause) {
      if (cause instanceof ApiError && cause.isUnauthorized) return;
      if (options.inlineError) setError(errorText(cause));
      else notify.error(errorTitle, cause);
    } finally {
      setBusy(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [action, options.successMessage, options.onDone]);

  const clear = useCallback(() => setError(null), []);

  return { busy, error, run, clear };
}
