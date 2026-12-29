"use client";

/**
 * Sign-in — the only entry point to the portal (admin walkthrough p02).
 * Real password login against the FastAPI backend (POST /api/v1/auth/login
 * via src/lib/auth/client.ts): no demo bypass, no fake success. The
 * original premium design is kept and extended with the honest failure
 * states of the live contract:
 *
 * - 401 → inline invalid-credentials alert (aria-live, focus management)
 * - 423 → account lock with a live countdown from the Retry-After payload
 *   (server: 5 consecutive failures → 15-minute lock)
 * - unreachable → server-not-reached panel with a Retry action
 * - mfa_required → 6-digit TOTP challenge step (challenge token, 5-min TTL)
 *
 * Success stores ONLY the JWT (token.ts) and routes to /dashboard.
 */

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CircleAlert,
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  WifiOff,
} from "lucide-react";
import { Button, Card } from "@/components/ui";
import { Input } from "@/components/ui/input";
import {
  apiOrigin,
  AuthError,
  completeMfaChallenge,
  login,
} from "@/lib/auth/client";
import { getToken, hasApiBase, setToken } from "@/lib/auth/token";

type Step = "credentials" | "mfa-code";

/** Backend lockout is 15 minutes; used when no retry-after info arrives. */
const LOCK_FALLBACK_SECONDS = 15 * 60;
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

interface Notice {
  message: string;
  /** Optional inline recovery action rendered with the alert. */
  actionLabel?: string;
  action?: () => void;
}

