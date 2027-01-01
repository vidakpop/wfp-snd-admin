"use client";

/**
 * The single toast surface, mounted once in the root layout. Messages are
 * sent through src/lib/notify.ts so every action reads the same way.
 */
import { Toaster as ToasterPrimitive } from "sonner";

export function Toaster() {
  return (
    <ToasterPrimitive
      position="bottom-center"
      offset={20}
      visibleToasts={4}
      closeButton
      style={{ fontFamily: "inherit" }}
      toastOptions={{
        classNames: {
          toast:
            "pointer-events-auto !bg-card !border !border-border !text-foreground !shadow-lg !rounded-xl !items-start",
          title: "!text-sm !font-semibold",
          description: "!text-sm !text-muted-foreground",
          success: "[&_[data-icon]]:!text-primary",
          error: "!border-destructive/40 [&_[data-icon]]:!text-destructive",
          warning: "!border-warning/40 [&_[data-icon]]:!text-warning",
          actionButton: "!bg-primary !text-primary-foreground",
          closeButton: "pointer-events-auto !bg-card !border-border !text-muted-foreground",
        },
      }}
    />
  );
}
