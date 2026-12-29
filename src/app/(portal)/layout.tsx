import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";

/** All authenticated portal sections share the AppShell. */
export default function PortalLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