const formatCountdown = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export default function SignInPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [wrongPassword, setWrongPassword] = useState(false);
  const [lockedSeconds, setLockedSeconds] = useState<number | null>(null);
  const [unreachable, setUnreachable] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);

  // Already holding a JWT → straight to the portal (the gate re-validates
  // it against /auth/me; an expired token bounces straight back here).
  useEffect(() => {
    if (getToken()) router.replace("/dashboard");
  }, [router]);

  // Live countdown while the account is locked (423 Retry-After). The
  // ticking number is visual-only (aria-hidden) so screen readers get one
  // clear announcement instead of a re-announcement every second.
  useEffect(() => {
    if (lockedSeconds === null) return;
    const timer = setTimeout(() => {
      // Tick down; hitting zero releases the form (the server-side lock
      // has elapsed by then — a clock skew just produces one more 423).
      setLockedSeconds((s) => (s === null || s <= 1 ? null : s - 1));
    }, 1_000);
    return () => clearTimeout(timer);
  }, [lockedSeconds]);

  const applyAuthError = (error: unknown): void => {
    if (!(error instanceof AuthError)) {
      setNotice({ message: "Something went wrong reaching the server. Try again." });
      return;
    }
    switch (error.kind) {
      case "invalid-credentials":
        setWrongPassword(true);
        setNotice({
          message: "That email and password combination doesn’t match an account.",
        });
        passwordRef.current?.focus();
        break;
      case "account-locked":
        setNotice(null);
        setLockedSeconds(error.retryAfterSeconds ?? LOCK_FALLBACK_SECONDS);
        break;
      case "invalid-mfa-code":
        setNotice({
          message:
            "That code didn’t match. Codes rotate every 30 seconds — enter the current one from your app.",
        });
        break;
      case "mfa-challenge-invalid":
        setChallengeToken(null);
        setNotice({
          message: "This verification request has expired — enter your password again.",
          actionLabel: "Start over",
          action: () => backToCredentials(),
        });
        break;
      case "network":
        setNotice(null);
        setUnreachable(true);
        break;
      default:
        // bad-request / server / unexpected — the server's own words.
        setNotice({ message: error.message });
        break;
    }
  };

  const runCredentialsLogin = async (): Promise<void> => {
    if (pending || lockedSeconds !== null) return;
    const trimmed = email.trim();
    if (!trimmed || !password) {
      setNotice({ message: "Enter your work email and password." });
      return;
    }
    if (!EMAIL_PATTERN.test(trimmed)) {
      setNotice({ message: "Use your organisation work email." });
      return;
    }
    setNotice(null);
    setWrongPassword(false);
    setUnreachable(false);
    setPending(true);
    try {
      const outcome = await login(trimmed, password);
      if (outcome.status === "mfa-required") {
        setChallengeToken(outcome.challengeToken);
        setPassword(""); // accepted password never lingers in state
        setCode("");
        setStep("mfa-code");
        return;
      }
      setToken(outcome.token);
      router.replace("/dashboard");
    } catch (error) {
      applyAuthError(error);
    } finally {
      setPending(false);
    }
  };

  const runMfaChallenge = async (): Promise<void> => {
    if (pending) return;
    if (!challengeToken) {
      backToCredentials();
      return;
    }
    const digits = code.replace(/\s+/g, "");
    if (!/^\d{6,8}$/.test(digits)) {
      setNotice({ message: "Enter the 6-digit code from your authenticator app." });
      return;
    }
    setNotice(null);
    setUnreachable(false);
    setPending(true);
    try {
      const result = await completeMfaChallenge(challengeToken, digits);
      setToken(result.token);
      router.replace("/dashboard");
    } catch (error) {
      applyAuthError(error);
    } finally {
      setPending(false);
    }
  };

  const backToCredentials = (): void => {
    setStep("credentials");
    setChallengeToken(null);
    setCode("");
    setNotice(null);
    setUnreachable(false);
  };

  const retryAfterUnreachable = (): void => {
    setUnreachable(false);
    void (step === "credentials" ? runCredentialsLogin() : runMfaChallenge());
  };

  const submit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    void (step === "credentials" ? runCredentialsLogin() : runMfaChallenge());
  };

  const locked = lockedSeconds !== null;

  // Demo deployment (no NEXT_PUBLIC_API_BASE_URL): there is no backend to
  // authenticate against, so a login form would only produce a dishonest
  // "can't reach server" error. Render an explicit demo entry instead —
  // the portal itself opens in demo mode (gate passes through, every page
  // chipped "Demo data").
  if (!hasApiBase()) {
    return <DemoEntry />;
  }

  return (
    <main className="flex min-h-dvh flex-col bg-background">
      <SignInTopBar demo={false} />
      <div className="grid flex-1 place-items-center px-4 py-10">
        <div className="w-full max-w-sm">
          <Card className="p-8">
            <LogoStrip />
            <h1 className="mt-6 text-center text-xl font-semibold tracking-tight text-foreground">
              Internal administration
            </h1>
            <p className="mt-1 text-center text-sm text-muted-foreground">
              Developed in partnership with MSC &amp; OLM
            </p>
            {step === "credentials" ? (
            <div
              key="credentials"
              className="animate-in fade-in slide-in-from-bottom-1 duration-200"
            >
              <h2 className="sr-only">Secure admin sign-in</h2>
              <p className="mt-5 text-center text-sm leading-relaxed text-muted-foreground">
                Only authorised project staff may enter the administration
                portal. WFP receives reviewed exports, not accounts.
              </p>

              {unreachable ? <UnreachablePanel onRetry={retryAfterUnreachable} /> : null}
              {locked ? (
                <>
                  <div
                    role="alert"
                    className="mt-5 flex items-start gap-2.5 rounded-lg border border-warning/25 bg-warning-soft px-3 py-3"
                  >
                    <Lock className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
                    <div className="text-xs leading-relaxed">
                      <p className="font-semibold text-warning">
                        Account temporarily locked
                      </p>
                      <p className="mt-0.5 text-muted-foreground">
                        Too many failed attempts. Try again in a few minutes.
                      </p>
                    </div>
                  </div>
                  <p
                    aria-hidden
                    className="mt-1.5 text-center text-[11px] text-muted-foreground"
                  >
                    Unlocks in{" "}
                    <span className="font-semibold tabular-nums text-foreground">
                      {formatCountdown(lockedSeconds ?? 0)}
                    </span>
                  </p>
                </>
              ) : null}

              <form onSubmit={submit} className="mt-6 flex flex-col gap-4" aria-busy={pending} noValidate>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="email"
                    className="text-sm font-medium text-foreground"
                  >
                    Work email
                  </label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@organisation.org"
                    autoComplete="email"
                    disabled={locked}
                    aria-invalid={wrongPassword || undefined}
                    className="h-9 px-3"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="password"
                    className="text-sm font-medium text-foreground"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Input
                      ref={passwordRef}
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••"
                      autoComplete="current-password"
                      disabled={locked}
                      aria-invalid={wrongPassword || undefined}
                      aria-describedby={notice ? "sign-in-notice" : undefined}
                      className="h-9 px-3 pe-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      className="absolute inset-y-0 end-0 grid w-10 place-items-center rounded-e-lg text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" aria-hidden />
                      ) : (
                        <Eye className="size-4" aria-hidden />
                      )}
                    </button>
                  </div>
                </div>
                {notice ? <NoticePanel id="sign-in-notice" notice={notice} /> : null}
                <Button
                  type="submit"
                  disabled={pending || locked}
                  className="mt-2 w-full"
                >
                  {pending ? (
                    <>
                      <LoaderCircle className="animate-spin" aria-hidden />
                      Signing in…
                    </>
                  ) : (
                    "Sign in"
                  )}
                </Button>
              </form>
              <p className="mt-3 text-center text-[11px] text-muted-foreground">
                Require MFA on first sign-in
              </p>
            </div>
          ) : (
            <div
              key="mfa-code"
              className="animate-in fade-in slide-in-from-bottom-1 duration-200"
            >
              <h2 className="mt-5 text-xl font-semibold tracking-tight text-foreground">
                Two-factor verification
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                Enter the current 6-digit code from your authenticator app for{" "}
                <span className="font-medium text-foreground">
                  {email.trim()}
                </span>
                .
              </p>

              {unreachable ? <UnreachablePanel onRetry={retryAfterUnreachable} /> : null}

              <form onSubmit={submit} className="mt-6 flex flex-col gap-4" aria-busy={pending} noValidate>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="mfa-code"
                    className="text-sm font-medium text-foreground"
                  >
                    Authenticator code
                  </label>
                  <Input
                    id="mfa-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/[^\d\s]/g, ""))}
                    placeholder="123456"
                    maxLength={8}
                    aria-describedby="mfa-code-hint"
                    aria-invalid={notice ? true : undefined}
                    className="h-10 px-3 text-center font-medium tracking-[0.35em]"
                  />
                  <p
                    id="mfa-code-hint"
                    className="text-[11px] leading-relaxed text-muted-foreground"
                  >
                    Codes rotate every 30 seconds. This request expires 5
                    minutes after you entered your password.
                  </p>
                </div>
                {notice ? <NoticePanel id="sign-in-notice" notice={notice} /> : null}
                <Button type="submit" disabled={pending} className="mt-2 w-full">
                  {pending ? (
                    <>
                      <LoaderCircle className="animate-spin" aria-hidden />
                      Verifying…
                    </>
                  ) : (
                    "Verify and sign in"
                  )}
                </Button>
                <button
                  type="button"
                  onClick={backToCredentials}
                  className="self-center text-xs font-medium text-muted-foreground underline-offset-4 outline-none transition-colors hover:text-foreground hover:underline focus-visible:underline"
                >
                  Use a different account
                </button>
              </form>
            </div>
          )}
          <p className="mt-6 text-center text-[11px] leading-relaxed text-muted-foreground">
            Accounts with multi-factor enabled verify a code at sign-in · WFP
            staff receive approved exports, not portal accounts
          </p>
        </Card>
          </div>
      </div>
    </main>
  );
}

