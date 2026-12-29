import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Link styled with the shared button variants. The shared Button primitive
 * (ui.tsx) is event-driven only; this keeps link semantics + keyboard focus
 * for navigation actions.
 */
export function LinkButton({
  href,
  children,
  variant = "primary",
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost";
}) {
  const variants: Record<string, string> = {
    primary: "bg-teal text-white hover:bg-teal-deep",
    secondary:
      "bg-white text-teal border border-border hover:border-teal hover:bg-mint-soft",
    ghost: "bg-transparent text-teal hover:bg-mint-soft",
  };
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${variants[variant]}`}
    >
      {children}
    </Link>
  );
}
