"use client";

/**
 * Sonner toaster, brand-toned — the single toast surface for every admin
 * action (creates, edits, deletes, exports, imports). Mounted once in the
 * root layout; mutations fire toasts through useAdminMutation and the
 * dedicated action components. Brand: deep-green on light, mint accents,
 * amber for warnings, rose for destructive confirmations.
 */
import { Toaster as ToasterPrimitive } from "sonner";

export function Toaster() {
  return (
    <ToasterPrimitive
      position="bottom-right"
      offset={20}
      toastOptions={{
        classNames: {
          toast:
            "!bg-card !border !border-border !text-foreground !shadow-lg !rounded-xl",
          description: "!text-muted-foreground",
          actionButton: "!bg-primary !text-primary-foreground",
          cancelButton: "!bg-secondary !text-secondary-foreground",
        },
      }}
    />
  );
}
