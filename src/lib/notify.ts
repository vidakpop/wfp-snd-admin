"use client";

/**
 * One voice for every action in the portal. Success says what happened and
 * clears itself. Failure says what did not happen and why, and stays until
 * it is dismissed, because someone has to act on it.
 */
import { toast } from "sonner";
import { ApiError } from "@/lib/api";

/** Plain words for a failed request. The server's own detail wins: it names
 * the rule that refused the change. */
export function errorText(cause: unknown): string {
  if (cause instanceof ApiError) {
    if (cause.isUnreachable) {
      return "The server could not be reached. Check the connection and try again.";
    }
    if (cause.detail) return cause.detail;
    if (cause.status === 403) return "Your role cannot make this change.";
    if (cause.status === 413) return "The file is larger than the 200 MB limit.";
    if (cause.status >= 500) return "The server had a problem. Try again in a moment.";
    return cause.message;
  }
  return cause instanceof Error ? cause.message : "Something went wrong. Try again.";
}

/** 401 already redirects to sign-in; a toast on top would be noise. */
const isSignOut = (cause: unknown) =>
  cause instanceof ApiError && cause.isUnauthorized;

/** One toast per failure, so a retry replaces it instead of stacking. */
const failureId = (title: string) => `failed:${title}`;

interface NotifyOptions {
  description?: string;
  id?: string | number;
  action?: { label: string; onClick: () => void };
}

const SUCCESS_MS = 4000;
/** Long enough to reach for Undo. */
const ACTION_MS = 8000;

export const notify = {
  success(title: string, options: NotifyOptions = {}) {
    toast.success(title, {
      duration: options.action ? ACTION_MS : SUCCESS_MS,
      ...options,
    });
  },
  warning(title: string, options: NotifyOptions = {}) {
    toast.warning(title, { duration: Infinity, ...options });
  },
  error(title: string, cause: unknown, options: NotifyOptions = {}) {
    if (isSignOut(cause)) {
      if (options.id !== undefined) toast.dismiss(options.id);
      return;
    }
    // A loading toast is swapped for the failure's own, which a later
    // success can then find and clear.
    if (options.id !== undefined) toast.dismiss(options.id);
    toast.error(title, {
      duration: Infinity,
      description: errorText(cause),
      ...options,
      id: failureId(title),
    });
  },
  /** The action worked this time: its earlier failure is no longer true. */
  clear(errorTitle: string) {
    toast.dismiss(failureId(errorTitle));
  },
  /** Run an action behind one toast: working, then done or failed. Resolves
   * true only when the action succeeded. */
  async run<T>(
    labels: {
      loading: string;
      success: string | ((result: T) => string);
      error: string;
    },
    action: () => Promise<T>,
  ): Promise<boolean> {
    const id = toast.loading(labels.loading, { duration: Infinity });
    try {
      const result = await action();
      notify.clear(labels.error);
      notify.success(
        typeof labels.success === "function" ? labels.success(result) : labels.success,
        { id },
      );
      return true;
    } catch (cause) {
      notify.error(labels.error, cause, { id });
      return false;
    }
  },
};
