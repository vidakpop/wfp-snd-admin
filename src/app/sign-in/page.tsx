"use client";

/**
 * Sign-in — internal staff only (admin walkthrough p02). Work email +
 * password with an MFA requirement note. Demo mode accepts any OLM-styled
 * address; real authn/MFA is enforced server-side by the FastAPI backend
 * (Phase 1 acceptance: role scopes tested on the server, never only hidden
 * in this UI).
 */
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your work email and password.");
      return;
    }
    // Demo gate: shape check only. Server enforces real credentials + MFA.
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setError("Use your organisation work email.");
      return;
    }
    setError(null);
    router.push("/dashboard");
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-offwhite px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-teal text-sm font-bold text-white">
            WS
          </span>
          <div className="leading-tight">
            <p className="text-lg font-semibold text-teal-dark">WFP SND</p>
            <p className="text-xs text-muted">Internal administration</p>
          </div>
        </div>
        <form
          onSubmit={submit}
          className="rounded-xl border border-border bg-white p-6 shadow-[0_1px_2px_rgba(36,59,53,0.05)]"
        >
          <h1 className="text-lg font-semibold text-teal-dark">Sign in</h1>
          <p className="mt-1 text-xs text-muted">
            Internal administration · Developed in partnership with MSC &amp;
            OLM
          </p>
          <label className="mt-5 block text-xs font-medium text-muted">
            Work email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@organisation.org"
              autoComplete="email"
              className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm text-teal-dark placeholder:text-muted/60"
            />
          </label>
          <label className="mt-4 block text-xs font-medium text-muted">
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••"
              autoComplete="current-password"
              className="mt-1 w-full rounded-lg border border-border px-3 py-2 text-sm text-teal-dark"
            />
          </label>
          {error ? (
            <p role="alert" className="mt-3 text-xs font-medium text-rose">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            className="mt-5 w-full rounded-lg bg-teal px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-deep"
          >
            Sign in
          </button>
          <p className="mt-4 text-center text-[11px] text-muted">
            Requires MFA on first sign-in · WFP staff receive approved
            exports, not portal accounts
          </p>
        </form>
      </div>
    </main>
  );
}
