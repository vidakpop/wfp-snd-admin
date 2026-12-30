"use client";

/**
 * Mutation hook for admin write actions — the write twin of
 * useLiveResource: one busy flag, one aria-live status line
 * (success or the server's own detail on failure), a toast
 * notification for the same outcome, and a refresh callback so
 * pages reload their resource after a change lands.
 *
 * 401 is handled inside apiPost (token cleared, /sign-in redirect) —
 * the hook only renders the typed error for everything else.
 */
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api";

export interface AdminMutation {
  busy: boolean;
  /** Success confirmation for the aria-live status line. */
  message: string | null;
  /** Failure text for the aria-live status line (server detail included). */
  error: string | null;
  run: () => Promise<void>;
  clear: () => void;
}

export function useAdminMutation(
  action: () => Promise<unknown>,
  options: { successMessage: string; onDone?: () => void },
): AdminMutation {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await action();
      setMessage(options.successMessage);
      toast.success(options.successMessage);
      options.onDone?.();
    } catch (cause) {
      if (cause instanceof ApiError && cause.isUnauthorized) return;
      const failure =
        cause instanceof ApiError
          ? cause.detail ?? cause.message
          : "The request failed.";
      setError(failure);
      // Guard rejections (422 interlink) are long — the toast carries the
      // full server detail so the admin sees exactly what blocks the write.
      toast.error("The change was not saved", {
        description: failure,
        duration: 8000,
      });
    } finally {
      setBusy(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [action, options.successMessage, options.onDone]);

  const clear = useCallback(() => {
    setMessage(null);
    setError(null);
  }, []);

  return { busy, message, error, run, clear };
}