/** Inline, honest failure notice (invalid credentials, expired challenge,
 * validation) — announced once via role="alert". */
function NoticePanel({ id, notice }: { id: string; notice: Notice }) {
  return (
    <div
      id={id}
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive-soft px-3 py-2.5 text-xs font-medium text-destructive"
    >
      <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
      <span className="leading-relaxed">{notice.message}</span>
      {notice.action ? (
        <button
          type="button"
          onClick={notice.action}
          className="ms-auto shrink-0 self-center font-semibold underline underline-offset-2"
        >
          {notice.actionLabel}
        </button>
      ) : null}
    </div>
  );
}

/** Backend unreachable — names the origin it tried, offers an honest retry. */
function UnreachablePanel({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="mt-5 flex flex-col gap-2.5 rounded-lg border border-destructive/25 bg-destructive-soft px-3 py-3"
    >
      <div className="flex items-start gap-2.5">
        <WifiOff className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
        <div className="text-xs leading-relaxed">
          <p className="font-semibold text-destructive">
            Can’t reach the WFP SND server
          </p>
          <p className="mt-0.5 text-muted-foreground">
            No response from{" "}
            <span className="font-medium text-foreground">{apiOrigin()}</span>.
            Check that the backend is running, then retry.
          </p>
        </div>
      </div>
      <Button variant="secondary" onClick={onRetry} className="self-start">
        Retry
      </Button>
    </div>
  );
}

