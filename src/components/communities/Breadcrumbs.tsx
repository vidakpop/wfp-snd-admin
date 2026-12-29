import Link from "next/link";

/**
 * Breadcrumb for communities routes (walkthrough: "Communities / COM-B",
 * "Communities / New"). Server-safe — no interactivity.
 */
export function Breadcrumbs({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav aria-label="Breadcrumb" className="mb-3">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="flex items-center gap-1.5">
            {i > 0 ? (
              <span aria-hidden="true" className="text-border">
                /
              </span>
            ) : null}
            {item.href ? (
              <Link
                href={item.href}
                className="font-medium text-teal hover:underline"
              >
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-teal-dark">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
