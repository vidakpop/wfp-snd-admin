import Link from "next/link";

/**
 * Root not-found — branded, honest, and one click back to work. A bad
 * URL keeps the portal chrome out (no rail to a page that does not
 * exist) and instead answers with the same card language as the rest
 * of the portal.
 */
export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-offwhite px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-white p-8 text-center shadow-sm">
        <div className="flex items-center justify-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/wfp-logo.png"
            alt="World Food Programme"
            className="h-12 w-auto"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/snd-logo.png"
            alt="Strategies for Northern Development"
            className="h-8 w-auto"
          />
        </div>
        <p className="mt-6 font-mono text-xs font-medium uppercase tracking-widest text-muted">
          404 — page not found
        </p>
        <h1 className="mt-2 text-xl font-semibold text-teal-dark">
          This address does not exist in the portal
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          The link may be mistyped, or the record it pointed at was
          removed. Nothing was changed.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-teal px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
        >
          Back to the dashboard
        </Link>
      </div>
    </main>
  );
}
