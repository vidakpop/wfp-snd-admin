"use client";

/**
 * Live password-policy checklist — the backend's one policy (mirrored by
 * passwordMeetsPolicy in the data layer), shared by the self-service
 * change form and the staff-create initial password. Requirements light
 * up as they are met; the server re-validates on submit either way.
 */
import { Check, Circle } from "lucide-react";

const REQUIREMENTS: {
  label: string;
  met: (password: string) => boolean;
}[] = [
  { label: "At least 10 characters", met: (p) => p.length >= 10 },
  { label: "One uppercase letter", met: (p) => /[A-Z]/.test(p) },
  { label: "One lowercase letter", met: (p) => /[a-z]/.test(p) },
  { label: "One digit", met: (p) => /[0-9]/.test(p) },
];

export function PasswordPolicyList({ password }: { password: string }) {
  return (
    <ul
      className="mt-2 grid gap-1 sm:grid-cols-2"
      aria-label="Password requirements"
    >
      {REQUIREMENTS.map((requirement) => {
        const met = requirement.met(password);
        return (
          <li
            key={requirement.label}
            className="flex items-center gap-1.5 text-xs"
          >
            {met ? (
              <Check className="size-3.5 shrink-0 text-primary" aria-hidden />
            ) : (
              <Circle
                className="size-2.5 shrink-0 text-muted-foreground/60"
                aria-hidden
              />
            )}
            <span
              className={
                met
                  ? "font-medium text-foreground"
                  : "text-muted-foreground"
              }
            >
              <span className="sr-only">{met ? "Met — " : "Not yet — "}</span>
              {requirement.label}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
