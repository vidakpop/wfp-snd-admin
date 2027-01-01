"use client";

/**
 * Danger zone, the guarded delete surface on an entity detail page.
 * Roster deletes never cascade: the backend counts real references first
 * and answers 422 naming the blockers (entity + count + codes), so this
 * zone shows the server's guard text VERBATIM in a wrap-friendly alert
 *, the admin is told exactly what to resolve, never left guessing.
 * A successful delete navigates back to the list page (the deleted
 * record's detail would 404 anyway).
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/ui";
import { ConfirmDialog } from "@/components/communities/ConfirmDialog";
import { useAdminMutation } from "@/components/data/use-admin-mutation";
import type { DeleteResult } from "@/lib/api";

export function EntityDangerZone({
  entityLabel,
  code,
  /** One clear consequences sentence for the confirm dialog. */
  consequence,
  action,
  listHref,
}: {
  entityLabel: string;
  code: string;
  consequence: string;
  action: () => Promise<DeleteResult>;
  /** List page to navigate back to after a successful delete. */
  listHref: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  /** Write surfaces are hidden for read-only roles, the backend would
   * refuse the action anyway. */
  const canWrite = useCanWrite();
  const deletion = useAdminMutation(action, {
    inlineError: true,
    successMessage: `${entityLabel} ${code} deleted`,
    onDone: () => {
      setOpen(false);
      router.push(listHref);
    },
  });

  /** After every hook, per the rules of hooks. */
  if (!canWrite) return null;

  return (
    <>
      <Card className="mt-6 mb-6 border-rose/30 bg-rose-soft/60 px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold tracking-tight text-rose">
              Danger zone
            </h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted">
              Deleting {code} is a permanent hard delete recorded in the
              audit log. Refused deletes come back with the exact
              blockers, nothing is ever cascaded.
            </p>
          </div>
          <Button
            variant="danger"
            onClick={() => {
              deletion.clear();
              setOpen(true);
            }}
          >
            Delete {entityLabel.toLowerCase()}
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        open={open}
        title={`Delete ${entityLabel.toLowerCase()} ${code}?`}
        body={
          <div className="space-y-2">
            <p className="leading-relaxed">{consequence}</p>
            <p className="leading-relaxed">
              This cannot be undone. The deletion is recorded in the audit
              log.
            </p>
            {deletion.error ? (
              <p
                role="alert"
                className="whitespace-pre-wrap break-words rounded-lg border border-rose/40 bg-rose-soft px-3 py-2 text-xs font-medium leading-relaxed text-rose"
              >
                {deletion.error}
              </p>
            ) : null}
          </div>
        }
        confirmLabel={`Delete ${code}`}
        focusCancel
        busy={deletion.busy}
        onConfirm={() => void deletion.run()}
        onCancel={() => {
          setOpen(false);
          deletion.clear();
        }}
      />
    </>
  );
}
import { useCanWrite } from "@/lib/auth/session";
