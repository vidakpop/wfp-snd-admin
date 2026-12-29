import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Link styled like the shared Button primitive — for navigation actions in
 * server components (where an onClick handler is not possible).
 */
export function LinkButton({
  href,
  children,
  variant = "secondary",
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost";
}) {
  const variants = {
    primary: "bg-teal text-white hover:bg-teal-deep",
    secondary:
      "bg-white text-teal border border-border hover:border-teal hover:bg-mint-soft",
    ghost: "text-teal hover:bg-mint-soft",
  } as const;
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${variants[variant]}`}
    >
      {children}
    </Link>
  );
}
