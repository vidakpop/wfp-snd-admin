/**
 * Link styled as the shared Button — for navigation actions (the ui.tsx
 * Button has no href support). Visual classes mirror Button variants.
 */
import Link from "next/link";
import type { ReactNode } from "react";

export function LinkButton({
  href,
  children,
  variant = "secondary",
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
}) {
  const cls =
    variant === "primary"
      ? "bg-teal text-white hover:bg-teal-deep"
      : "border border-border bg-white text-teal hover:border-teal hover:bg-mint-soft";
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${cls}`}
    >
      {children}
    </Link>
  );
}
