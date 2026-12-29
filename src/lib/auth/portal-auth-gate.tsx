"use client";

/**
 * Client auth gate for the whole (portal) segment, mounted by the portal
 * layout. No token → /sign-in. Token → validated against GET /auth/me on
 * mount behind a branded full-screen check, so protected content never
 * flashes. A 401/403 from /me clears the token and redirects to /sign-in.
 * An unreachable server keeps the (possibly still valid) session on ice and
 * offers an honest retry — a dead backend is not a reason to silently sign
 * somebody out.
 */

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, WifiOff } from "lucide-react";
import { Button, Card } from "@/components/ui";
import { apiOrigin, AuthError, fetchMe, type SessionUser } from "./client";
import { clearToken, getToken, hasApiBase } from "./token";
import { SessionProvider } from "./session";

/** Identity for demo deployments (no API base): never a real account, and
 * `isLiveSession()` stays false so the shell keeps its Demo data badge. */
const DEMO_USER: SessionUser = {
  email: "demo.review@wfp-snd.local",
  role: "DEMO",
  mfa_enabled: false,
};

type GatePhase = "checking" | "ready" | "unreachable";

export function PortalAuthGate({ children }: { children: ReactNode }) {
  // Demo deployments (no NEXT_PUBLIC_API_BASE_URL) are review-only by
  // design: the portal renders the deterministic demo fixtures without
  // authentication, every page is chipped "Demo data", and sign-in offers a
  // demo entry instead of a login that cannot reach a backend. Auth is
  // enforced only when an API base is actually configured. hasApiBase()
  // is env-constant, so this dispatch is stable across renders — but it
  // must not sit above the live gate's hooks, hence the split component.
  if (!hasApiBase()) {
    return (
      <SessionProvider user={DEMO_USER} refresh={() => undefined}>
        {children}
      </SessionProvider>
    );
  }
  return <LiveAuthGate>{children}</LiveAuthGate>;
}

function LiveAuthGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [phase, setPhase] = useState<GatePhase>("checking");
  const [user, setUser] = useState<SessionUser | null>(null);

  /** Validate the stored JWT. `silent` skips the shell teardown so
   * in-portal refreshes (e.g. after MFA enrollment) don't flash it away;
   * a silent network failure leaves the shell as-is. The synchronous part
   * of this function must not setState: it also runs from a mount effect
   * (react-hooks/set-state-in-effect). */
  const validate = useCallback(
    async (options: { silent?: boolean } = {}) => {
      const token = getToken();
      if (!token) {
        router.replace("/sign-in");
        return;
      }
      try {
        const me = await fetchMe(token);
        setUser(me);
        if (!options.silent) setPhase("ready");
      } catch (error) {
        if (
          error instanceof AuthError &&
          (error.kind === "invalid-session" || error.kind === "forbidden")
        ) {
          clearToken();
          router.replace("/sign-in");
          return;
        }
        if (!options.silent) setPhase("unreachable");
      }
    },
    [router],
  );

  // Mount validation. react-hooks/set-state-in-effect forbids setState
  // reachable synchronously from an effect, so the (async) validation is
  // handed off through a zero-delay timer — invisible, because the initial
  // phase already renders the checking state.
  useEffect(() => {
    const timer = setTimeout(() => void validate(), 0);
    return () => clearTimeout(timer);
  }, [validate]);

  const refresh = useCallback(() => {
    void validate({ silent: true });
  }, [validate]);

  /** Retry from the unreachable state — an event handler, so showing the
   * checking state again (and its setState) is fine here. */
  const retry = useCallback(() => {
    setPhase("checking");
    void validate();
  }, [validate]);

  if (phase === "checking") {
    return <SessionCheck />;
  }
  if (phase === "unreachable" || user === null) {
    return <ServerUnreachable onRetry={retry} />;
  }
  return (
    <SessionProvider user={user} refresh={refresh}>
      {children}
    </SessionProvider>
  );
}

/** Branded full-screen session check — the same brand block as /sign-in. */
function SessionCheck() {
  return (
    <main className="grid min-h-dvh place-items-center bg-background px-4 py-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <span
          aria-hidden
          className="grid size-11 animate-pulse place-items-center rounded-xl bg-primary text-base font-bold tracking-tight text-primary-foreground"
        >
          WS
        </span>
        <div className="leading-tight">
          <p className="text-lg font-semibold tracking-tight text-foreground">
            WFP SND
          </p>
          <p className="text-xs text-muted-foreground">
            Internal administration
          </p>
        </div>
        <p
          role="status"
          className="mt-2 flex items-center gap-2 text-sm text-muted-foreground"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
          Checking your session…
        </p>
      </div>
    </main>
  );
}

/** Unreachable backend while a session may still be valid → honest retry. */
function ServerUnreachable({ onRetry }: { onRetry: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-background px-4 py-10">
      <Card className="w-full max-w-sm p-6 text-center">
        <span
          aria-hidden
          className="mx-auto grid size-10 place-items-center rounded-full bg-destructive-soft text-destructive"
        >
          <WifiOff className="size-5" />
        </span>
        <h1 className="mt-3 text-base font-semibold tracking-tight text-foreground">
          Can’t reach the WFP SND server
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          The admin API at{" "}
          <span className="font-medium text-foreground">{apiOrigin()}</span>{" "}
          isn’t responding. Your session is kept — check the connection, then
          try again.
        </p>
        <Button onClick={onRetry} className="mt-5 w-full">
          Try again
        </Button>
      </Card>
    </main>
  );
}