/** Demo deployments (no API base): honest review entry instead of a login
 * form that can only fail. Same brand block as the live sign-in card. */
function DemoEntry() {
  const router = useRouter();
  return (
    <main className="flex min-h-dvh flex-col bg-background">
      <SignInTopBar demo />
      <div className="grid flex-1 place-items-center px-4 py-10">
        <div className="w-full max-w-sm">
          <Card className="p-8">
            <LogoStrip />
            <h1 className="mt-6 text-center text-xl font-semibold tracking-tight text-foreground">
              Internal administration
            </h1>
            <p className="mt-1 text-center text-sm text-muted-foreground">
              Developed in partnership with MSC &amp; OLM
            </p>
            <p className="mt-5 text-center text-sm leading-relaxed text-muted-foreground">
              Only authorised project staff may enter the administration
              portal. WFP receives reviewed exports, not accounts.
            </p>
            <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-warning/25 bg-warning-soft px-3 py-3">
              <Lock className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
              <div className="text-xs leading-relaxed">
                <p className="font-semibold text-warning">Demo data only</p>
                <p className="mt-0.5 text-muted-foreground">
                  This deployment is not connected to the live API — sign-in is
                  disabled and every page is labelled “Demo data”. Live
                  sign-in and real programme data require the backend
                  (configures NEXT_PUBLIC_API_BASE_URL).
                </p>
              </div>
            </div>
            <Button
              onClick={() => router.replace("/dashboard")}
              className="mt-6 w-full"
            >
              Enter the demo portal
            </Button>
            <p className="mt-3 text-center text-[11px] text-muted-foreground">
              Require MFA on first sign-in
            </p>
          </Card>
        </div>
      </div>
    </main>
  );
}

/** Walkthrough sign-in chrome (p02): brand top-left, identity/date top-right. */
function SignInTopBar({ demo }: { demo: boolean }) {
  return (
    <div className="flex items-start justify-between px-6 py-5">
      <div className="leading-tight">
        <p className="text-lg font-semibold tracking-tight text-foreground">
          WFP SND
        </p>
        <p className="text-xs text-muted-foreground">Internal administration</p>
      </div>
      <div className="text-right leading-tight">
        {demo ? (
          <p className="text-sm font-semibold text-warning">
            Project admin • Demo data
          </p>
        ) : (
          <p className="text-sm font-semibold text-foreground">
            Project admin
          </p>
        )}
        <p className="mt-0.5 text-xs text-muted-foreground">{topBarDate()}</p>
      </div>
    </div>
  );
}

/** Date line for the sign-in top bar: the demo as-of in demo deployments,
 * the real EAT clock otherwise. */
function topBarDate(): string {
  if (!hasApiBase()) return "28 Dec 2026 | EAT";
  return (
    new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Africa/Nairobi",
    }).format(new Date()) + " | EAT"
  );
}

/** WFP + SND lockup strip — walkthrough sign-in card (p02). */
function LogoStrip() {
  return (
    <div className="flex items-center justify-center gap-8" aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element -- static brand asset */}
      <img
        src="/brand/wfp-logo.png"
        alt=""
        className="h-16 w-auto object-contain"
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- static brand asset */}
      <img
        src="/brand/snd-logo.png"
        alt=""
        className="h-14 w-auto object-contain"
      />
    </div>
  );
}
