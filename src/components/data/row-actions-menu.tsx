"use client";

/**
 * Row actions, the compact per-row menu on roster list tables:
 * "View details" and a guarded "Delete". Roster deletes never cascade:
 * the backend answers 422 naming the blockers, which surfaces verbatim
 * in the confirm dialog and the toast (via useAdminMutation). A
 * successful delete refreshes the list automatically, apiDelete
 * clears the GET cache and pokes every live resource.
 */
import Link from "next/link";
import { useState } from "react";
import { Eye, MoreHorizontal, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/communities/ConfirmDialog";
import { useAdminMutation } from "@/components/data/use-admin-mutation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { DeleteResult } from "@/lib/api";
import { useCanWrite } from "@/lib/auth/session";

export function RowActionsMenu({
  entityLabel,
  code,
  viewHref,
  consequence,
  action,
}: {
  /** "Community" / "Facilitator" / "Participant", used in labels. */
  entityLabel: string;
  code: string;
  /** Detail page for "View details". */
  viewHref: string;
  /** One clear consequences sentence for the confirm dialog. */
  consequence: string;
  action: () => Promise<DeleteResult>;
}) {
  const [open, setOpen] = useState(false);
  /** Read-only roles keep "View details" but never see a Delete that the
   * backend would refuse. */
  const canWrite = useCanWrite();
  const deletion = useAdminMutation(action, {
    inlineError: true,
    successMessage: `${entityLabel} ${code} deleted`,
    onDone: () => setOpen(false),
  });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Actions for ${entityLabel.toLowerCase()} ${code}`}
          className="grid size-8 place-items-center justify-self-end rounded-lg text-muted transition-colors hover:bg-secondary/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={viewHref} className="flex items-center gap-2">
              <Eye className="size-4" />
              View details
            </Link>
          </DropdownMenuItem>
          {canWrite ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => {
                  deletion.clear();
                  setOpen(true);
                }}
                className="flex items-center gap-2 text-rose focus:text-rose"
              >
                <Trash2 className="size-4" />
                Delete…
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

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
