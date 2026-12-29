import Link from "next/link";

/** Compact section breadcrumb: "Participants / GRP-…-P01 / Consent". */
export function Breadcrumb({
  items,
}: {
  items: ReadonlyArray<{ label: string; href?: string }>;
}) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-muted"
    >
      {items.map((item, i) => (
        <span key={item.label} className="flex items-center gap-1.5">
          {i > 0 ? <span aria-hidden="true">/</span> : null}
          {item.href ? (
            <Link href={item.href} className="hover:text-teal hover:underline">
              {item.label}
            </Link>
          ) : (
            <span className="font-medium text-teal-dark">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
