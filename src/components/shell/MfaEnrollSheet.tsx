"use client";

/**
 * MFA self-enrollment sheet (staff chip → "Set up multi-factor…").
 * Backend contract: POST /auth/mfa/enroll provisions a TOTP secret for the
 * CALLER (stored, NOT enabled); POST /auth/mfa/verify with a matching code
 * flips mfa_enabled on. There is deliberately no QR dependency (no heavy
 * deps): the otpauth:// URI is offered as a copyable payload and the secret
 * is shown for manual entry in any authenticator app.
 *
 * The enrollment secret lives only in this sheet's state — never in
 * localStorage, never in the session context.
 */

import { useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  Check,
  CircleAlert,
  Copy,
  KeyRound,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";
import { Button as ButtonPrimitive } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  apiOrigin,
  AuthError,
  confirmMfaEnrollment,
  requestMfaEnrollment,
} from "@/lib/auth/client";
import { getToken } from "@/lib/auth/token";

type SheetStep = "intro" | "secret" | "code" | "done";

interface EnrollmentError {
  message: string;
  /** Offered recovery actions per error kind. */
  retry?: () => void;
  back?: () => void;
}

export function MfaEnrollSheet({
  open,
  onOpenChange,
  onEnabled,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Session refresh so the staff chip reflects mfa_enabled immediately. */
  onEnabled: () => void;
}) {
  const [step, setStep] = useState<SheetStep>("intro");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<EnrollmentError | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [otpauthUri, setOtpauthUri] = useState<string | null>(null);
  const [code, setCode] = useState("");

  const reset = (next: SheetStep = "intro"): void => {
    setStep(next);
    setError(null);
    setCode("");
  };

  const close = (): void => {
    onOpenChange(false);
    reset("intro");
    setSecret(null);
    setOtpauthUri(null);
  };

  const runEnroll = async (): Promise<void> => {
    if (pending) return;
    const token = getToken();
    if (!token) {
      setError({ message: "Your session expired — sign in again." });
      return;
    }
    setPending(true);
    setError(null);
    try {
      const enrollment = await requestMfaEnrollment(token);
      setSecret(enrollment.secret);
      setOtpauthUri(enrollment.otpauthUri);
      setStep("secret");
    } catch (err) {
      setError(enrollmentError(err, () => void runEnroll(), () => reset("intro")));
    } finally {
      setPending(false);
    }
  };

  const runVerify = async (): Promise<void> => {
    if (pending) return;
    const digits = code.replace(/\s+/g, "");
    if (!/^\d{6,8}$/.test(digits)) {
      setError({ message: "Enter the 6-digit code your app is showing." });
      return;
    }
    const token = getToken();
    if (!token) {
      setError({ message: "Your session expired — sign in again." });
      return;
    }
    setPending(true);
    setError(null);
    try {
      await confirmMfaEnrollment(token, digits);
      setStep("done");
      onEnabled();
    } catch (err) {
      setError(enrollmentError(err, () => void runVerify(), () => reset("secret")));
    } finally {
      setPending(false);
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
        else onOpenChange(next);
      }}
    >
      <SheetContent
        side="right"
        className="w-full gap-0 data-[side=right]:sm:max-w-md"
      >
        <SheetHeader className="border-b border-border">
          <SheetTitle className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary" aria-hidden />
            Multi-factor authentication
          </SheetTitle>
          <SheetDescription>
            {step === "done"
              ? "Your account now requires a code at sign-in."
              : "Add a second factor so a stolen password alone can’t sign in."}
          </SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {step === "intro" ? (
            <div className="flex flex-col gap-3">
              <span
                aria-hidden
                className="grid size-10 place-items-center rounded-full bg-secondary text-secondary-foreground"
              >
                <KeyRound className="size-5" />
              </span>
              <p className="text-sm leading-relaxed text-foreground">
                Any TOTP authenticator works — Google Authenticator, Authy,
                1Password, Bitwarden. We’ll generate a secret for your
                account; you confirm one live code to switch the factor on.
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                You can finish later by cancelling — nothing changes until a
                code is verified.
              </p>
            </div>
          ) : null}

          {step === "secret" && secret && otpauthUri ? (
            <div className="flex flex-col gap-4">
              <p className="text-sm leading-relaxed text-foreground">
                In your app, choose{" "}
                <span className="font-medium">“Enter a setup key”</span> and
                add an account with issuer{" "}
                <span className="font-medium">WFP SND Admin</span>, or paste
                the otpauth URI where the app supports it.
              </p>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-foreground">
                    Secret key (manual entry)
                  </p>
                  <CopyButton value={secret} label="secret key" />
                </div>
                <code className="block break-all rounded-lg border border-border bg-muted px-3 py-2.5 font-mono text-xs tracking-wider text-foreground select-all">
                  {secret}
                </code>
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-foreground">
                    otpauth:// URI
                  </p>
                  <CopyButton value={otpauthUri} label="otpauth URI" />
                </div>
                <Input
                  readOnly
                  value={otpauthUri}
                  aria-label="otpauth URI"
                  onFocus={(e) => e.target.select()}
                  className="font-mono text-[11px]"
                />
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                The secret is stored but nothing is enforced yet — it only
                activates once a code verifies.
              </p>
            </div>
          ) : null}

          {step === "code" ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="mfa-enroll-code"
                  className="text-sm font-medium text-foreground"
                >
                  Code from your app
                </label>
                <Input
                  id="mfa-enroll-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  value={code}
                  onChange={(e) =>
                    setCode(e.target.value.replace(/[^\d\s]/g, ""))
                  }
                  placeholder="123456"
                  maxLength={8}
                  aria-invalid={error ? true : undefined}
                  className="h-10 px-3 text-center font-medium tracking-[0.35em]"
                />
                <p className="text-[11px] text-muted-foreground">
                  Enter the code your app currently shows for WFP SND Admin.
                </p>
              </div>
            </div>
          ) : null}

          {step === "done" ? (
            <div className="flex flex-col gap-3">
              <span
                aria-hidden
                className="grid size-10 place-items-center rounded-full bg-secondary text-primary"
              >
                <BadgeCheck className="size-5" />
              </span>
              <p className="text-sm font-semibold text-foreground">
                Multi-factor is enabled
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                From the next sign-in you’ll verify a 6-digit code after your
                password. Keep your authenticator available — losing it needs
                an operator-driven recovery.
              </p>
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive-soft px-3 py-2.5 text-xs font-medium text-destructive"
            >
              <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
              <span className="leading-relaxed">{error.message}</span>
            </div>
          ) : null}
        </div>

        <div className="shrink-0 border-t border-border p-4">
          {step === "intro" ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <ButtonPrimitive variant="ghost" onClick={close}>
                Not now
              </ButtonPrimitive>
              <ButtonPrimitive
                onClick={() => void runEnroll()}
                disabled={pending}
              >
                {pending ? (
                  <>
                    <LoaderCircle className="animate-spin" aria-hidden />
                    Generating…
                  </>
                ) : (
                  "Generate secret"
                )}
              </ButtonPrimitive>
            </div>
          ) : null}

          {step === "secret" ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <ButtonPrimitive variant="ghost" onClick={() => reset("intro")}>
                Back
              </ButtonPrimitive>
              <ButtonPrimitive onClick={() => reset("code")}>
                I’ve added it — continue
              </ButtonPrimitive>
            </div>
          ) : null}

          {step === "code" ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <ButtonPrimitive variant="ghost" onClick={() => reset("secret")}>
                Back
              </ButtonPrimitive>
              <ButtonPrimitive
                onClick={() => void runVerify()}
                disabled={pending}
              >
                {pending ? (
                  <>
                    <LoaderCircle className="animate-spin" aria-hidden />
                    Verifying…
                  </>
                ) : (
                  "Verify & enable"
                )}
              </ButtonPrimitive>
            </div>
          ) : null}

          {step === "done" ? (
            <div className="flex justify-end">
              <ButtonPrimitive onClick={close}>Done</ButtonPrimitive>
            </div>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** Map any auth error to honest copy in the enrollment context. */
function enrollmentError(
  error: unknown,
  retry: () => void,
  back: () => void,
): EnrollmentError {
  if (!(error instanceof AuthError)) {
    return { message: "Something went wrong reaching the server. Try again.", retry };
  }
  switch (error.kind) {
    case "network":
      return {
        message: `Can’t reach the WFP SND server (${apiOrigin()}). Check the connection, then retry.`,
        retry,
      };
    case "invalid-mfa-code":
      return {
        message:
          "That code didn’t match. Codes rotate every 30 seconds — enter the current one.",
        retry,
      };
    case "mfa-already-enabled":
      return {
        message: "Multi-factor is already enabled for this account.",
        back,
      };
    case "no-mfa-enrollment":
      return {
        message: "No secret is provisioned yet — generate one first.",
        back,
      };
    case "invalid-session":
    case "forbidden":
      return { message: "Your session expired — sign in again." };
    default:
      return { message: error.message, retry };
  }
}

/** Copy-to-clipboard with honest fallback (fields stay selectable). */
function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(
    () => () => {
      // Clear any pending "copied" reset when the button unmounts so the
      // timer never sets state on a dead component.
      clearTimeout(timerRef.current);
    },
    [],
  );
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2_000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <ButtonPrimitive
      type="button"
      variant="ghost"
      size="xs"
      onClick={() => void copy()}
      aria-label={`Copy ${label}`}
    >
      {copied ? (
        <Check className="text-primary" aria-hidden />
      ) : (
        <Copy aria-hidden />
      )}
      {copied ? "Copied" : "Copy"}
    </ButtonPrimitive>
  );
}
