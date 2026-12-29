/**
 * Button with a hover hint. The shared ui.tsx Button has no `title` prop, and
 * demo actions are inert, so the hint explains what the action does once the
 * backend is connected.
 */
import type { ReactNode } from "react";
import { Button } from "@/components/ui";

export function HintedButton({
  title,
  children,
  variant = "secondary",
  className = "",
}: {
  title: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
  className?: string;
}) {
  return (
    <span title={title}>
      <Button variant={variant} className={className}>
        {children}
      </Button>
    </span>
  );
}
